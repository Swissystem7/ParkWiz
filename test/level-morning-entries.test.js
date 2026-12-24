"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levelMorningEntries } = require("../src/lib/level-morning-entries");

test("counts morning and other entries per level", () => {
	const sessions = [
		{ level: "A", startHour: 7 },
		{ level: "A", startHour: 10 },
		{ level: "A", startHour: 15 },
		{ level: "B", startHour: 6 },
		{ level: "B", startHour: 13 },
		{ level: "B", startHour: 18 },
		{ level: "B", startHour: 11 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 2, other: 1 },
		{ level: "B", morning: 2, other: 2 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are other", () => {
	const sessions = [
		{ level: "L1", startHour: 6 },
		{ level: "L1", startHour: 11 },
		{ level: "L1", startHour: 5 },
		{ level: "L1", startHour: 12 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "L1", morning: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: -1 },
		{ level: "A", startHour: 24 },
		{ level: "A", startHour: 25 },
		{ level: "A", startHour: 8 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", startHour: 6.5 },
		{ level: "A", startHour: "8" },
		{ level: "A", startHour: Number.NaN },
		{ level: "A", startHour: null },
		{ level: "A", startHour: 8 },
		{ level: "A", startHour: 20 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ startHour: 8 },
		{ level: "", startHour: 8 },
		{ level: "   ", startHour: 8 },
		{ level: null, startHour: 8 },
		{ level: undefined, startHour: 8 },
		{ level: Number.NaN, startHour: 8 },
		{ level: Number.POSITIVE_INFINITY, startHour: 8 },
		{ level: true, startHour: 8 },
		{ level: {}, startHour: 8 },
		{ level: "A", startHour: 8 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, startHour: 8 },
		{ level: "1", startHour: 20 },
		{ level: 2, startHour: 9 },
		{ level: 0, startHour: 22 },
		{ level: -1, startHour: 7 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "-1", morning: 1, other: 0 },
		{ level: "0", morning: 0, other: 1 },
		{ level: "1", morning: 1, other: 1 },
		{ level: "2", morning: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startHour: 8 },
		{ level: "A", startHour: 8 },
		{ level: "M", startHour: 20 },
		{ level: "A", startHour: 20 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 1, other: 1 },
		{ level: "M", morning: 0, other: 1 },
		{ level: "Z", morning: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelMorningEntries([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelMorningEntries(null), []);
	assert.deepStrictEqual(levelMorningEntries(undefined), []);
	assert.deepStrictEqual(levelMorningEntries("A"), []);
	assert.deepStrictEqual(levelMorningEntries(42), []);
	assert.deepStrictEqual(levelMorningEntries({}), []);
	assert.deepStrictEqual(levelMorningEntries(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", startHour: 8 },
		{ level: "A" },
		{ startHour: 8 },
	];

	assert.deepStrictEqual(levelMorningEntries(sessions), [
		{ level: "A", morning: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", startHour: 8 },
		{ level: "A", startHour: 20 },
		{ level: "B", startHour: 21 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelMorningEntries(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", morning: 0, other: 1 },
		{ level: "B", morning: 1, other: 1 },
	]);
});
