"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levelMorningExits } = require("../src/lib/level-morning-exits");

test("counts morning and other exits per level", () => {
	const sessions = [
		{ level: "A", endHour: 7 },
		{ level: "A", endHour: 10 },
		{ level: "A", endHour: 18 },
		{ level: "B", endHour: 6 },
		{ level: "B", endHour: 13 },
		{ level: "B", endHour: 14 },
		{ level: "B", endHour: 11 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 2, other: 1 },
		{ level: "B", morning: 2, other: 2 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are other", () => {
	const sessions = [
		{ level: "L1", endHour: 6 },
		{ level: "L1", endHour: 11 },
		{ level: "L1", endHour: 5 },
		{ level: "L1", endHour: 12 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "L1", morning: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: -1 },
		{ level: "A", endHour: 24 },
		{ level: "A", endHour: 25 },
		{ level: "A", endHour: 8 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: 7.5 },
		{ level: "A", endHour: "8" },
		{ level: "A", endHour: Number.NaN },
		{ level: "A", endHour: null },
		{ level: "A", endHour: 8 },
		{ level: "A", endHour: 20 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ endHour: 8 },
		{ level: "", endHour: 8 },
		{ level: "   ", endHour: 8 },
		{ level: null, endHour: 8 },
		{ level: undefined, endHour: 8 },
		{ level: Number.NaN, endHour: 8 },
		{ level: Number.POSITIVE_INFINITY, endHour: 8 },
		{ level: true, endHour: 8 },
		{ level: {}, endHour: 8 },
		{ level: "A", endHour: 8 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, endHour: 8 },
		{ level: "1", endHour: 20 },
		{ level: 2, endHour: 9 },
		{ level: 0, endHour: 15 },
		{ level: -1, endHour: 7 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "-1", morning: 1, other: 0 },
		{ level: "0", morning: 0, other: 1 },
		{ level: "1", morning: 1, other: 1 },
		{ level: "2", morning: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endHour: 8 },
		{ level: "A", endHour: 8 },
		{ level: "M", endHour: 20 },
		{ level: "A", endHour: 20 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 1, other: 1 },
		{ level: "M", morning: 0, other: 1 },
		{ level: "Z", morning: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelMorningExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelMorningExits(null), []);
	assert.deepStrictEqual(levelMorningExits(undefined), []);
	assert.deepStrictEqual(levelMorningExits("A"), []);
	assert.deepStrictEqual(levelMorningExits(42), []);
	assert.deepStrictEqual(levelMorningExits({}), []);
	assert.deepStrictEqual(levelMorningExits(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", endHour: 8 },
		{ level: "A" },
		{ endHour: 8 },
	];

	assert.deepStrictEqual(levelMorningExits(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endHour: 8 },
		{ level: "A", endHour: 20 },
		{ level: "B", endHour: 21 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelMorningExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", morning: 0, other: 1 },
		{ level: "B", morning: 1, other: 1 },
	]);
});
