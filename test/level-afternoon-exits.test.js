"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levelAfternoonExits } = require("../src/lib/level-afternoon-exits");

test("counts afternoon and other exits per level", () => {
	const sessions = [
		{ level: "A", endHour: 13 },
		{ level: "A", endHour: 15 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 12 },
		{ level: "B", endHour: 8 },
		{ level: "B", endHour: 19 },
		{ level: "B", endHour: 16 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 2, other: 1 },
		{ level: "B", afternoon: 2, other: 2 },
	]);
});

test("boundary hours 12 and 16 are afternoon, 11 and 17 are other", () => {
	const sessions = [
		{ level: "L1", endHour: 12 },
		{ level: "L1", endHour: 16 },
		{ level: "L1", endHour: 11 },
		{ level: "L1", endHour: 17 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "L1", afternoon: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: -1 },
		{ level: "A", endHour: 24 },
		{ level: "A", endHour: 25 },
		{ level: "A", endHour: 14 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: 12.5 },
		{ level: "A", endHour: "14" },
		{ level: "A", endHour: Number.NaN },
		{ level: "A", endHour: null },
		{ level: "A", endHour: 14 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ endHour: 14 },
		{ level: "", endHour: 14 },
		{ level: "   ", endHour: 14 },
		{ level: null, endHour: 14 },
		{ level: undefined, endHour: 14 },
		{ level: Number.NaN, endHour: 14 },
		{ level: Number.POSITIVE_INFINITY, endHour: 14 },
		{ level: true, endHour: 14 },
		{ level: {}, endHour: 14 },
		{ level: "A", endHour: 14 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, endHour: 13 },
		{ level: "1", endHour: 9 },
		{ level: 2, endHour: 15 },
		{ level: 0, endHour: 8 },
		{ level: -1, endHour: 16 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "-1", afternoon: 1, other: 0 },
		{ level: "0", afternoon: 0, other: 1 },
		{ level: "1", afternoon: 1, other: 1 },
		{ level: "2", afternoon: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endHour: 14 },
		{ level: "A", endHour: 14 },
		{ level: "M", endHour: 10 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
		{ level: "M", afternoon: 0, other: 1 },
		{ level: "Z", afternoon: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonExits(null), []);
	assert.deepStrictEqual(levelAfternoonExits(undefined), []);
	assert.deepStrictEqual(levelAfternoonExits("A"), []);
	assert.deepStrictEqual(levelAfternoonExits(42), []);
	assert.deepStrictEqual(levelAfternoonExits({}), []);
	assert.deepStrictEqual(levelAfternoonExits(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", endHour: 14 },
		{ level: "A" },
		{ endHour: 14 },
	];

	assert.deepStrictEqual(levelAfternoonExits(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endHour: 14 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelAfternoonExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", afternoon: 0, other: 1 },
		{ level: "B", afternoon: 1, other: 1 },
	]);
});
