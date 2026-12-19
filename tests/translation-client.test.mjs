import { loadTs } from "./load-ts.mjs";
import test, { mock } from "node:test";
import assert from "node:assert/strict";

const accessClient = loadTs("../lib/access-client.ts");
const { requestTranslation, createTranslationLoader } = loadTs(
  "../lib/translation-client.ts",
  { "@/lib/access-client": accessClient },
);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const flush = () => new Promise((resolve) => setImmediate(resolve));
const rejection = async (promise) => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return null;
};

// ---- requestTranslation -------------------------------------------------

test("posts French text with the access token and returns zh and en", async () => {
  const calls = [];
  const result = await requestTranslation({
    text: "Bonjour",
    accessToken: "token",
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return json({ source: "fr", zh: "你好", en: "Hello" });
    },
  });
  assert.deepEqual(result, { zh: "你好", en: "Hello" });
  assert.equal(calls[0].url, "/api/translate");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer token");
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    text: "Bonjour",
    source: "fr",
  });
});

test("shows the server's message, or a fixed one for access and bad data", async () => {
  const cases = [
    [json({ error: "Translation took too long. Try again." }, 504), /too long/],
    [json({ error: "nope" }, 401), /Access token rejected/],
    [json({}, 502), /Unable to translate/],
    [json({ zh: "你好" }), /Unable to translate/],
    [new Response("not json", { status: 200 }), /Unable to translate/],
  ];
  for (const [response, message] of cases) {
    const error = await rejection(
      requestTranslation({
        text: "Bonjour",
        accessToken: "token",
        fetchImpl: async () => response,
      }),
    );
    assert.match(error.message, message);
  }
  const offline = await rejection(
    requestTranslation({
      text: "Bonjour",
      accessToken: "token",
      fetchImpl: async () => {
        throw new TypeError("fetch failed");
      },
    }),
  );
  assert.match(offline.message, /Unable to connect/);
});

test("a stalled request times out on the client and can be cancelled", async (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const hang = async (_url, init) =>
    new Promise((_, reject) =>
      init.signal.addEventListener("abort", () =>
        reject(new DOMException("aborted", "AbortError")),
      ),
    );
  const timedOut = rejection(
    requestTranslation({
      text: "Bonjour",
      accessToken: "token",
      fetchImpl: hang,
      timeoutMs: 35_000,
    }),
  );
  mock.timers.tick(35_000);
  assert.match((await timedOut).message, /too long/);

  const controller = new AbortController();
  const cancelled = rejection(
    requestTranslation({
      text: "Bonjour",
      accessToken: "token",
      fetchImpl: hang,
      signal: controller.signal,
    }),
  );
  controller.abort();
  assert.equal((await cancelled).name, "AbortError");
});

// ---- createTranslationLoader --------------------------------------------

// A request double whose calls can be answered later, in any order. With
// honorAbort false it ignores cancellation, like a response already in flight.
const deferredRequests = ({ honorAbort = true } = {}) => {
  const calls = [];
  const request = ({ text, signal }) =>
    new Promise((resolve, reject) => {
      const call = { text, signal, resolve, reject };
      if (honorAbort)
        signal.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      calls.push(call);
    });
  return { calls, request };
};
const setup = (t, options) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const { calls, request } = deferredRequests(options);
  const states = [];
  const loader = createTranslationLoader({
    request,
    onChange: (state) => states.push(state),
    debounceMs: 600,
  });
  return { calls, states, loader, last: () => states.at(-1) };
};

test("waits for a 0.6 second typing pause and sends only the last text", async (t) => {
  const { calls, loader, last } = setup(t);
  loader.load("Bon", "token");
  assert.equal(last().status, "loading");
  mock.timers.tick(300);
  loader.load("Bonjour", "token");
  mock.timers.tick(599);
  assert.equal(calls.length, 0);
  mock.timers.tick(1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, "Bonjour");
  calls[0].resolve({ zh: "你好", en: "Hello" });
  await flush();
  assert.deepEqual(last(), {
    status: "success",
    text: "Bonjour",
    translation: { zh: "你好", en: "Hello" },
  });
});

