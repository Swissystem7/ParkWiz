"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelWeekdaySessionEnds,
} = require("../src/lib/level-weekday-session-ends");

test("counts weekday and weekend session ends per level", () => {
	const sessions = [
		{ level: "A", endDay: 1 },
		{ level: "A", endDay: 3 },
		{ level: "A", endDay: 0 },
		{ level: "B", endDay: 5 },
		{ level: "B", endDay: 6 },
		{ level: "B", endDay: 6 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 2, weekend: 1 },
		{ level: "B", weekday: 1, weekend: 2 },
	]);
});

test("boundary days 0 and 6 are weekend, 1 and 5 are weekday", () => {
	const sessions = [
		{ level: "L1", endDay: 0 },
		{ level: "L1", endDay: 1 },
		{ level: "L1", endDay: 5 },
		{ level: "L1", endDay: 6 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "L1", weekday: 2, weekend: 2 },
	]);
});

test("out of range days are ignored", () => {
	const sessions = [
		{ level: "A", endDay: -1 },
		{ level: "A", endDay: 7 },
		{ level: "A", endDay: 100 },
		{ level: "A", endDay: 2 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 1, weekend: 0 },
	]);
});

test("non-integer days are ignored", () => {
	const sessions = [
		{ level: "A", endDay: 1.5 },
		{ level: "A", endDay: "1" },
		{ level: "A", endDay: Number.NaN },
		{ level: "A", endDay: null },
		{ level: "A", endDay: undefined },
		{ level: "A", endDay: 4 },
		{ level: "A", endDay: 0 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 1, weekend: 1 },
	]);
});

test("numeric levels are normalised and merged with string levels", () => {
	const sessions = [
		{ level: 1, endDay: 1 },
		{ level: "1", endDay: 0 },
		{ level: 2, endDay: 6 },
		{ level: 0, endDay: 2 },
		{ level: " 3 ", endDay: 3 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "0", weekday: 1, weekend: 0 },
		{ level: "1", weekday: 1, weekend: 1 },
		{ level: "2", weekday: 0, weekend: 1 },
		{ level: "3", weekday: 1, weekend: 0 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		true,
		{ level: "A", endDay: 1 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 1, weekend: 0 },
	]);
});

test("level empty after trim is ignored", () => {
	const sessions = [
		{ level: "", endDay: 1 },
		{ level: "   ", endDay: 0 },
		{ level: "A", endDay: 1 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 1, weekend: 0 },
	]);
});

test("missing or invalid level types are ignored", () => {
	const sessions = [
		{ endDay: 1 },
		{ level: null, endDay: 1 },
		{ level: undefined, endDay: 1 },
		{ level: Number.NaN, endDay: 1 },
		{ level: Number.POSITIVE_INFINITY, endDay: 1 },
		{ level: true, endDay: 1 },
		{ level: {}, endDay: 1 },
		{ level: "A", endDay: 6 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 0, weekend: 1 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endDay: 1 },
		{ level: "A", endDay: 0 },
		{ level: "M", endDay: 2 },
		{ level: "A", endDay: 3 },
	];

	assert.deepStrictEqual(levelWeekdaySessionEnds(sessions), [
		{ level: "A", weekday: 1, weekend: 1 },
		{ level: "M", weekday: 1, weekend: 0 },
		{ level: "Z", weekday: 1, weekend: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelWeekdaySessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelWeekdaySessionEnds(null), []);
	assert.deepStrictEqual(levelWeekdaySessionEnds(undefined), []);
	assert.deepStrictEqual(levelWeekdaySessionEnds("A"), []);
	assert.deepStrictEqual(levelWeekdaySessionEnds(42), []);
	assert.deepStrictEqual(levelWeekdaySessionEnds({}), []);
	assert.deepStrictEqual(levelWeekdaySessionEnds(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endDay: 1 },
		{ level: "A", endDay: 0 },
		{ level: "B", endDay: 6 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelWeekdaySessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", weekday: 0, weekend: 1 },
		{ level: "B", weekday: 1, weekend: 1 },
	]);
});
