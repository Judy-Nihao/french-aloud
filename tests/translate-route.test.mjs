import { loadTs } from "./load-ts.mjs";
import test from "node:test";
import assert from "node:assert/strict";

const calls = [];
let next = () => Promise.resolve({ zh: "你好", en: "Hello" });
const failure = (kind) => Object.assign(new Error(kind), { kind });
const route = loadTs("../app/api/translate/route.ts", {
  "@/lib/access-token": loadTs("../lib/access-token.ts"),
  "@/lib/openai-translate": {
    translationModel: "gpt-5.4-mini",
    isTranslationFailure: (error) =>
      error instanceof Error && typeof error.kind === "string",
    translateText: (options) => {
      calls.push(options);
      return next(options);
    },
  },
});

const saved = {
  access: process.env.APP_ACCESS_TOKEN,
  key: process.env.OPENAI_API_KEY,
};
process.env.APP_ACCESS_TOKEN = "test-access-token";
process.env.OPENAI_API_KEY = "test-only-key";
test.after(() => {
  for (const [name, value] of [
    ["APP_ACCESS_TOKEN", saved.access],
    ["OPENAI_API_KEY", saved.key],
  ]) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});
test.beforeEach(() => {
  calls.length = 0;
  next = () => Promise.resolve({ zh: "你好", en: "Hello" });
});

const request = (body, { token = "test-access-token", signal } = {}) =>
  new Request("http://localhost/api/translate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
    signal,
  });

test("auth runs before parsing, the key check and the provider", async () => {
  for (const token of [null, "wrong"]) {
    const response = await route.POST(request("not json", { token }));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  assert.equal(calls.length, 0);
});

test("a missing OpenAI key is reported as not configured", async () => {
  delete process.env.OPENAI_API_KEY;
  try {
    const response = await route.POST(request({ text: "Bonjour" }));
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /not configured/);
  } finally {
    process.env.OPENAI_API_KEY = "test-only-key";
  }
  assert.equal(calls.length, 0);
});

test("invalid input never reaches the provider", async () => {
  for (const body of [
    "not json",
    [],
    {},
    { text: "   " },
    { text: 42 },
    { text: "x".repeat(1001) },
    { text: "Bonjour", source: "de" },
  ]) {
    const response = await route.POST(request(body));
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.equal(typeof (await response.json()).error, "string");
  }
  assert.equal(calls.length, 0);
});

test("translates trimmed French text and caches the success", async () => {
  const text = `  Merci beaucoup ${Date.now()}  `;
  const first = await route.POST(request({ text }));
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("Cache-Control"), "no-store");
  assert.equal(first.headers.get("X-Translation-Cache"), "MISS");
  assert.deepEqual(await first.json(), {
    source: "fr",
    zh: "你好",
    en: "Hello",
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, text.trim());
  assert.equal(calls[0].source, "fr");
  assert.equal(calls[0].apiKey, "test-only-key");
  assert.ok(calls[0].signal instanceof AbortSignal);

  const second = await route.POST(request({ text: text.trim(), source: "fr" }));
  assert.equal(second.headers.get("X-Translation-Cache"), "HIT");
  assert.deepEqual(await second.json(), {
    source: "fr",
    zh: "你好",
    en: "Hello",
  });
  assert.equal(calls.length, 1);
});

test("provider failures map to retryable statuses and are not cached", async () => {
  for (const [kind, status] of [
    ["failed", 502],
    ["refused", 502],
    ["timeout", 504],
    ["quota", 503],
  ]) {
    const text = `Erreur ${kind} ${Date.now()}`;
    next = () => Promise.reject(failure(kind));
    const response = await route.POST(request({ text }));
    assert.equal(response.status, status, kind);
    assert.equal(typeof (await response.json()).error, "string");
    next = () => Promise.resolve({ zh: "重試", en: "Retry" });
    const retry = await route.POST(request({ text }));
    assert.equal(retry.status, 200);
    assert.equal(retry.headers.get("X-Translation-Cache"), "MISS");
  }
});

test("unexpected errors become a generic 502 without leaking details", async () => {
  next = () => Promise.reject(new Error("secret internal detail"));
  const response = await route.POST(request({ text: `Boom ${Date.now()}` }));
  assert.equal(response.status, 502);
  assert.doesNotMatch(JSON.stringify(await response.json()), /secret/);
});

test("a cancelled request is not cached", async () => {
  const controller = new AbortController();
  const text = `Annuler ${Date.now()}`;
  next = ({ signal }) =>
    new Promise((resolve, reject) => {
      signal.addEventListener("abort", () =>
        reject(new DOMException("aborted", "AbortError")),
      );
    });
  const pending = route.POST(request({ text }, { signal: controller.signal }));
  await new Promise((resolve) => setImmediate(resolve));
  controller.abort();
  const response = await pending;
  assert.equal(response.status, 499);
  next = () => Promise.resolve({ zh: "你好", en: "Hello" });
  const retry = await route.POST(request({ text }));
  assert.equal(retry.headers.get("X-Translation-Cache"), "MISS");
});