test("a new text cancels the old request and its late answer is ignored", async (t) => {
  const { calls, loader, last } = setup(t, { honorAbort: false });
  loader.load("Merci", "token");
  mock.timers.tick(600);
  loader.load("Au revoir", "token");
  assert.equal(calls[0].signal.aborted, true);
  mock.timers.tick(600);
  calls[1].resolve({ zh: "再見", en: "Goodbye" });
  await flush();
  // The old answer arrives after the new one, as success or as failure.
  calls[0].resolve({ zh: "謝謝", en: "Thanks" });
  await flush();
  assert.equal(last().text, "Au revoir");
  assert.equal(last().translation.en, "Goodbye");

  loader.load("Bonne nuit", "token");
  mock.timers.tick(600);
  loader.load("Au revoir", "token");
  calls[2].reject(new Error("late failure"));
  await flush();
  assert.equal(last().status, "success");
  assert.equal(last().text, "Au revoir");
  assert.equal(last().translation.en, "Goodbye");
});

test("a translated text is reused without another request", async (t) => {
  const { calls, loader, last } = setup(t);
  loader.load("Merci", "token");
  mock.timers.tick(600);
  calls[0].resolve({ zh: "謝謝", en: "Thanks" });
  await flush();
  loader.load("Au revoir", "token");
  loader.load("  Merci ", "token");
  assert.equal(last().status, "success");
  assert.equal(last().translation.zh, "謝謝");
  mock.timers.tick(1_000);
  assert.equal(calls.length, 1);
});

test("a failure shows an error, and Try again sends immediately and can succeed", async (t) => {
  const { calls, loader, last } = setup(t);
  loader.load("Merci", "token");
  mock.timers.tick(600);
  calls[0].reject(new Error("Translation took too long. Try again."));
  await flush();
  assert.deepEqual(last(), {
    status: "error",
    text: "Merci",
    message: "Translation took too long. Try again.",
  });
  loader.retry();
  assert.equal(last().status, "loading");
  assert.equal(calls.length, 2);
  calls[1].resolve({ zh: "謝謝", en: "Thanks" });
  await flush();
  assert.equal(last().status, "success");
});

test("repeated Try again clicks do not start duplicate requests", async (t) => {
  const { calls, loader } = setup(t);
  loader.load("Merci", "token");
  mock.timers.tick(600);
  calls[0].reject(new Error("failed"));
  await flush();
  loader.retry();
  loader.retry();
  loader.retry();
  assert.equal(calls.length, 2);
});

test("cancel stops pending work without reporting an error", async (t) => {
  const { calls, states, loader, last } = setup(t);
  loader.load("Merci", "token");
  loader.cancel();
  mock.timers.tick(1_000);
  assert.equal(calls.length, 0);
  assert.equal(last().status, "idle");

  loader.load("Bonjour", "token");
  mock.timers.tick(600);
  loader.cancel();
  await flush();
  assert.equal(calls[0].signal.aborted, true);
  assert.ok(states.every((state) => state.status !== "error"));
  assert.equal(last().status, "idle");
});

test("reopening the same text sends without waiting again", async (t) => {
  const { calls, loader } = setup(t);
  loader.load("Merci", "token");
  mock.timers.tick(600);
  calls[0].reject(new Error("failed"));
  await flush();
  loader.cancel();
  loader.load("Merci", "token");
  assert.equal(calls.length, 2);
});

test("empty text is idle and sends nothing", (t) => {
  const { calls, loader, last } = setup(t);
  loader.load("   ", "token");
  mock.timers.tick(1_000);
  assert.equal(last().status, "idle");
  assert.equal(calls.length, 0);
});
