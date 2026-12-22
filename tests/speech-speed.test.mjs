import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./load-ts.mjs";

const { SpeechSpeedControl, speedFillClass } = loadTs(
  "../components/SpeechSpeedControl.tsx",
);
const render = (value) =>
  renderToStaticMarkup(
    createElement(SpeechSpeedControl, { value, onChange: () => {} }),
  );

test("the lime fill follows each 0.05 step from 0.7× to 1.2×", () => {
  assert.equal(speedFillClass(0.7), "w-0");
  assert.equal(speedFillClass(1), "w-3/5");
  assert.equal(speedFillClass(1.2), "w-full");
  // Floating-point input from the range still lands on its step.
  assert.equal(speedFillClass(0.7 + 0.05 * 3), "w-3/10");
  // Out-of-range values clamp instead of returning undefined.
  assert.equal(speedFillClass(0.5), "w-0");
  assert.equal(speedFillClass(2), "w-full");
});

test("the speed shows as text, with six ticks and three labels", () => {
  const html = render(1);
  assert.match(html, /<output[^>]*>1×<\/output>/);
  assert.match(html, /aria-valuetext="1×"/);
  assert.match(html, /w-3\/5/);
  assert.equal((html.match(/h-1 w-px bg-tick/g) ?? []).length, 6);
  for (const label of ["0.7×", "1×", "1.2×"])
    assert.ok(html.includes(`${label}</span>`));
  assert.doesNotMatch(html, />[^<]*normal|undefined|\[object/);
  assert.match(render(1.05), /<output[^>]*>1.05×<\/output>/);
});
