import { loadTs } from "./load-ts.mjs";
import test, { mock } from "node:test";
import assert from "node:assert/strict";

const { translateText } = loadTs("../lib/openai-translate.ts");

const okBody = (payload) => ({
  status: "completed",
  output: [
    {
      type: "message",
      role: "assistant",
      content: [{ type: "output_text", text: JSON.stringify(payload) }],
    },
  ],
});
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
const errorBody = (type, code) => ({ error: { message: "x", type, code } });

// A fetch double that answers each call from a queue. `hang` never settles
// until its signal aborts, like a provider that stops responding.
const fakeFetch = (queue) => {
  const calls = [];
  const fetchImpl = (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const next = queue.shift();
    if (next === "hang")
      return new Promise((_, reject) => {
        init.signal.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      });
    if (next instanceof Error) return Promise.reject(next);
    return Promise.resolve(next);
  };
  return { calls, fetchImpl };
};
const base = { text: "Bonjour", source: "fr", apiKey: "test-only-key" };
const failureKind = async (promise) => {
  try {
    await promise;
  } catch (error) {
    return error.kind ?? error.name;
  }
  return "resolved";
};

test("sends one strict Structured Outputs request and returns zh and en", async () => {
  const { calls, fetchImpl } = fakeFetch([
    json(okBody({ zh: "你好", en: "Hello" })),
  ]);
  const result = await translateText({ ...base, fetchImpl });
  assert.deepEqual(result, { zh: "你好", en: "Hello" });
  assert.equal(calls.length, 1);
  const { url, init, body } = calls[0];
  assert.equal(url, "https://api.openai.com/v1/responses");
  assert.equal(init.method, "POST");
  assert.equal(init.headers.Authorization, "Bearer test-only-key");
  assert.equal(body.model, "gpt-5.4-mini");
  assert.equal(body.store, false);
  assert.equal(body.input.at(-1).role, "user");
  assert.equal(body.input.at(-1).content, "Bonjour");
  assert.equal(body.input[0].role, "developer");
  assert.match(body.input[0].content, /Traditional Chinese as used in Taiwan/);
  const format = body.text.format;
  assert.equal(format.type, "json_schema");
  assert.equal(format.strict, true);
  assert.deepEqual(format.schema.required, ["zh", "en"]);
  assert.equal(format.schema.additionalProperties, false);
  // The prompt sent to the provider has no unfilled template fragments.
  for (const part of [JSON.stringify(body)]) {
    assert.doesNotMatch(part, /\$\{|undefined|\[object/);
  }
});

test("retries one transient failure, then succeeds", async () => {
  for (const first of [
    json(errorBody("server_error", null), 500),
    json(errorBody("service_unavailable_error", "server_is_overloaded"), 503),
    json(errorBody("rate_limit_error", "rate_limit_exceeded"), 429),
    new TypeError("fetch failed"),
  ]) {
    const { calls, fetchImpl } = fakeFetch([
      first,
      json(okBody({ zh: "你好", en: "Hello" })),
    ]);
    const result = await translateText({ ...base, fetchImpl, retryDelayMs: 0 });
    assert.deepEqual(result, { zh: "你好", en: "Hello" });
    assert.equal(calls.length, 2);
  }
});

test("retries are bounded to one extra attempt", async () => {
  const { calls, fetchImpl } = fakeFetch([
    json(errorBody("server_error", null), 500),
    json(errorBody("server_error", null), 500),
    json(okBody({ zh: "不該送出", en: "never" })),
  ]);
  assert.equal(
    await failureKind(translateText({ ...base, fetchImpl, retryDelayMs: 0 })),
    "failed",
  );
  assert.equal(calls.length, 2);
});

test("billing, auth and request errors are not retried", async () => {
  for (const [response, kind] of [
    [json(errorBody("insufficient_quota", "insufficient_quota"), 429), "quota"],
    [
      json(
        errorBody("insufficient_quota", "api_key_spend_limit_exceeded"),
        429,
      ),
      "quota",
    ],
    [
      json(errorBody("invalid_request_error", "invalid_api_key"), 401),
      "failed",
    ],
    [json(errorBody("invalid_request_error", null), 403), "failed"],
    [json(errorBody("invalid_request_error", null), 400), "failed"],
  ]) {
    const { calls, fetchImpl } = fakeFetch([response, json(okBody({}))]);
    assert.equal(
      await failureKind(translateText({ ...base, fetchImpl, retryDelayMs: 0 })),
      kind,
    );
    assert.equal(calls.length, 1);
  }
});

test("a long Retry-After is not waited on", async () => {
  const { calls, fetchImpl } = fakeFetch([
    json(errorBody("rate_limit_error", "rate_limit_exceeded"), 429, {
      "Retry-After": "60",
    }),
  ]);
  assert.equal(
    await failureKind(translateText({ ...base, fetchImpl, retryDelayMs: 0 })),
    "failed",
  );
  assert.equal(calls.length, 1);
});

test("refusals, incomplete responses and malformed output fail without retry", async () => {
  for (const body of [
    {
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "refusal", refusal: "I can't help with that." }],
        },
      ],
    },
    {
      status: "incomplete",
      incomplete_details: { reason: "max_output_tokens" },
    },
    okBody({ zh: "你好" }),
    okBody({ zh: "", en: "Hello" }),
    {
      status: "completed",
      output: [
        { type: "message", content: [{ type: "output_text", text: "{" }] },
      ],
    },
  ]) {
    const { calls, fetchImpl } = fakeFetch([json(body), json(okBody({}))]);
    const kind = await failureKind(
      translateText({ ...base, fetchImpl, retryDelayMs: 0 }),
    );
    assert.ok(kind === "failed" || kind === "refused", `got ${kind}`);
    assert.equal(calls.length, 1);
  }
});

