"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelAfternoonSessionStarts,
} = require("../src/lib/level-afternoon-session-starts");

test("counts afternoon and other session starts per level", () => {
	const sessions = [
		{ level: "A", startHour: 14 },
		{ level: "A", startHour: 15 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 16 },
		{ level: "B", startHour: 12 },
		{ level: "B", startHour: 19 },
		{ level: "B", startHour: 15 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "A", afternoon: 2, other: 1 },
		{ level: "B", afternoon: 2, other: 2 },
	]);
});

test("boundary hours 14 and 16 are afternoon, 13 and 17 are other", () => {
	const sessions = [
		{ level: "L1", startHour: 13 },
		{ level: "L1", startHour: 14 },
		{ level: "L1", startHour: 16 },
		{ level: "L1", startHour: 17 },
		{ level: "L1", startHour: 0 },
		{ level: "L1", startHour: 23 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "L1", afternoon: 2, other: 4 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: -1 },
		{ level: "A", startHour: 24 },
		{ level: "A", startHour: 30 },
		{ level: "A", startHour: 15 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: 14.5 },
		{ level: "A", startHour: "15" },
		{ level: "A", startHour: Number.NaN },
		{ level: "A", startHour: Number.POSITIVE_INFINITY },
		{ level: "A", startHour: null },
		{ level: "A", startHour: undefined },
		{ level: "A", startHour: 15 },
		{ level: "A", startHour: 8 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
	]);
});

test("numeric levels are normalised and merged with trimmed string levels", () => {
	const sessions = [
		{ level: 1, startHour: 14 },
		{ level: " 1 ", startHour: 9 },
		{ level: 2, startHour: 16 },
		{ level: 0, startHour: 10 },
		{ level: -1, startHour: 15 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "-1", afternoon: 1, other: 0 },
		{ level: "0", afternoon: 0, other: 1 },
		{ level: "1", afternoon: 1, other: 1 },
		{ level: "2", afternoon: 1, other: 0 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		42,
		true,
		{ level: "A", startHour: 15 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "A", afternoon: 1, other: 0 },
	]);
});

test("level empty after trim or invalid level types are ignored", () => {
	const sessions = [
		{ startHour: 15 },
		{ level: "", startHour: 15 },
		{ level: "   \t\n ", startHour: 15 },
		{ level: null, startHour: 15 },
		{ level: undefined, startHour: 15 },
		{ level: Number.NaN, startHour: 15 },
		{ level: Number.POSITIVE_INFINITY, startHour: 15 },
		{ level: Number.NEGATIVE_INFINITY, startHour: 15 },
		{ level: true, startHour: 15 },
		{ level: {}, startHour: 15 },
		{ level: "B", startHour: 15 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "B", afternoon: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startHour: 15 },
		{ level: "A", startHour: 14 },
		{ level: "M", startHour: 10 },
		{ level: "A", startHour: 11 },
	];

	assert.deepStrictEqual(levelAfternoonSessionStarts(sessions), [
		{ level: "A", afternoon: 1, other: 1 },
		{ level: "M", afternoon: 0, other: 1 },
		{ level: "Z", afternoon: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonSessionStarts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelAfternoonSessionStarts(null), []);
	assert.deepStrictEqual(levelAfternoonSessionStarts(undefined), []);
	assert.deepStrictEqual(levelAfternoonSessionStarts("A"), []);
	assert.deepStrictEqual(levelAfternoonSessionStarts(42), []);
	assert.deepStrictEqual(levelAfternoonSessionStarts({}), []);
	assert.deepStrictEqual(levelAfternoonSessionStarts(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", startHour: 15 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 10 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	const result = levelAfternoonSessionStarts(sessions);

	assert.deepStrictEqual(sessions, snapshot);
	assert.deepStrictEqual(result, [
		{ level: "A", afternoon: 0, other: 1 },
		{ level: "B", afternoon: 1, other: 1 },
	]);
});
