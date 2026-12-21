import { loadTs } from "./load-ts.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const source = fs.readFileSync(
  new URL("../app/api/tts/route.ts", import.meta.url),
  "utf8",
);
const code = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const encoder = new TextEncoder();
const packet = (event) => encoder.encode(JSON.stringify(event) + "\n");
let calls = 0,
  provider,
  lastOptions;
const exports = {};
new Function("require", "exports", code)((name) => {
  if (name === "@/lib/access-token") return loadTs("../lib/access-token.ts");
  if (name === "@/lib/elevenlabs-voices")
    return { isAllowedVoiceId: (id) => id === "allowed" };
  if (name === "@/lib/elevenlabs-stream")
    return {
      speechModel: "eleven_v4_turbo",
      voiceSettings: { stability: 0.5, similarity_boost: 0.75 },
      createSpeechStream: (options) => {
        calls++;
        lastOptions = options;
        return new ReadableStream({
          start(c) {
            provider = c;
          },
        });
      },
    };
  return require(name);
}, exports);
const originalAccess = process.env.APP_ACCESS_TOKEN;
process.env.APP_ACCESS_TOKEN = "test-access-token";
const original = process.env.ELEVENLABS_API_KEY;
process.env.ELEVENLABS_API_KEY = "test-only-key";
test.after(() => {
  if (originalAccess === undefined) delete process.env.APP_ACCESS_TOKEN;
  else process.env.APP_ACCESS_TOKEN = originalAccess;
  if (original === undefined) delete process.env.ELEVENLABS_API_KEY;
  else process.env.ELEVENLABS_API_KEY = original;
});
const request = (body, signal, token = "test-access-token") =>
  new Request("http://localhost/api/tts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  });

test("invalid requests never invoke the provider", async () => {
  for (const body of [
    { text: "" },
    { text: "Bonjour", voiceId: "unknown" },
    { text: "x".repeat(5001), voiceId: "allowed" },
    [],
  ]) {
    assert.equal((await exports.POST(request(body))).status, 400);
  }
  assert.equal(calls, 0);
});
test("forwards the first chunk immediately and caches only completed audio; speed is not a generation setting", async () => {
  const before = calls;
  const response = await exports.POST(
    request({ text: "Bonjour", voiceId: "allowed", speed: 0.7 }),
  );
  assert.equal(response.headers.get("X-TTS-Cache"), "MISS");
  const reader = response.body.getReader();
  provider.enqueue(packet({ audio: "b25l" }));
  assert.match(new TextDecoder().decode((await reader.read()).value), /b25l/);
  provider.enqueue(packet({ done: true }));
  provider.close();
  while (!(await reader.read()).done) {}
  const cached = await exports.POST(
    request({ text: "Bonjour", voiceId: "allowed", speed: 1.2 }),
  );
  assert.equal(cached.headers.get("X-TTS-Cache"), "HIT");
  assert.match(await cached.text(), /done/);
  assert.equal(calls, before + 1);
});
test("partial provider failures are never cached", async () => {
  const payload = { text: "Erreur", voiceId: "allowed" };
  const response = await exports.POST(request(payload));
  const reading = response.text();
  provider.enqueue(packet({ audio: "b25l" }));
  provider.enqueue(packet({ error: "Unavailable" }));
  provider.close();
  await reading;
  const retry = await exports.POST(request(payload));
  assert.equal(retry.headers.get("X-TTS-Cache"), "MISS");
  const readingRetry = retry.text();
  provider.enqueue(packet({ error: "Unavailable" }));
  provider.close();
  await readingRetry;
});
test("aborted requests are not cached even if a final frame races with abort", async () => {
  const abort = new AbortController();
  const payload = { text: "Annuler", voiceId: "allowed" };
  const response = await exports.POST(request(payload, abort.signal));
  const reading = response.text();
  provider.enqueue(packet({ audio: "b25l" }));
  abort.abort();
  provider.enqueue(packet({ done: true }));
  provider.close();
  await reading;
  const retry = await exports.POST(request(payload));
  assert.equal(retry.headers.get("X-TTS-Cache"), "MISS");
  const readingRetry = retry.text();
  provider.enqueue(packet({ error: "Unavailable" }));
  provider.close();
  await readingRetry;
});

test("auth runs before body parsing, provider and even a completed cache hit", async () => {
  const before = calls;
  for (const token of [null, "wrong", "test-access-token-longer"]) {
    const response = await exports.POST(
      request({ text: "Bonjour", voiceId: "allowed" }, undefined, token),
    );
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("X-TTS-Cache"), null);
  }
  const invalid = new Request("http://localhost/api/tts", {
    method: "POST",
    body: "not json",
  });
  assert.equal((await exports.POST(invalid)).status, 401);
  process.env.APP_ACCESS_TOKEN = "rotated-test-token";
  assert.equal(
    (await exports.POST(request({ text: "Bonjour", voiceId: "allowed" })))
      .status,
    401,
  );
  for (const value of ["", "   "]) {
    process.env.APP_ACCESS_TOKEN = value;
    assert.equal(
      (await exports.POST(request({ text: "Bonjour", voiceId: "allowed" })))
        .status,
      503,
    );
  }
  delete process.env.APP_ACCESS_TOKEN;
  assert.equal((await exports.POST(request({}))).status, 503);
  process.env.APP_ACCESS_TOKEN = "test-access-token";
  assert.equal(calls, before);
});

test("Japanese text is spoken with the ja language code and cached apart from French", async () => {
  const finish = async (response) => {
    const reading = response.text();
    provider.enqueue(packet({ audio: "b25l" }));
    provider.enqueue(packet({ done: true }));
    provider.close();
    await reading;
  };
  const text = `漢字 ${Date.now()}`;
  const ja = await exports.POST(
    request({ text, voiceId: "allowed", language: "ja" }),
  );
  assert.equal(lastOptions.languageCode, "ja");
  await finish(ja);
  const fr = await exports.POST(request({ text, voiceId: "allowed" }));
  assert.equal(fr.headers.get("X-TTS-Cache"), "MISS");
  assert.equal(lastOptions.languageCode, "fr");
  await finish(fr);
  const again = await exports.POST(
    request({ text, voiceId: "allowed", language: "ja" }),
  );
  assert.equal(again.headers.get("X-TTS-Cache"), "HIT");
  const before = calls;
  const other = await exports.POST(
    request({ text, voiceId: "allowed", language: "de" }),
  );
  assert.equal(other.status, 400);
  assert.equal(calls, before);
});
