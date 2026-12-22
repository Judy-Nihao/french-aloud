import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./load-ts.mjs";

const { samples } = loadTs("../lib/reading-language.ts");
const { listenedKey, translationTarget } = loadTs(
  "../lib/translation-target.ts",
  { "./reading-language": loadTs("../lib/reading-language.ts") },
);

// Translation waits for Play (2026-12-23; the button was called Listen then): typing alone sends nothing.
const none = new Set();

test("typing sends nothing until Play is pressed for that text", () => {
  assert.equal(translationTarget("Bonjour", "fr", none), "");
  const listened = new Set([listenedKey("Bonjour", "fr")]);
  assert.equal(translationTarget(" Bonjour ", "fr", listened), "Bonjour");
});

test("editing after Play empties the cards until Play is pressed again", () => {
  const listened = new Set([listenedKey("Bonjour", "fr")]);
  assert.equal(translationTarget("Bonjour à tous", "fr", listened), "");
  // Going back to a listened text shows it again (from the cache).
  assert.equal(translationTarget("Bonjour", "fr", listened), "Bonjour");
});

test("a listened text counts only in the language it was listened in", () => {
  const listened = new Set([listenedKey("漢字", "ja")]);
  assert.equal(translationTarget("漢字", "fr", listened), "");
  assert.equal(translationTarget("漢字", "ja", listened), "漢字");
});

test("the sample shows its fixed translation without Play", () => {
  assert.equal(translationTarget(samples.fr.text, "fr", none), samples.fr.text);
  assert.equal(translationTarget(samples.ja.text, "ja", none), samples.ja.text);
});

test("empty text has nothing to translate", () => {
  assert.equal(
    translationTarget("  \n", "fr", new Set([listenedKey("", "fr")])),
    "",
  );
});
