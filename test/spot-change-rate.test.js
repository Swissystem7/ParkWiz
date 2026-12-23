import test from "node:test";
import assert from "node:assert/strict";
import { spotChangeRate } from "../src/lib/spot-change-rate.js";

test("basic transitions are counted", () => {
  const events = [
    { spotId: "A1", state: "free", at: 1 },
    { spotId: "A1", state: "occupied", at: 2 },
    { spotId: "A1", state: "free", at: 3 },
  ];
  const res = spotChangeRate(events);
  assert.deepEqual(res, [{ spotId: "A1", changes: 2 }]);
});

test("repeated same state does not count as change", () => {
  const events = [
    { spotId: "B2", state: "free", at: 10 },
    { spotId: "B2", state: "free", at: 20 },
    { spotId: "B2", state: "occupied", at: 30 },
    { spotId: "B2", state: "occupied", at: 40 },
  ];
  const res = spotChangeRate(events);
  assert.deepEqual(res, [{ spotId: "B2", changes: 1 }]);
});

test("unsorted input is sorted internally", () => {
  const events = [
    { spotId: "C3", state: "occupied", at: 5 },
    { spotId: "C3", state: "free", at: 1 },
    { spotId: "C3", state: "occupied", at: 3 },
  ];
  const res = spotChangeRate(events);
  // order after sorting by at: free (1) -> occupied (3) -> occupied (5)
  // changes: free→occupied (1), occupied→occupied (0) => total 1
  assert.deepEqual(res, [{ spotId: "C3", changes: 1 }]);
});

test("single event yields zero changes", () => {
  const events = [{ spotId: "D4", state: "free", at: 100 }];
  const res = spotChangeRate(events);
  assert.deepEqual(res, [{ spotId: "D4", changes: 0 }]);
});

test("malformed events are ignored", () => {
  const events = [
    { spotId: "", state: "free", at: 1 }, // invalid spotId
    { spotId: "E5", state: "unknown", at: 2 }, // invalid state
    { spotId: "E5", state: "occupied", at: NaN }, // invalid at
    { spotId: "E5", state: "free", at: 3 }, // valid
    { spotId: "E5", state: "occupied", at: 4 }, // valid
  ];
  const res = spotChangeRate(events);
  assert.deepEqual(res, [{ spotId: "E5", changes: 1 }]);
});

test("ordering by changes descending then spotId ascending", () => {
  const events = [
    { spotId: "Z1", state: "free", at: 1 },
    { spotId: "Z1", state: "occupied", at: 2 },
    { spotId: "A1", state: "free", at: 1 },
    { spotId: "A1", state: "occupied", at: 2 },
    { spotId: "A1", state: "free", at: 3 },
  ];
  const res = spotChangeRate(events);
  // Z1: 1 change, A1: 2 changes -> A1 first, then Z1
  assert.deepEqual(res, [
    { spotId: "A1", changes: 2 },
    { spotId: "Z1", changes: 1 },
  ]);
});

test("non‑array input returns empty array", () => {
  assert.deepEqual(spotChangeRate(null), []);
  assert.deepEqual(spotChangeRate(undefined), []);
  assert.deepEqual(spotChangeRate({}), []);
});

test("input array is not mutated", () => {
  const events = [
    { spotId: "F6", state: "free", at: 5 },
    { spotId: "F6", state: "occupied", at: 10 },
  ];
  const copy = JSON.parse(JSON.stringify(events));
  spotChangeRate(events);
  assert.deepEqual(events, copy);
});
