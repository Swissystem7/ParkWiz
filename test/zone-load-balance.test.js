"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneLoadBalance } = require("../src/lib/zone-load-balance");

test("single zone", () => {
  const spots = [
    { id: "1", zone: "A", occupied: true },
    { id: "2", zone: "A", occupied: false },
  ];
  const result = zoneLoadBalance(spots);
  assert.deepEqual(result, {
    zones: [{ zone: "A", total: 2, occupied: 1, ratio: 0.5 }],
    spread: 0,
    balanced: true,
  });
});

test("several zones sorted", () => {
  const spots = [
    { id: "1", zone: "B", occupied: true },
    { id: "2", zone: "A", occupied: false },
    { id: "3", zone: "B", occupied: true },
    { id: "4", zone: "A", occupied: false },
  ];
  const result = zoneLoadBalance(spots);
  assert.deepEqual(result.zones, [
    { zone: "A", total: 2, occupied: 0, ratio: 0.0 },
    { zone: "B", total: 2, occupied: 2, ratio: 1.0 },
  ]);
  assert.equal(result.spread, 1.0);
  assert.equal(result.balanced, false);
});

test("spread rounding", () => {
  const spots = [
    { id: "1", zone: "A", occupied: true },
    { id: "2", zone: "A", occupied: false },
    { id: "3", zone: "A", occupied: false },
    { id: "4", zone: "B", occupied: true },
    { id: "5", zone: "B", occupied: true },
    { id: "6", zone: "B", occupied: false },
  ];
  // A: 1/3 = 0.3333... -> 0.333
  // B: 2/3 = 0.6666... -> 0.667
  // spread: 0.667 - 0.333 = 0.334
  const result = zoneLoadBalance(spots);
  assert.equal(result.zones[0].ratio, 0.333);
  assert.equal(result.zones[1].ratio, 0.667);
  assert.equal(result.spread, 0.334);
});

test("balanced threshold exactly 0.2", () => {
  const spots = [
    { id: "1", zone: "A", occupied: false },
    { id: "2", zone: "B", occupied: true },
  ];
  // A: 0/1 = 0.0
  // B: 1/1 = 1.0 -> spread 1.0, not balanced
  let res = zoneLoadBalance(spots);
  assert.equal(res.balanced, false);

  // Let's make spread exactly 0.2
  const spotsExact = [
    { id: "1", zone: "A", occupied: false }, // 0.0
    { id: "2", zone: "B", occupied: true },  
    { id: "3", zone: "B", occupied: true },
    { id: "4", zone: "B", occupied: false },
    { id: "5", zone: "B", occupied: false }, // B: 2/4 = 0.5? No, need spread 0.2.
  ];
  // Let's test spread <= 0.2 specifically
  const spotsClose = [
    { id: "1", zone: "A", occupied: true },
    { id: "2", zone: "A", occupied: false },
    { id: "3", zone: "A", occupied: false },
    { id: "4", zone: "A", occupied: false },
    { id: "5", zone: "A", occupied: false }, // 1/5 = 0.200
    { id: "6", zone: "B", occupied: true },
    { id: "7", zone: "B", occupied: false },
    { id: "8", zone: "B", occupied: false },
    { id: "9", zone: "B", occupied: false },
    { id: "10", zone: "B", occupied: false }, // 1/10 = 0.100 -> spread 0.100 <= 0.2
    // Let's create spread exactly 0.2 using 2/10 (0.2) and 4/10 (0.4)
    { id: "11", zone: "C", occupied: true },
    { id: "12", zone: "C", occupied: true },
    { id: "13", zone: "C", occupied: false },
    { id: "14", zone: "C", occupied: false },
    { id: "15", zone: "C", occupied: false },
    { id: "16", zone: "C", occupied: false },
    { id: "17", zone: "C", occupied: false },
    { id: "18", zone: "C", occupied: false },
    { id: "19", zone: "C", occupied: false },
    { id: "20", zone: "C", occupied: false }, // 2/10 = 0.2
    { id: "21", zone: "D", occupied: true },
    { id: "22", zone: "D", occupied: true },
    { id: "23", zone: "D", occupied: true },
    { id: "24", zone: "D", occupied: true },
    { id: "25", zone: "D", occupied: false },
    { id: "26", zone: "D", occupied: false },
    { id: "27", zone: "D", occupied: false },
    { id: "28", zone: "D", occupied: false },
    { id: "29", zone: "D", occupied: false },
    { id: "30", zone: "D", occupied: false }, // 4/10 = 0.4 -> spread 0.2
  ];
  const res2 = zoneLoadBalance(spotsClose);
  assert.equal(res2.spread, 0.2);
  assert.equal(res2.balanced, true);
});

test("invalid spots ignored", () => {
  const spots = [
    { id: "1", zone: "A", occupied: "yes" },
    { id: "2", zone: "", occupied: true },
    { id: "3", zone: "A", occupied: true },
    null,
    "string",
  ];
  const result = zoneLoadBalance(spots);
  assert.deepEqual(result, {
    zones: [{ zone: "A", total: 1, occupied: 1, ratio: 1.0 }],
    spread: 0,
    balanced: true,
  });
});

test("empty and non-array input", () => {
  assert.deepEqual(zoneLoadBalance([]), { zones: [], spread: 0, balanced: true });
  assert.deepEqual(zoneLoadBalance(null), { zones: [], spread: 0, balanced: true });
  assert.deepEqual(zoneLoadBalance("not-an-array"), { zones: [], spread: 0, balanced: true });
});

test("inputs not mutated", () => {
  const spots = [
    { id: "1", zone: "A", occupied: true },
    { id: "2", zone: "A", occupied: false },
  ];
  const spotsCopy = JSON.parse(JSON.stringify(spots));
  const result = zoneLoadBalance(spots);
  assert.deepEqual(spots, spotsCopy);
  assert.notEqual(result.zones, spots);
});

test("unbalanced spread", () => {
  const spots = [
    { id: "1", zone: "A", occupied: true },
    { id: "2", zone: "A", occupied: true },
    { id: "3", zone: "B", occupied: false },
    { id: "4", zone: "B", occupied: false },
  ];
  const result = zoneLoadBalance(spots);
  assert.equal(result.spread, 1.0);
  assert.equal(result.balanced, false);
});


