import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { TranslationResult, TranslationPreview, TranslationPlaceholder } =
  loadTs("../components/TranslationPreview.tsx", {
    "@/components/ui/Button": loadTs("../components/ui/Button.tsx"),
    "@/components/ui/Loading": loadTs("../components/ui/Loading.tsx"),
    "@/components/ui/SegmentedControl": loadTs(
      "../components/ui/SegmentedControl.tsx",
    ),
  });
const render = (state, language = "zh") =>
  renderToStaticMarkup(
    createElement(TranslationResult, {
      state,
      language,
      onRetry: () => {},
    }),
  );

test("loading shows a skeleton, with Translating… only for screen readers", () => {
  const html = render({ status: "loading", text: "Merci" });
  // Visible placeholder lines, hidden from assistive technology.
  const skeleton = html.match(
    /<div[^>]*aria-hidden="true"[^>]*>(.*?)<\/div><\/div>/s,
  );
  assert.ok(skeleton, "expected an aria-hidden skeleton");
  assert.ok(
    (skeleton[1].match(/<div/g) ?? []).length >= 2,
    "two placeholder lines",
  );
  // The words exist once, and only in screen-reader-only text.
  assert.equal((html.match(/Translating…/g) ?? []).length, 1);
  assert.match(html, /<span class="sr-only">Translating…<\/span>/);
  // Master UI sweep bars; globals.css stops the sweep under reduced motion.
  assert.equal((skeleton[0].match(/class="skeleton /g) ?? []).length, 2);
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

const renderPreview = (props) =>
  renderToStaticMarkup(
    createElement(TranslationPreview, {
      active: true,
      state: { status: "idle" },
      onRetry: () => {},
      language: "zh",
      onLanguageChange: () => {},
      ...props,
    }),
  );

test("the card shows from the start, with a placeholder before any text", () => {
  // useTranslation reports inactive for blank text or missing access.
  for (const props of [{ active: false }]) {
    const html = renderPreview(props);
    assert.match(html, /<h2[^>]*>.*Translate<\/h2>/s);
    assert.match(html, /role="radiogroup" aria-label="Translation language"/);
    // 中 is selected by default, so the hint is in Chinese.
    assert.match(
      html,
      /<p[^>]*lang="zh-Hant-TW"[^>]*>按下 Play 開始翻譯。<\/p>/,
    );
    // Nothing is loading, so no skeleton and no Translating….
    assert.doesNotMatch(html, /Translating|class="skeleton|aria-busy/);
  }
});

test("the card is always open and switches language with a 中／EN radio group", () => {
  const html = renderPreview();
  assert.match(html, /<h2[^>]*>.*Translate<\/h2>/s);
  // No collapsible header and no dropdown any more.
  assert.doesNotMatch(html, /aria-expanded|<select/);
  assert.match(html, /role="radiogroup" aria-label="Translation language"/);
  assert.match(html, /<input[^>]*checked=""[^>]*value="zh"[^>]*\/>中<\/label>/);
  assert.match(
    html,
    /<input(?![^>]*checked)[^>]*value="en"[^>]*\/>EN<\/label>/,
  );
  // Before the first result the card already shows the loading skeleton,
  // a spinner by the heading, and marks itself busy.
  assert.match(html, /<span class="sr-only">Translating…<\/span>/);
  assert.match(html, /<section[^>]*aria-busy="true"/);
  assert.match(html, /role="status" aria-label="Translating"/);
});

test("the placeholder follows the selected language", () => {
  const html = (language) =>
    renderToStaticMarkup(createElement(TranslationPlaceholder, { language }));
  assert.match(html("zh"), /lang="zh-Hant-TW"[^>]*>按下 Play 開始翻譯。</);
  assert.match(html("en"), /lang="en"[^>]*>Press Play to translate\.</);
});

test("a result or an error ends the busy state", () => {
  for (const state of [
    {
      status: "success",
      text: "Merci",
      translation: { zh: "謝謝", en: "Thank you" },
    },
    { status: "error", text: "Merci", message: "Translation failed." },
  ]) {
    const html = renderPreview({ state });
    assert.doesNotMatch(
      html,
      /aria-busy|aria-label="Translating"|class="skeleton/,
    );
  }
});

test("reduced motion stops the skeleton sweep and slows the spinner", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  const reduced = css.slice(
    css.indexOf("@media (prefers-reduced-motion: reduce)"),
  );
  assert.match(
    reduced,
    /\.skeleton\s*\{[^}]*animation: none|\.skeleton,?[\s\S]*?animation: none/,
  );
  assert.match(reduced, /\.spinner\s*\{\s*animation-duration/);
});
