import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const oklch = (name) => {
  const match = css.match(
    new RegExp(`--${name}:[^;]*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)`),
  );
  assert.ok(match, `${name} is an oklch colour`);
  return match.slice(1, 4).map(Number);
};
// OKLCH to relative luminance (WCAG), through linear sRGB.
const luminance = ([l, c, h]) => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const r = clamp(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_);
  const g = clamp(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_);
  const bl = clamp(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
};
const contrast = (x, y) => {
  const [hi, lo] = [luminance(x), luminance(y)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
};
const hue = (name) => {
  const match = css.match(
    new RegExp(`--${name}:[^;]*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)`),
  );
  assert.ok(match, `${name} is an oklch colour`);
  return Number(match[3]);
};
const apart = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// 2026-12-27: the female orange-red sat 12° from the error red and read as an
// error. Female is pink, turned toward blue, and must stay clear of error.
test("the female category colours stay well clear of the error red", () => {
  const error = hue("color-error");
  for (const name of [
    "color-female-surface",
    "color-female-text",
    "shadow-female-chip",
  ]) {
    assert.ok(
      apart(hue(name), error) >= 30,
      `${name} is ${apart(hue(name), error)}° from error`,
    );
  }
});

test("the female colours share one hue", () => {
  const hues = [
    "color-female-surface",
    "color-female-text",
    "shadow-female-chip",
  ].map(hue);
  assert.equal(new Set(hues).size, 1);
});

// The lighter sakura pink sits near the 4.5:1 floor, so guard it.
test("female text stays readable on white and on its own surface", () => {
  const text = oklch("color-female-text");
  const onWhite = contrast(text, [1, 0, 0]);
  const onSurface = contrast(text, oklch("color-female-surface"));
  assert.ok(onWhite >= 4.5, `on white ${onWhite.toFixed(2)}`);
  assert.ok(onSurface >= 4.5, `on surface ${onSurface.toFixed(2)}`);
});
