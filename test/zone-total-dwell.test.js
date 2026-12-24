const assert = require("node:assert/strict");
const { test } = require("node:test");
const { zoneTotalDwell } = require("../src/lib/zone-total-dwell");

// Helper to deep‑compare arrays ignoring order of objects with same values
function deepEqualArrays(actual, expected) {
  assert.deepStrictEqual(actual, expected);
}

test("returns empty array for non‑array input", (t) => {
  deepEqualArrays(zoneTotalDwell(null), []);
  deepEqualArrays(zoneTotalDwell(undefined), []);
  deepEqualArrays(zoneTotalDwell({}), []);
});

test("single valid session", (t) => {
  const sessions = [{ zone: "A", startMs: 1000, endMs: 5000 }];
  deepEqualArrays(zoneTotalDwell(sessions), [{ zone: "A", totalMs: 4000 }]);
});

test("multiple sessions across zones", (t) => {
  const sessions = [
    { zone: "A", startMs: 0, endMs: 10 },
    { zone: "B", startMs: 5, endMs: 15 },
    { zone: "A", startMs: 20, endMs: 30 },
  ];
  deepEqualArrays(zoneTotalDwell(sessions), [
    { zone: "A", totalMs: 20 },
    { zone: "B", totalMs: 10 },
  ]);
});

test("zero‑length session contributes zero", (t) => {
  const sessions = [{ zone: "C", startMs: 100, endMs: 100 }];
  deepEqualArrays(zoneTotalDwell(sessions), [{ zone: "C", totalMs: 0 }]);
});

test("session with end before start is ignored", (t) => {
  const sessions = [{ zone: "D", startMs: 200, endMs: 100 }];
  deepEqualArrays(zoneTotalDwell(sessions), []);
});

test("session missing zone is ignored", (t) => {
  const sessions = [{ startMs: 0, endMs: 10 }];
  deepEqualArrays(zoneTotalDwell(sessions), []);
});

test("ordering: descending totalMs then ascending zone on ties", (t) => {
  const sessions = [
    { zone: "B", startMs: 0, endMs: 5 },
    { zone: "A", startMs: 0, endMs: 5 },
    { zone: "C", startMs: 0, endMs: 10 },
  ];
  deepEqualArrays(zoneTotalDwell(sessions), [
    { zone: "C", totalMs: 10 },
    { zone: "A", totalMs: 5 },
    { zone: "B", totalMs: 5 },
  ]);
});

test("input array is not mutated", (t) => {
  const sessions = [
    { zone: "X", startMs: 0, endMs: 1 },
    { zone: "Y", startMs: 2, endMs: 4 },
  ];
  const copy = JSON.parse(JSON.stringify(sessions));
  zoneTotalDwell(sessions);
  assert.deepStrictEqual(sessions, copy);
});
