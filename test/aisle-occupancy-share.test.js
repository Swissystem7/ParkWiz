"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	aisleOccupancyShare,
} = require("../src/lib/aisle-occupancy-share");

test("counts totals and occupied per aisle", () => {
	const stalls = [
		{ aisle: "A", occupied: true },
		{ aisle: "A", occupied: false },
		{ aisle: "A", occupied: true },
		{ aisle: "B", occupied: false },
		{ aisle: "B", occupied: false },
	];

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "A", total: 3, occupied: 2, share: 0.667 },
		{ aisle: "B", total: 2, occupied: 0, share: 0 },
	]);
});

test("rounds share to 3 decimals", () => {
	const stalls = [
		{ aisle: "A", occupied: true },
		{ aisle: "A", occupied: false },
		{ aisle: "A", occupied: false },
		{ aisle: "B", occupied: true },
		{ aisle: "B", occupied: true },
		{ aisle: "B", occupied: false },
	];

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "B", total: 3, occupied: 2, share: 0.667 },
		{ aisle: "A", total: 3, occupied: 1, share: 0.333 },
	]);
});

test("fully free aisle has share 0", () => {
	assert.deepEqual(
		aisleOccupancyShare([
			{ aisle: "A", occupied: false },
			{ aisle: "A", occupied: false },
		]),
		[{ aisle: "A", total: 2, occupied: 0, share: 0 }],
	);
});

test("fully occupied aisle has share 1", () => {
	assert.deepEqual(
		aisleOccupancyShare([
			{ aisle: "A", occupied: true },
			{ aisle: "A", occupied: true },
		]),
		[{ aisle: "A", total: 2, occupied: 2, share: 1 }],
	);
});

test("ignores stalls with non-boolean occupied", () => {
	const stalls = [
		{ aisle: "A", occupied: 1 },
		{ aisle: "A", occupied: 0 },
		{ aisle: "A", occupied: "true" },
		{ aisle: "A", occupied: null },
		{ aisle: "A" },
		{ aisle: "A", occupied: true },
		{ aisle: "B", occupied: "yes" },
	];

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "A", total: 1, occupied: 1, share: 1 },
	]);
});

test("ignores stalls with missing or blank aisle", () => {
	const stalls = [
		{ occupied: true },
		{ aisle: "", occupied: true },
		{ aisle: "   ", occupied: false },
		{ aisle: null, occupied: true },
		{ aisle: 42, occupied: true },
		{ aisle: "A", occupied: true },
		{ aisle: "A", occupied: false },
	];

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "A", total: 2, occupied: 1, share: 0.5 },
	]);
});

test("ignores null entries", () => {
	assert.deepEqual(
		aisleOccupancyShare([
			null,
			undefined,
			{ aisle: "A", occupied: false },
		]),
		[{ aisle: "A", total: 1, occupied: 0, share: 0 }],
	);
});

test("sorts by share descending then aisle ascending on ties", () => {
	const stalls = [
		{ aisle: "C", occupied: true },
		{ aisle: "C", occupied: false },
		{ aisle: "B", occupied: true },
		{ aisle: "A", occupied: true },
		{ aisle: "A", occupied: false },
		{ aisle: "D", occupied: false },
	];

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "B", total: 1, occupied: 1, share: 1 },
		{ aisle: "A", total: 2, occupied: 1, share: 0.5 },
		{ aisle: "C", total: 2, occupied: 1, share: 0.5 },
		{ aisle: "D", total: 1, occupied: 0, share: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepEqual(aisleOccupancyShare([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(aisleOccupancyShare(null), []);
	assert.deepEqual(aisleOccupancyShare(undefined), []);
	assert.deepEqual(aisleOccupancyShare("A"), []);
	assert.deepEqual(aisleOccupancyShare(123), []);
	assert.deepEqual(aisleOccupancyShare({ aisle: "A", occupied: true }), []);
});

test("does not mutate inputs", () => {
	const stalls = [
		{ aisle: "B", occupied: false },
		{ aisle: "A", occupied: true },
		{ aisle: "A", occupied: false },
	];
	const snapshot = stalls.map((stall) => ({ ...stall }));

	assert.deepEqual(aisleOccupancyShare(stalls), [
		{ aisle: "A", total: 2, occupied: 1, share: 0.5 },
		{ aisle: "B", total: 1, occupied: 0, share: 0 },
	]);
	assert.deepEqual(stalls, snapshot);
});
