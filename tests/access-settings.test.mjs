import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

// The submit button, whatever order its attributes render in.
const submitButton = (html) =>
  html.match(/<button[^>]*type="submit"[^>]*>(.*?)<\/button>/)?.[0] ?? "";

const { AccessSettings } = loadTs("../components/AccessSettings.tsx", {
  "@/components/ui/Button": loadTs("../components/ui/Button.tsx"),
});

const render = (access) =>
  renderToStaticMarkup(
    createElement(AccessSettings, {
      access: {
        open: true,
        loaded: true,
        busy: false,
        draft: "",
        tokenStatus: "empty",
        message: "",
        setDraft: () => {},
        testAndSave: async () => {},
        clear: () => {},
        ...access,
      },
    }),
  );

// 2026-12-27: an empty grey circle before the label read as an unticked
// checkbox, so the empty field shows no status mark at all.
test("an empty token field asks for a token and shows no checkbox-like mark", () => {
  const html = render({});
  const label = html.match(
    /<label[^>]*for="access-token"[^>]*>(.*?)<\/label>/s,
  );
  assert.ok(label, "the field has a label");
  assert.equal(label[1].trim(), "Access token");
  assert.match(html, /placeholder="Paste your access token"/);
  assert.doesNotMatch(html, /Verified|Not accepted/);
  assert.match(submitButton(html), /disabled=""/);
  assert.match(submitButton(html), />Confirm</);
  assert.match(html, />Clear</);
  assert.match(html, />Saved only in this browser\.</);
  assert.doesNotMatch(
    html,
    /Test &amp; save|Clear saved token|undefined|\[object/,
  );
});

test("a confirmed token says Verified, a refused one says Not accepted", () => {
  const ready = render({ draft: "abc", tokenStatus: "ready" });
  assert.match(ready, />Verified</);
  assert.doesNotMatch(ready, /aria-invalid="true"/);
  const invalid = render({ draft: "abc", tokenStatus: "invalid" });
  assert.match(invalid, />Not accepted</);
  assert.match(invalid, /aria-invalid="true"/);
});

test("while checking, the button reads Checking… and the field is locked", () => {
  const html = render({ draft: "abc", busy: true });
  assert.match(submitButton(html), /disabled=""/);
  assert.match(submitButton(html), />Checking…</);
  assert.match(html, /<input[^>]*disabled=""/);
});

test("inside Settings, a refused token asks to check it, not to open Settings", () => {
  const { accessError, settingsAccessError } = loadTs(
    "../lib/access-client.ts",
  );
  assert.equal(settingsAccessError(401), "Check the token and try again.");
  // Other failures keep the shared wording, which already fits Settings.
  assert.equal(settingsAccessError(503), accessError(503));
  assert.equal(settingsAccessError(0), accessError(0));
  // The reading page still points the reader to Settings.
  assert.match(accessError(401), /Open Settings/);
});
