import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { TranslationResult } = loadTs("../components/TranslationPreview.tsx", {
  "@/lib/translation-client": { createTranslationLoader: () => ({}) },
  "@/components/ui/Button": loadTs("../components/ui/Button.tsx"),
});
const render = (state, language = "zh") =>
  renderToStaticMarkup(
    createElement(TranslationResult, {
      state,
      language,
      onRetry: () => {},
    }),
  );

test("loading shows Translating… and no retry", () => {
  const html = render({ status: "loading", text: "Merci" });
  assert.match(html, /Translating…/);
  assert.doesNotMatch(html, /Try again|role="alert"/);
});

test("success shows only the selected language, escaped", () => {
  const state = {
    status: "success",
    text: "Merci",
    translation: { zh: "謝謝 <b>", en: "Thank you" },
  };
  const zh = render(state, "zh");
  assert.match(zh, /謝謝 &lt;b&gt;/);
  assert.doesNotMatch(zh, /Thank you/);
  assert.match(render(state, "en"), /Thank you/);
});

test("errors are alerts with a Try again button", () => {
  const html = render({
    status: "error",
    text: "Merci",
    message: "Translation took too long. Try again.",
  });
  assert.equal((html.match(/role="alert"/g) ?? []).length, 1);
  assert.match(html, /Translation took too long\. Try again\./);
  assert.match(html, /<button[^>]*>.*Try again<\/button>/s);
});
