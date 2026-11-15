import test from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";
const auth = loadTs("../lib/access-token.ts");
const voices = loadTs("../lib/voices.ts");
const { GET } = loadTs("../app/api/voices/route.ts", {
  "@/lib/access-token": auth,
  "@/lib/voices": voices,
});
const original = process.env.APP_ACCESS_TOKEN;
const originalFetch = globalThis.fetch;
test.after(() => {
  if (original === undefined) delete process.env.APP_ACCESS_TOKEN;
  else process.env.APP_ACCESS_TOKEN = original;
  globalThis.fetch = originalFetch;
});
const request = (authorization) =>
  new Request("http://localhost/api/voices", {
    headers: authorization ? { Authorization: authorization } : {},
  });
test("voices fails closed, rejects malformed and wrong tokens, accepts exact bearer token without provider calls", async () => {
  globalThis.fetch = () => {
    throw new Error("Provider must not be called");
  };
  for (const configured of [undefined, "", "   "]) {
    if (configured === undefined) delete process.env.APP_ACCESS_TOKEN;
    else process.env.APP_ACCESS_TOKEN = configured;
    const response = GET(request("Bearer unit-test-token"));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  process.env.APP_ACCESS_TOKEN = "unit-test-token";
  for (const header of [
    null,
    "Basic unit-test-token",
    "Bearer wrong",
    "Bearer unit-test-token extra",
    "Bearer tiny",
  ]) {
    const response = GET(request(header));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.ok(!(await response.text()).includes("unit-test-token"));
  }
  const response = GET(request("Bearer unit-test-token"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal((await response.json()).voices.length, voices.voices.length);
  process.env.APP_ACCESS_TOKEN = "rotated-token";
  assert.equal(GET(request("Bearer unit-test-token")).status, 401);
  assert.equal(GET(request("Bearer rotated-token")).status, 200);
});
