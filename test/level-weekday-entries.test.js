/* eslint-disable no-var */
const test = require("node:test");
const assert = require("node:assert/strict");
const { levelWeekdayEntries } = require("../src/lib/level-weekday-entries");

test("basic counting per level and weekday", () => {
  const sessions = [
    { level: "A", startWeekday: 1 },
    { level: "A", startWeekday: 2 },
    { level: "B", startWeekday: 1 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out, [
    { level: "A", weekdays: [0, 1, 1, 0, 0, 0, 0] },
    { level: "B", weekdays: [0, 1, 0, 0, 0, 0, 0] },
  ]);
});

test("boundary weekdays 0 and 6 are counted", () => {
  const sessions = [
    { level: "L1", startWeekday: 0 },
    { level: "L1", startWeekday: 6 },
    { level: "L2", startWeekday: 0 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out, [
    { level: "L1", weekdays: [1, 0, 0, 0, 0, 0, 1] },
    { level: "L2", weekdays: [1, 0, 0, 0, 0, 0, 0] },
  ]);
});

test("out‑of‑range weekdays are ignored", () => {
  const sessions = [
    { level: "X", startWeekday: -1 },
    { level: "X", startWeekday: 7 },
    { level: "Y", startWeekday: 3 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out, [
    { level: "Y", weekdays: [0, 0, 0, 1, 0, 0, 0] },
  ]);
});

test("non‑integer weekdays are ignored", () => {
  const sessions = [
    { level: "Z", startWeekday: 2.5 },
    { level: "Z", startWeekday: 4 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out, [
    { level: "Z", weekdays: [0, 0, 0, 0, 1, 0, 0] },
  ]);
});

test("sessions missing level are ignored", () => {
  const sessions = [
    { startWeekday: 1 },
    { level: "", startWeekday: 2 },
    { level: "Valid", startWeekday: 3 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out, [
    { level: "Valid", weekdays: [0, 0, 0, 1, 0, 0, 0] },
  ]);
});

test("output is sorted by level ascending", () => {
  const sessions = [
    { level: "b", startWeekday: 1 },
    { level: "a", startWeekday: 2 },
    { level: "c", startWeekday: 3 },
  ];
  const out = levelWeekdayEntries(sessions);
  assert.deepStrictEqual(out.map((o) => o.level), ["a", "b", "c"]);
});

test("empty array returns empty array", () => {
  assert.deepStrictEqual(levelWeekdayEntries([]), []);
});

test("non‑array input returns empty array and does not mutate input", () => {
  const input = { not: "an array" };
  const copy = JSON.parse(JSON.stringify(input));
  assert.deepStrictEqual(levelWeekdayEntries(input), []);
  assert.deepStrictEqual(input, copy);
});

test("null and non-object sessions are ignored", () => {
  const sessions = [
    null,
    undefined,
    0,
    "A",
    false,
    { level: "A", startWeekday: 4 },
  ];

  assert.deepStrictEqual(levelWeekdayEntries(sessions), [
    { level: "A", weekdays: [0, 0, 0, 0, 1, 0, 0] },
  ]);
});
