import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./load-ts.mjs";

const { listenLabel } = loadTs("../lib/listen-label.ts");

test("the main button reads Listen, Cancel while loading and Listening… while playing", () => {
  assert.deepEqual(listenLabel("idle"), {
    text: "Listen",
    ariaLabel: undefined,
  });
  assert.deepEqual(listenLabel("loading"), {
    text: "Cancel",
    ariaLabel: undefined,
  });
  assert.deepEqual(listenLabel("playing"), {
    text: "Listening…",
    ariaLabel: "Listening, press to stop",
  });
});
