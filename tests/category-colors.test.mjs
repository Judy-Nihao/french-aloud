import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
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