test("a provider that never responds times out on each attempt, then stops", async (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const { calls, fetchImpl } = fakeFetch(["hang", "hang", "hang"]);
  const outcome = failureKind(
    translateText({ ...base, fetchImpl, timeoutMs: 15_000, retryDelayMs: 500 }),
  );
  await Promise.resolve();
  assert.equal(calls.length, 1);
  mock.timers.tick(15_000);
  await new Promise((resolve) => setImmediate(resolve));
  mock.timers.tick(500);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 2);
  mock.timers.tick(15_000);
  assert.equal(await outcome, "timeout");
  assert.equal(calls.length, 2);
});

test("caller cancellation stops the request and is not retried", async () => {
  const controller = new AbortController();
  const { calls, fetchImpl } = fakeFetch(["hang", json(okBody({}))]);
  const outcome = failureKind(
    translateText({ ...base, fetchImpl, signal: controller.signal }),
  );
  await Promise.resolve();
  controller.abort();
  assert.equal(await outcome, "AbortError");
  assert.equal(calls.length, 1);
});

test("cancelling during the retry wait sends no second request", async (t) => {
  mock.timers.enable({ apis: ["setTimeout"] });
  t.after(() => mock.timers.reset());
  const controller = new AbortController();
  const { calls, fetchImpl } = fakeFetch([
    json(errorBody("server_error", null), 500),
    json(okBody({ zh: "你好", en: "Hello" })),
  ]);
  const outcome = failureKind(
    translateText({
      ...base,
      fetchImpl,
      signal: controller.signal,
      retryDelayMs: 500,
    }),
  );
  await new Promise((resolve) => setImmediate(resolve));
  controller.abort();
  mock.timers.tick(500);
  assert.equal(await outcome, "AbortError");
  assert.equal(calls.length, 1);
});

test("an already-cancelled signal sends nothing", async () => {
  const { calls, fetchImpl } = fakeFetch([json(okBody({}))]);
  assert.equal(
    await failureKind(
      translateText({ ...base, fetchImpl, signal: AbortSignal.abort() }),
    ),
    "AbortError",
  );
  assert.equal(calls.length, 0);
});
