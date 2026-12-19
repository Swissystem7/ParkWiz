"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelCapacityShare } = require("../src/lib/level-capacity-share");

test("computes share per level across multiple levels", () => {
	const spots = [
		{ id: "A1", level: "B1" },
		{ id: "A2", level: "B1" },
		{ id: "B1", level: "G" },
		{ id: "C1", level: "L2" },
	];
	assert.deepEqual(levelCapacityShare(spots), [
		{ level: "B1", spots: 2, share: 0.5 },
		{ level: "G", spots: 1, share: 0.25 },
		{ level: "L2", spots: 1, share: 0.25 },
	]);
});

test("normalises finite numeric levels with String and merges with matching string levels", () => {
	const spots = [
		{ id: "S1", level: 0 },
		{ id: "S2", level: "0" },
		{ id: "S3", level: -1 },
		{ id: "S4", level: 2 },
	];
	assert.deepEqual(levelCapacityShare(spots), [
		{ level: "-1", spots: 1, share: 0.25 },
		{ level: "0", spots: 2, share: 0.5 },
		{ level: "2", spots: 1, share: 0.25 },
	]);
});

test("rounds share to 3 decimal places", () => {
	const spots = [
		{ id: "S1", level: "A" },
		{ id: "S2", level: "B" },
		{ id: "S3", level: "C" },
	];
	assert.deepEqual(levelCapacityShare(spots), [
		{ level: "A", spots: 1, share: 0.333 },
		{ level: "B", spots: 1, share: 0.333 },
		{ level: "C", spots: 1, share: 0.333 },
	]);

	const sevenSpots = [
		{ id: "1", level: "L1" },
		{ id: "2", level: "L1" },
		{ id: "3", level: "L1" },
		{ id: "4", level: "L1" },
		{ id: "5", level: "L2" },
		{ id: "6", level: "L2" },
		{ id: "7", level: "L2" },
	];
	assert.deepEqual(levelCapacityShare(sevenSpots), [
		{ level: "L1", spots: 4, share: 0.571 },
		{ level: "L2", spots: 3, share: 0.429 },
	]);
});

test("returns share 1 for a single level", () => {
	const spots = [
		{ id: "P1", level: "P1" },
		{ id: "P2", level: "P1" },
		{ id: "P3", level: "P1" },
	];
	assert.deepEqual(levelCapacityShare(spots), [
		{ level: "P1", spots: 3, share: 1 },
	]);
});

test("ignores spots with missing or invalid levels", () => {
	const spots = [
		null,
		undefined,
		"L1",
		{ id: "1" },
		{ id: "2", level: null },
		{ id: "3", level: "" },
		{ id: "4", level: "   " },
		{ id: "5", level: Number.NaN },
		{ id: "6", level: Number.POSITIVE_INFINITY },
		{ id: "7", level: Number.NEGATIVE_INFINITY },
		{ id: "8", level: true },
		{ id: "9", level: {} },
		{ id: "10", level: "L1" },
		{ id: "11", level: "L2" },
	];
	assert.deepEqual(levelCapacityShare(spots), [
		{ level: "L1", spots: 1, share: 0.5 },
		{ level: "L2", spots: 1, share: 0.5 },
	]);
});

test("sorts output levels in ascending order", () => {
	const spots = [
		{ id: "1", level: "L3" },
		{ id: "2", level: "B2" },
		{ id: "3", level: "L1" },
		{ id: "4", level: "B1" },
	];
	const result = levelCapacityShare(spots);
	assert.deepEqual(
		result.map((entry) => entry.level),
		["B1", "B2", "L1", "L3"],
	);
});

test("returns empty array for non-array input or no valid spots", () => {
	assert.deepEqual(levelCapacityShare(null), []);
	assert.deepEqual(levelCapacityShare(undefined), []);
	assert.deepEqual(levelCapacityShare("L1"), []);
	assert.deepEqual(levelCapacityShare(42), []);
	assert.deepEqual(levelCapacityShare({ level: "L1" }), []);
	assert.deepEqual(levelCapacityShare([]), []);
	assert.deepEqual(
		levelCapacityShare([{ id: "1" }, { id: "2", level: "" }]),
		[],
	);
});

test("does not mutate input array or spot objects", () => {
	const spots = [
		{ id: "A1", level: "L2" },
		{ id: "A2", level: 1 },
		{ id: "A3", level: "L1" },
	];
	const snapshot = JSON.parse(JSON.stringify(spots));
	levelCapacityShare(spots);
	assert.deepEqual(spots, snapshot);
});
