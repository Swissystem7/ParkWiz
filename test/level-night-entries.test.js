import test from "node:test";
import assert from "node:assert/strict";
import { levelNightEntries } from "../src/lib/level-night-entries.js";

// Helper to deep‑clone an array (used to verify input immutability)
function cloneDeep(arr) {
  return JSON.parse(JSON.stringify(arr));
}

test("basic counting per level", () => {
  const sessions = [
    { level: "A", startHour: 23 },
    { level: "A", startHour: 2 },
    { level: "B", startHour: 10 },
  ];
  const expected = [
    { level: "A", night: 2, day: 0 },
    { level: "B", night: 0, day: 1 },
  ];
  assert.deepEqual(levelNightEntries(sessions), expected);
});

test("boundary hours (22, 21, 6, 5)", () => {
  const sessions = [
    { level: "X", startHour: 22 }, // night
    { level: "X", startHour: 21 }, // day
    { level: "X", startHour: 6 },  // day
    { level: "X", startHour: 5 },  // night
  ];
  const expected = [{ level: "X", night: 2, day: 2 }];
  assert.deepEqual(levelNightEntries(sessions), expected);
});

test("invalid hours are ignored", () => {
  const sessions = [
    { level: "C", startHour: -1 },
    { level: "C", startHour: 24 },
    { level: "C", startHour: 100 },
    { level: "C", startHour: 5.5 },
    { level: "C", startHour: 23 },
  ];
  const expected = [{ level: "C", night: 1, day: 0 }];
  assert.deepEqual(levelNightEntries(sessions), expected);
});

test("missing or invalid level is ignored", () => {
  const sessions = [
    { startHour: 23 },
    { level: "", startHour: 23 },
    { level: null, startHour: 23 },
    { level: "D", startHour: 23 },
  ];
  const expected = [{ level: "D", night: 1, day: 0 }];
  assert.deepEqual(levelNightEntries(sessions), expected);
});

test("numeric level is stringified", () => {
  const sessions = [
    { level: 1, startHour: 23 },
    { level: 1, startHour: 10 },
    { level: 2, startHour: 2 },
  ];
  const expected = [
    { level: "1", night: 1, day: 1 },
    { level: "2", night: 1, day: 0 },
  ];
  assert.deepEqual(levelNightEntries(sessions), expected);
});

test("result is sorted by level ascending", () => {
  const sessions = [
    { level: "b", startHour: 23 },
    { level: "a", startHour: 23 },
    { level: "c", startHour: 23 },
  ];
  const result = levelNightEntries(sessions);
  assert.deepEqual(result.map((r) => r.level), ["a", "b", "c"]);
});

test("empty array returns empty array", () => {
  assert.deepEqual(levelNightEntries([]), []);
});

test("non‑array input returns empty array", () => {
  assert.deepEqual(levelNightEntries(null), []);
  assert.deepEqual(levelNightEntries(undefined), []);
  assert.deepEqual(levelNightEntries({}), []);
});

test("input array is not mutated", () => {
  const sessions = [
    { level: "Z", startHour: 23 },
    { level: "Z", startHour: 10 },
  ];
  const before = cloneDeep(sessions);
  levelNightEntries(sessions);
  assert.deepEqual(sessions, before);
});
