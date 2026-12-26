import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { voices } = loadTs("../lib/voices.ts");
const { VoiceCard } = loadTs("../components/VoiceCard.tsx", {
  "@/lib/voices": loadTs("../lib/voices.ts"),
});

const victoria = voices.find((voice) => voice.name.startsWith("Victoria"));
const render = (gender) =>
  renderToStaticMarkup(
    createElement(VoiceCard, {
      gender,
      selectedVoiceId: victoria.id,
      onSelect: () => {},
    }),
  );

// 2026-12-27 floor panel: the voice groups are flat sections of one sheet,
// so "Selected" alone marks the group in use (the 1 px outline is gone).
test("the group with the voice in use shows it and says Selected, with no outline", () => {
  const html = render("female");
  assert.match(html, /aria-label="Female voices"/);
  assert.match(html, /aria-current="true"/);
  assert.match(html, />Selected</);
  assert.doesNotMatch(html, /outline-female-line|class="sheet/);
  assert.match(html, />Victoria - Warm and calm</);
  assert.doesNotMatch(html, /Choose a female voice|undefined|\[object/);
});

test("the other card shows its placeholder without Selected or an outline", () => {
  const html = render("male");
  assert.match(html, /aria-label="Male voices"/);
  assert.match(html, />Choose a male voice</);
  assert.doesNotMatch(
    html,
    /aria-current|>Selected<|outline-male-line|class="sheet/,
  );
});

// 2026-12-27: an unchosen group's chip is text and outline only; the chosen
// group's chip is filled.
test("only the chosen group's chip is filled; the other keeps text and outline", () => {
  const chip = (html) =>
    html.match(/<[a-z]+[^>]*>[^<]*voices<\/[a-z]+>/)?.[0] ?? "";
  const female = chip(render("female"));
  assert.match(female, />Female voices</);
  assert.match(female, /bg-female-surface/);
  assert.match(female, /shadow-female-chip/);
  const male = chip(render("male"));
  assert.match(male, />Male voices</);
  assert.doesNotMatch(male, /bg-male-surface/);
  assert.match(male, /text-male-text/);
  // Without a fill the 0.5 px chip hairline vanished (2026-12-27), so the
  // unfilled chip gets a 1 px ring in its category colour.
  assert.match(male, /inset-ring-male-text\/40/);
});

test("Selected is written in the chosen group's colour", () => {
  assert.match(
    render("female"),
    /<span[^>]*class="[^"]*text-female-text[^"]*"[^>]*>Selected<\/span>/,
  );
});

// 2026-12-27: grey alone did not mark the chosen voice; its field takes the
// group's surface colour, while an unchosen field stays grey.
test("the chosen group's voice field takes its colour; the other stays grey", () => {
  const field = (html) =>
    html.match(/<button[^>]*role="combobox"[^>]*>/)?.[0] ?? "";
  const female = field(render("female"));
  assert.match(female, /bg-female-surface/);
  assert.doesNotMatch(female, /bg-tray/);
  const male = field(render("male"));
  assert.match(male, /bg-tray/);
  assert.doesNotMatch(male, /bg-male-surface/);
});
