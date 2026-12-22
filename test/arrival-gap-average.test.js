"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { arrivalGapAverage } = require("../src/lib/arrival-gap-average");

test("calculates average of gaps between consecutive arrivals", () => {
	const events = [
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: 20 },
		{ state: "occupied", at: 35 },
	];
	// Gaps: 20-10=10, 35-20=15. Sum=25, count=2. Avg = 12.5 -> rounds to 13.
	assert.strictEqual(arrivalGapAverage(events), 13);
});

test("handles unsorted input by sorting arrivals ascending", () => {
	const events = [
		{ state: "occupied", at: 35 },
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: 20 },
	];
	assert.strictEqual(arrivalGapAverage(events), 13);
});

test("rounds average gap to the nearest integer", () => {
	const events = [
		{ state: "occupied", at: 0 },
		{ state: "occupied", at: 3 },
		{ state: "occupied", at: 7 },
	];
	// Gaps: 3, 4. Sum = 7. Count = 2. Avg = 3.5 -> rounds to 4.
	assert.strictEqual(arrivalGapAverage(events), 4);
});

test("handles simultaneous arrivals (zero gap)", () => {
	const events = [
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: 20 },
	];
	// Gaps: 0, 10. Sum = 10. Count = 2. Avg = 5.
	assert.strictEqual(arrivalGapAverage(events), 5);
});

test("returns null when fewer than two arrival events exist", () => {
	assert.strictEqual(arrivalGapAverage([{ state: "occupied", at: 10 }]), null);
	assert.strictEqual(arrivalGapAverage([]), null);
});

test("ignores non-occupied events (e.g. free) and handles case/whitespace", () => {
	const events = [
		{ state: "  OCCUPIED  ", at: 10 },
		{ state: "free", at: 15 },
		{ state: "occupied", at: 25 },
		{ state: "unknown", at: 30 },
	];
	// Occupied at: 10, 25. Gap: 15. Count: 1. Avg = 15.
	assert.strictEqual(arrivalGapAverage(events), 15);
});

test("returns null for non-array input", () => {
	assert.strictEqual(arrivalGapAverage(null), null);
	assert.strictEqual(arrivalGapAverage(undefined), null);
	assert.strictEqual(arrivalGapAverage({}), null);
	assert.strictEqual(arrivalGapAverage("events"), null);
	assert.strictEqual(arrivalGapAverage(123), null);
});

test("does not mutate input array or objects", () => {
	const events = [
		{ state: "occupied", at: 30 },
		{ state: "occupied", at: 10 },
		{ state: "free", at: 20 },
	];
	const eventsCopy = JSON.parse(JSON.stringify(events));

	arrivalGapAverage(events);

	assert.deepStrictEqual(events, eventsCopy);
});

test("ignores events with non-numeric or missing at timestamps", () => {
	const events = [
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: "20" },
		{ state: "occupied", at: NaN },
		{ state: "occupied" },
		{ state: "occupied", at: 30 },
	];
	// Valid finite numeric at values: 10, 30. Gap: 20. Count: 1. Avg: 20.
	assert.strictEqual(arrivalGapAverage(events), 20);
});

test("non-object and array events are ignored", () => {
	assert.equal(
		arrivalGapAverage([null, "x", ["occupied", 1]]),
		arrivalGapAverage([]),
	);
});
