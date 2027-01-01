"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { exitGapAverage } = require("../src/lib/exit-gap-average");

test("computes the average gap between consecutive free exits", () => {
	const events = [
		{ state: "free", at: 100 },
		{ state: "free", at: 160 },
		{ state: "free", at: 280 },
	];
	assert.equal(exitGapAverage(events), 90);
});

test("sorts unsorted exit timestamps ascending before computing gaps", () => {
	const events = [
		{ state: "free", at: 300 },
		{ state: "free", at: 100 },
		{ state: "free", at: 150 },
	];
	assert.equal(exitGapAverage(events), 100);
});

test("rounds the average gap to the nearest integer", () => {
	const roundUp = [
		{ state: "free", at: 0 },
		{ state: "free", at: 2 },
		{ state: "free", at: 5 },
		{ state: "free", at: 11 },
	];
	// gaps: 2, 3, 6 -> sum 11 / 3 = 3.666... -> 4
	assert.equal(exitGapAverage(roundUp), 4);

	const roundDown = [
		{ state: "free", at: 0 },
		{ state: "free", at: 1 },
		{ state: "free", at: 4 },
		{ state: "free", at: 10 },
	];
	// gaps: 1, 3, 6 -> sum 10 / 3 = 3.333... -> 3
	assert.equal(exitGapAverage(roundDown), 3);
});

test("handles simultaneous exits with zero gaps", () => {
	const allSame = [
		{ state: "free", at: 500 },
		{ state: "free", at: 500 },
		{ state: "free", at: 500 },
	];
	assert.equal(exitGapAverage(allSame), 0);

	const mixed = [
		{ state: "free", at: 100 },
		{ state: "free", at: 100 },
		{ state: "free", at: 130 },
	];
	// gaps: 0, 30 -> avg 15
	assert.equal(exitGapAverage(mixed), 15);
});

test("returns null when fewer than two exits exist", () => {
	assert.equal(exitGapAverage([]), null);
	assert.equal(exitGapAverage([{ state: "free", at: 100 }]), null);
});

test("ignores occupied events and non-free states", () => {
	const events = [
		{ state: "occupied", at: 10 },
		{ state: "free", at: 100 },
		{ state: "occupied", at: 120 },
		{ state: "unknown", at: 140 },
		{ state: "free", at: 220 },
		{ state: "occupied", at: 300 },
	];
	assert.equal(exitGapAverage(events), 120);

	const onlyOccupied = [
		{ state: "occupied", at: 10 },
		{ state: "occupied", at: 50 },
	];
	assert.equal(exitGapAverage(onlyOccupied), null);
});

test("returns null for non-array input", () => {
	assert.equal(exitGapAverage(null), null);
	assert.equal(exitGapAverage(undefined), null);
	assert.equal(exitGapAverage("free"), null);
	assert.equal(exitGapAverage(42), null);
	assert.equal(exitGapAverage({ state: "free", at: 10 }), null);
});

test("does not mutate the input array or its event objects", () => {
	const events = [
		{ state: "free", at: 300 },
		{ state: "occupied", at: 200 },
		{ state: "free", at: 100 },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	assert.equal(exitGapAverage(events), 200);
	assert.deepEqual(events, snapshot);
});

test("ignores malformed entries and non-finite timestamps", () => {
	const events = [
		null,
		undefined,
		"bad",
		{ state: "free", at: Number.NaN },
		{ state: "free", at: Number.POSITIVE_INFINITY },
		{ state: "free", at: "150" },
		{ state: "free", at: 50 },
		{ state: "free", at: 110 },
	];
	assert.equal(exitGapAverage(events), 60);
});
