"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levelAfternoonEntries } = require("../src/lib/level-afternoon-entries");

test("counts afternoon and other entries per level", () => {
	const sessions = [
		{ level: "A", startHour: 12 },
		{ level: "A", startHour: 15 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 13 },
		{ level: "B", startHour: 18 },
		{ level: "B", startHour: 22 },
		{ level: "B", startHour: 16 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 2, other: 1 },
		{ level: "B", afternoon: 2, other: 2 },
	]);
});

test("boundary hours 12 and 16 are afternoon, 11 and 17 are other", () => {
	const sessions = [
		{ level: "L1", startHour: 12 },
		{ level: "L1", startHour: 16 },
		{ level: "L1", startHour: 11 },
		{ level: "L1", startHour: 17 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "L1", afternoon: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: -1 },
		{ level: "A", startHour: 24 },
		{ level: "A", startHour: 25 },
		{ level: "A", startHour: 14 },
		{ level: "A", startHour: 0 },
		{ level: "A", startHour: 23 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 1, other: 2 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: 12.5 },
		{ level: "A", startHour: "14" },
		{ level: "A", startHour: Number.NaN },
		{ level: "A", startHour: Number.POSITIVE_INFINITY },
		{ level: "A", startHour: null },
		{ level: "A", startHour: 14 },
		{ level: "A", startHour: 8 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ startHour: 14 },
		{ level: "", startHour: 14 },
		{ level: "   ", startHour: 14 },
		{ level: null, startHour: 14 },
		{ level: undefined, startHour: 14 },
		{ level: Number.NaN, startHour: 14 },
		{ level: Number.POSITIVE_INFINITY, startHour: 14 },
		{ level: true, startHour: 14 },
		{ level: {}, startHour: 14 },
		{ level: "A", startHour: 14 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, startHour: 13 },
		{ level: "1", startHour: 9 },
		{ level: 2, startHour: 15 },
		{ level: 0, startHour: 8 },
		{ level: -1, startHour: 16 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "-1", afternoon: 1, other: 0 },
		{ level: "0", afternoon: 0, other: 1 },
		{ level: "1", afternoon: 1, other: 1 },
		{ level: "2", afternoon: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startHour: 14 },
		{ level: "A", startHour: 14 },
		{ level: "M", startHour: 10 },
		{ level: "A", startHour: 10 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
		{ level: "M", afternoon: 0, other: 1 },
		{ level: "Z", afternoon: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonEntries([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonEntries(null), []);
	assert.deepStrictEqual(levelAfternoonEntries(undefined), []);
	assert.deepStrictEqual(levelAfternoonEntries("A"), []);
	assert.deepStrictEqual(levelAfternoonEntries(42), []);
	assert.deepStrictEqual(levelAfternoonEntries({}), []);
	assert.deepStrictEqual(levelAfternoonEntries(true), []);
});

test("invalid non-object sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", startHour: 14 },
		{ level: "A" },
		{ startHour: 14 },
	];

	assert.deepStrictEqual(levelAfternoonEntries(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", startHour: 14 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelAfternoonEntries(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", afternoon: 0, other: 1 },
		{ level: "B", afternoon: 1, other: 1 },
	]);
});
