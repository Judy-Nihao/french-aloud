import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { SegmentedControl } = await loadTs(
  "../components/ui/SegmentedControl.tsx",
);

const render = (value) =>
  renderToStaticMarkup(
    createElement(SegmentedControl, {
      name: "reading-language",
      label: "Language",
      value,
      onChange: () => {},
      options: [
        { value: "fr", label: "FR", name: "Français" },
        { value: "ja", label: "日", name: "日本語", lang: "ja" },
      ],
    }),
  );

test("the segmented control is one named radio group", () => {
  const html = render("ja");
  assert.match(html, /role="radiogroup" aria-label="Language"/);
  assert.equal(html.match(/type="radio"/g).length, 2);
  assert.equal(html.match(/name="reading-language"/g).length, 2);
});

test("only the current value is checked, and abbreviations get a spoken name", () => {
  const html = render("ja");
  const inputs = html.match(/<input[^>]*>/g);
  const fr = inputs.find((tag) => tag.includes('value="fr"'));
  const ja = inputs.find((tag) => tag.includes('value="ja"'));
  assert.doesNotMatch(fr, /checked/);
  assert.match(fr, /aria-label="Français"/);
  assert.match(ja, /checked=""/);
  assert.match(ja, /aria-label="日本語"/);
  assert.match(html, /<label[^>]*lang="ja"[^>]*>.*日<\/label>/s);
  assert.doesNotMatch(html, /undefined|\[object/);
});
