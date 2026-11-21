import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { StatusToast } = loadTs("../components/StatusToast.tsx");
const render = (status) =>
  renderToStaticMarkup(createElement(StatusToast, { status }));

test("no status renders no toast or live region", () => {
  assert.equal(render(null), "");
});

test("preparing is one status region with a decorative icon", () => {
  const html = render({ state: "loading", message: "Preparing Aurore..." });
  assert.equal((html.match(/role="status"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /role="alert"|aria-live=/);
  assert.match(html, /Preparing Aurore\.\.\./);
  assert.match(html, /<svg[^>]*aria-hidden="true"/);
});

test("errors are alerts and untrusted text is escaped", () => {
  const html = render({
    state: "error",
    message: "Unable to play <script>bad()</script> & retry",
  });
  assert.equal((html.match(/role="alert"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /<script>|role="status"|aria-live=/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt; &amp; retry/);
});

test("a nonempty success message uses status semantics", () => {
  const html = render({ state: "success", message: "Ready" });
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /role="alert"/);
  assert.match(html, /Ready/);
});
