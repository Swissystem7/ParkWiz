"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelWeekdaySessionStarts,
} = require("../src/lib/level-weekday-session-starts");

test("counts weekday and weekend session starts per level", () => {
	const sessions = [
		{ level: "A", startDay: 1 },
		{ level: "A", startDay: 3 },
		{ level: "A", startDay: 0 },
		{ level: "B", startDay: 5 },
		{ level: "B", startDay: 6 },
		{ level: "B", startDay: 6 },
		{ level: "B", startDay: 2 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 2, weekend: 1 },
		{ level: "B", weekday: 2, weekend: 2 },
	]);
});

test("boundary days 0 and 6 are weekend, 1 and 5 are weekday", () => {
	const sessions = [
		{ level: "L1", startDay: 0 },
		{ level: "L1", startDay: 1 },
		{ level: "L1", startDay: 5 },
		{ level: "L1", startDay: 6 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "L1", weekday: 2, weekend: 2 },
	]);
});

test("out of range days are ignored", () => {
	const sessions = [
		{ level: "A", startDay: -1 },
		{ level: "A", startDay: 7 },
		{ level: "A", startDay: 100 },
		{ level: "A", startDay: 1 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 1, weekend: 0 },
	]);
});

test("non-integer days are ignored", () => {
	const sessions = [
		{ level: "A", startDay: 1.5 },
		{ level: "A", startDay: "1" },
		{ level: "A", startDay: Number.NaN },
		{ level: "A", startDay: null },
		{ level: "A", startDay: 2 },
		{ level: "A", startDay: 0 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 1, weekend: 1 },
	]);
});

test("numeric levels are normalised and merged with string levels", () => {
	const sessions = [
		{ level: 1, startDay: 1 },
		{ level: "1", startDay: 0 },
		{ level: 2, startDay: 6 },
		{ level: 0, startDay: 3 },
		{ level: -1, startDay: 4 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "-1", weekday: 1, weekend: 0 },
		{ level: "0", weekday: 1, weekend: 0 },
		{ level: "1", weekday: 1, weekend: 1 },
		{ level: "2", weekday: 0, weekend: 1 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		true,
		{ level: "A", startDay: 1 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 1, weekend: 0 },
	]);
});

test("levels empty after trim are ignored", () => {
	const sessions = [
		{ level: "", startDay: 1 },
		{ level: "   ", startDay: 1 },
		{ level: null, startDay: 1 },
		{ level: Number.NaN, startDay: 1 },
		{ level: Number.POSITIVE_INFINITY, startDay: 1 },
		{ level: true, startDay: 1 },
		{ level: {}, startDay: 1 },
		{ startDay: 1 },
		{ level: " A ", startDay: 1 },
		{ level: "A", startDay: 6 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 1, weekend: 1 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startDay: 1 },
		{ level: "A", startDay: 1 },
		{ level: "M", startDay: 0 },
		{ level: "A", startDay: 0 },
	];

	assert.deepStrictEqual(levelWeekdaySessionStarts(sessions), [
		{ level: "A", weekday: 1, weekend: 1 },
		{ level: "M", weekday: 0, weekend: 1 },
		{ level: "Z", weekday: 1, weekend: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelWeekdaySessionStarts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelWeekdaySessionStarts(null), []);
	assert.deepStrictEqual(levelWeekdaySessionStarts(undefined), []);
	assert.deepStrictEqual(levelWeekdaySessionStarts("A"), []);
	assert.deepStrictEqual(levelWeekdaySessionStarts(42), []);
	assert.deepStrictEqual(levelWeekdaySessionStarts({}), []);
	assert.deepStrictEqual(levelWeekdaySessionStarts(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", startDay: 1 },
		{ level: "A", startDay: 0 },
		{ level: "B", startDay: 6 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelWeekdaySessionStarts(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", weekday: 0, weekend: 1 },
		{ level: "B", weekday: 1, weekend: 1 },
	]);
});
