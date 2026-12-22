import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./load-ts.mjs";

const { readPastedText, pasteLabel } = loadTs("../lib/clipboard-paste.ts");

// A stand-in for navigator.clipboard: no real clipboard is read.
const clipboard = (readText) => ({ readText });

test("pasted text comes back trimmed", async () => {
  assert.deepEqual(
    await readPastedText(clipboard(async () => "  Merci beaucoup\n")),
    { status: "text", text: "Merci beaucoup" },
  );
});

test("an empty or blank clipboard has nothing to paste", async () => {
  for (const value of ["", "  \n\t "])
    assert.deepEqual(await readPastedText(clipboard(async () => value)), {
      status: "empty",
    });
});

test("a refused or dismissed paste fails without throwing", async () => {
  // Safari rejects when the Paste callout is dismissed; Chrome when the
  // clipboard-read permission is denied.
  const denied = clipboard(async () => {
    throw new DOMException("denied", "NotAllowedError");
  });
  assert.deepEqual(await readPastedText(denied), { status: "failed" });
  const broken = clipboard(async () => {
    throw new Error("anything else");
  });
  assert.deepEqual(await readPastedText(broken), { status: "failed" });
});

test("a browser without clipboard reading fails instead of throwing", async () => {
  assert.deepEqual(await readPastedText(undefined), { status: "failed" });
  assert.deepEqual(await readPastedText({}), { status: "failed" });
});

test("the button reads Paste, and names a missing or failed paste for a moment", () => {
  assert.equal(pasteLabel("idle"), "Paste");
  assert.equal(pasteLabel("empty"), "Nothing to paste");
  assert.equal(pasteLabel("failed"), "Paste failed");
});
