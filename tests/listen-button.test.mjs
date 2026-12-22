import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./load-ts.mjs";

const { listenLabel, listenDisabled } = loadTs("../lib/listen-label.ts");

test("the main button reads Play, Cancel while loading and Playing… while playing", () => {
  assert.deepEqual(listenLabel("idle"), {
    text: "Play",
    ariaLabel: undefined,
  });
  assert.deepEqual(listenLabel("loading"), {
    text: "Cancel",
    ariaLabel: undefined,
  });
  assert.deepEqual(listenLabel("playing"), {
    text: "Playing…",
    ariaLabel: "Playing, press to stop",
  });
});

test("Play is off for empty text or missing access, but Cancel always works", () => {
  assert.equal(
    listenDisabled({ text: "Merci", blocked: false, busy: false }),
    false,
  );
  assert.equal(listenDisabled({ text: "", blocked: false, busy: false }), true);
  assert.equal(
    listenDisabled({ text: "  \n ", blocked: false, busy: false }),
    true,
  );
  assert.equal(
    listenDisabled({ text: "Merci", blocked: true, busy: false }),
    true,
  );
  // While loading or playing the button stops playback, so it stays usable.
  assert.equal(listenDisabled({ text: "", blocked: true, busy: true }), false);
});
