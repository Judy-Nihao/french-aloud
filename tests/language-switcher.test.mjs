import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { LanguageSwitcher } = loadTs("../components/LanguageSwitcher.tsx", {
  "@/lib/reading-language": loadTs("../lib/reading-language.ts"),
});
const render = (value) =>
  renderToStaticMarkup(
    createElement(LanguageSwitcher, { value, onChange: () => {} }),
  );

test("the title is one button naming the reading language", () => {
  for (const [value, name, flag] of [
    ["fr", "Français", "🇫🇷"],
    ["ja", "日本語", "🇯🇵"],
  ]) {
    const html = render(value);
    // The heading holds the whole switch.
    assert.match(html, /^<h1[^>]*><button/);
    assert.equal((html.match(/<button/g) ?? []).length, 1);
    assert.match(html, new RegExp(`aria-label="Read aloud in: ${name}"`));
    assert.match(html, /aria-haspopup="listbox"/);
    assert.match(html, />Read aloud in</);
    // The marker sits on the name only, not on the flag or chevron.
    assert.match(
      html,
      new RegExp(`<span lang="${value}" class="highlight">${name}</span>`),
    );
    assert.match(html, new RegExp(`aria-hidden="true"[^>]*>${flag}</span>`));
    assert.doesNotMatch(html, /Aloud<|undefined|\[object/);
  }
});
