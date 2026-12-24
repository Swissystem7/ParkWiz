"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelWeekendSessionEnds,
} = require("../src/lib/level-weekend-session-ends");

test("counts weekend and weekday session ends per level", () => {
	const sessions = [
		{ level: "A", endDay: 0 },
		{ level: "A", endDay: 6 },
		{ level: "A", endDay: 3 },
		{ level: "B", endDay: 6 },
		{ level: "B", endDay: 1 },
		{ level: "B", endDay: 2 },
		{ level: "B", endDay: 0 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 2, weekday: 1 },
		{ level: "B", weekend: 2, weekday: 2 },
	]);
});

test("boundary days 0 and 6 are weekend, 1 and 5 are weekday", () => {
	const sessions = [
		{ level: "L1", endDay: 0 },
		{ level: "L1", endDay: 6 },
		{ level: "L1", endDay: 1 },
		{ level: "L1", endDay: 5 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "L1", weekend: 2, weekday: 2 },
	]);
});

test("out of range days are ignored", () => {
	const sessions = [
		{ level: "A", endDay: -1 },
		{ level: "A", endDay: 7 },
		{ level: "A", endDay: 8 },
		{ level: "A", endDay: 0 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 1, weekday: 0 },
	]);
});

test("non-integer days are ignored", () => {
	const sessions = [
		{ level: "A", endDay: 1.5 },
		{ level: "A", endDay: "6" },
		{ level: "A", endDay: Number.NaN },
		{ level: "A", endDay: null },
		{ level: "A", endDay: 6 },
		{ level: "A", endDay: 4 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 1, weekday: 1 },
	]);
});

test("numeric levels are normalised and merged with string levels", () => {
	const sessions = [
		{ level: 1, endDay: 0 },
		{ level: "1", endDay: 2 },
		{ level: 2, endDay: 6 },
		{ level: 0, endDay: 3 },
		{ level: " 2 ", endDay: 4 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "0", weekend: 0, weekday: 1 },
		{ level: "1", weekend: 1, weekday: 1 },
		{ level: "2", weekend: 1, weekday: 1 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		true,
		{ level: "A", endDay: 6 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 1, weekday: 0 },
	]);
});

test("level empty after trim is ignored", () => {
	const sessions = [
		{ level: "", endDay: 0 },
		{ level: "   ", endDay: 6 },
		{ level: "A", endDay: 6 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 1, weekday: 0 },
	]);
});

test("invalid levels are ignored", () => {
	const sessions = [
		{ endDay: 0 },
		{ level: null, endDay: 0 },
		{ level: undefined, endDay: 0 },
		{ level: Number.NaN, endDay: 0 },
		{ level: Number.POSITIVE_INFINITY, endDay: 0 },
		{ level: true, endDay: 0 },
		{ level: {}, endDay: 0 },
		{ level: "A", endDay: 1 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 0, weekday: 1 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endDay: 0 },
		{ level: "A", endDay: 0 },
		{ level: "M", endDay: 3 },
		{ level: "A", endDay: 3 },
	];

	assert.deepStrictEqual(levelWeekendSessionEnds(sessions), [
		{ level: "A", weekend: 1, weekday: 1 },
		{ level: "M", weekend: 0, weekday: 1 },
		{ level: "Z", weekend: 1, weekday: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelWeekendSessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelWeekendSessionEnds(null), []);
	assert.deepStrictEqual(levelWeekendSessionEnds(undefined), []);
	assert.deepStrictEqual(levelWeekendSessionEnds("A"), []);
	assert.deepStrictEqual(levelWeekendSessionEnds(42), []);
	assert.deepStrictEqual(levelWeekendSessionEnds({}), []);
	assert.deepStrictEqual(levelWeekendSessionEnds(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endDay: 0 },
		{ level: "A", endDay: 3 },
		{ level: "B", endDay: 4 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelWeekendSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", weekend: 0, weekday: 1 },
		{ level: "B", weekend: 1, weekday: 1 },
	]);
});
