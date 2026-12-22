"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { longestFreeStreak } = require("../src/lib/longest-free-streak");

test("single free period", () => {
  const events = [
    { spotId: "A", state: "free", at: 1000 },
    { spotId: "A", state: "occupied", at: 5000 },
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [{ spotId: "A", longestMs: 4000 }]);
});

test("longest of several periods", () => {
  const events = [
    { spotId: "B", state: "free", at: 0 },
    { spotId: "B", state: "occupied", at: 2000 },
    { spotId: "B", state: "free", at: 3000 },
    { spotId: "B", state: "occupied", at: 10000 }, // 7000 ms
    { spotId: "B", state: "free", at: 11000 },
    { spotId: "B", state: "occupied", at: 15000 }, // 4000 ms
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [{ spotId: "B", longestMs: 7000 }]);
});

test("unfinished free period ignored", () => {
  const events = [
    { spotId: "C", state: "free", at: 100 },
    // no occupied event
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [{ spotId: "C", longestMs: 0 }]);
});

test("unsorted input is sorted internally", () => {
  const events = [
    { spotId: "D", state: "occupied", at: 5000 },
    { spotId: "D", state: "free", at: 1000 },
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [{ spotId: "D", longestMs: 4000 }]);
});

test("multiple spots are independent", () => {
  const events = [
    { spotId: "A", state: "free", at: 0 },
    { spotId: "A", state: "occupied", at: 1000 },
    { spotId: "B", state: "free", at: 0 },
    { spotId: "B", state: "occupied", at: 3000 },
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [
    { spotId: "A", longestMs: 1000 },
    { spotId: "B", longestMs: 3000 },
  ]);
});

test("malformed events are ignored", () => {
  const events = [
    { spotId: "", state: "free", at: 0 }, // invalid spotId
    { spotId: "E", state: "unknown", at: 0 }, // invalid state
    { spotId: "E", state: "free", at: NaN }, // invalid at
    { spotId: "E", state: "free", at: 0 },
    { spotId: "E", state: "occupied", at: 500 },
  ];
  const result = longestFreeStreak(events);
  assert.deepStrictEqual(result, [{ spotId: "E", longestMs: 500 }]);
});

test("non‑array input returns empty array", () => {
  assert.deepStrictEqual(longestFreeStreak(null), []);
  assert.deepStrictEqual(longestFreeStreak(undefined), []);
  assert.deepStrictEqual(longestFreeStreak(42), []);
});

test("input array is not mutated", () => {
  const original = [
    { spotId: "F", state: "free", at: 0 },
    { spotId: "F", state: "occupied", at: 1000 },
  ];
  const copy = JSON.parse(JSON.stringify(original));
  longestFreeStreak(original);
  assert.deepStrictEqual(original, copy);
});
