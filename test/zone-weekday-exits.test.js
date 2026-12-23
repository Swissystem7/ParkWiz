"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneWeekdayExits } = require("../src/lib/zone-weekday-exits");

test("exits per weekday per zone", () => {
  const sessions = [
    { zone: "A", endWeekday: 0 },
    { zone: "A", endWeekday: 0 },
    { zone: "A", endWeekday: 6 },
    { zone: "B", endWeekday: 3 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "A", weekdays: [2, 0, 0, 0, 0, 0, 1] },
    { zone: "B", weekdays: [0, 0, 0, 1, 0, 0, 0] },
  ]);
});

test("boundary weekdays 0 and 6", () => {
  const sessions = [
    { zone: "X", endWeekday: 0 },
    { zone: "X", endWeekday: 6 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "X", weekdays: [1, 0, 0, 0, 0, 0, 1] },
  ]);
});

test("out of range weekday ignored", () => {
  const sessions = [
    { zone: "A", endWeekday: -1 },
    { zone: "A", endWeekday: 7 },
    { zone: "A", endWeekday: 3 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "A", weekdays: [0, 0, 0, 1, 0, 0, 0] },
  ]);
});

test("non-integer weekday ignored", () => {
  const sessions = [
    { zone: "A", endWeekday: 2.5 },
    { zone: "A", endWeekday: "2" },
    { zone: "A", endWeekday: null },
    { zone: "A", endWeekday: 2 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "A", weekdays: [0, 0, 1, 0, 0, 0, 0] },
  ]);
});

test("missing zone ignored", () => {
  const sessions = [
    { zone: "", endWeekday: 1 },
    { zone: null, endWeekday: 1 },
    { endWeekday: 1 },
    { zone: "B", endWeekday: 1 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "B", weekdays: [0, 1, 0, 0, 0, 0, 0] },
  ]);
});

test("sorted by zone", () => {
  const sessions = [
    { zone: "C", endWeekday: 1 },
    { zone: "A", endWeekday: 1 },
    { zone: "B", endWeekday: 1 },
  ];
  const result = zoneWeekdayExits(sessions);
  assert.deepEqual(result, [
    { zone: "A", weekdays: [0, 1, 0, 0, 0, 0, 0] },
    { zone: "B", weekdays: [0, 1, 0, 0, 0, 0, 0] },
    { zone: "C", weekdays: [0, 1, 0, 0, 0, 0, 0] },
  ]);
});

test("empty input", () => {
  const result = zoneWeekdayExits([]);
  assert.deepEqual(result, []);
});

test("non-array input", () => {
  assert.deepEqual(zoneWeekdayExits(null), []);
  assert.deepEqual(zoneWeekdayExits(undefined), []);
  assert.deepEqual(zoneWeekdayExits({}), []);
  assert.deepEqual(zoneWeekdayExits("string"), []);
});

test("inputs not mutated", () => {
  const sessions = [
    { zone: "A", endWeekday: 2 },
    { zone: "B", endWeekday: 4 },
  ];
  const clone = JSON.parse(JSON.stringify(sessions));
  zoneWeekdayExits(sessions);
  assert.deepEqual(sessions, clone);
});

test("null and non-object sessions ignored", () => {
  const sessions = [
    null,
    undefined,
    42,
    "Z1",
    true,
    { zone: "Z1", endWeekday: 3 },
  ];

  assert.deepStrictEqual(zoneWeekdayExits(sessions), [
    { zone: "Z1", weekdays: [0, 0, 0, 1, 0, 0, 0] },
  ]);
});
