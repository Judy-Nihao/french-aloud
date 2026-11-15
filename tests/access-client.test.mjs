import test from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";
const { testAccessToken } = loadTs("../lib/access-client.ts");
const original = globalThis.fetch;
test.after(() => {
  globalThis.fetch = original;
});
test("connection test attaches only the user token and forwards cancellation", async () => {
  const controller = new AbortController();
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "/api/voices");
    assert.deepEqual(options.headers, { Authorization: "Bearer test-input" });
    assert.equal(options.cache, "no-store");
    assert.equal(options.signal, controller.signal);
    return Response.json({ voices: [{ id: "voice-id", name: "Voice" }] });
  };
  await testAccessToken("test-input", controller.signal);
});
test("connection test rejects HTTP failures and malformed voices", async () => {
  for (const status of [401, 503]) {
    globalThis.fetch = async () => Response.json({}, { status });
    await assert.rejects(
      testAccessToken("test-input", new AbortController().signal),
      { status },
    );
  }
  for (const body of [
    {},
    { voices: [] },
    { voices: [null] },
    { voices: [{ id: "", name: "Voice" }] },
  ]) {
    globalThis.fetch = async () => Response.json(body);
    await assert.rejects(
      testAccessToken("test-input", new AbortController().signal),
      /invalid voice list/,
    );
  }
});
