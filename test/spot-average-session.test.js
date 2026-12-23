const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotAverageSession } = require("../src/lib/spot-average-session");

test("returns empty array for non‑array input", () => {
  assert.deepEqual(spotAverageSession(null), []);
  assert.deepEqual(spotAverageSession(undefined), []);
  assert.deepEqual(spotAverageSession({}), []);
});

test("ignores invalid sessions", () => {
  const input = [
    { spotId: "A", startMs: 1000, endMs: 2000 }, // valid
    { spotId: "", startMs: 0, endMs: 10 }, // invalid spotId
    { spotId: "B", startMs: 500, endMs: 400 }, // end before start
    { spotId: "C", startMs: "0", endMs: 100 }, // non‑numeric startMs
  ];
  const out = spotAverageSession(input);
  assert.deepEqual(out, [{ spotId: "A", sessions: 1, averageMs: 1000 }]);
});

test("computes average per spot with rounding", () => {
  const input = [
    { spotId: "X", startMs: 0, endMs: 100 }, // 100
    { spotId: "X", startMs: 200, endMs: 500 }, // 300
    { spotId: "Y", startMs: 0, endMs: 250 }, // 250
    { spotId: "Y", startMs: 0, endMs: 251 }, // 251
  ];
  // X average = (100+300)/2 = 200
  // Y average = (250+251)/2 = 250.5 -> rounds to 251
  const out = spotAverageSession(input);
  assert.deepEqual(out, [
    { spotId: "Y", sessions: 2, averageMs: 251 },
    { spotId: "X", sessions: 2, averageMs: 200 },
  ]);
});

test("single session returns correct count and average", () => {
  const input = [{ spotId: "S1", startMs: 10, endMs: 110 }];
  const out = spotAverageSession(input);
  assert.deepEqual(out, [{ spotId: "S1", sessions: 1, averageMs: 100 }]);
});

test("zero‑length session is handled correctly", () => {
  const input = [{ spotId: "Z", startMs: 5000, endMs: 5000 }];
  const out = spotAverageSession(input);
  assert.deepEqual(out, [{ spotId: "Z", sessions: 1, averageMs: 0 }]);
});

test("ordering: same average sorted by spotId ascending", () => {
  const input = [
    { spotId: "B", startMs: 0, endMs: 100 },
    { spotId: "A", startMs: 0, endMs: 100 },
  ];
  const out = spotAverageSession(input);
  assert.deepEqual(out, [
    { spotId: "A", sessions: 1, averageMs: 100 },
    { spotId: "B", sessions: 1, averageMs: 100 },
  ]);
});

test("does not mutate the original array", () => {
  const original = [
    { spotId: "M", startMs: 0, endMs: 10 },
    { spotId: "M", startMs: 20, endMs: 30 },
  ];
  const copy = JSON.parse(JSON.stringify(original));
  spotAverageSession(original);
  assert.deepEqual(original, copy);
});
