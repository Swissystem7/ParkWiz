"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levelEveningSessionEnds } = require("../src/lib/level-evening-session-ends");

test("counts evening and other session ends per level", () => {
	const sessions = [
		{ level: "A", endHour: 18 },
		{ level: "A", endHour: 20 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 17 },
		{ level: "B", endHour: 12 },
		{ level: "B", endHour: 13 },
		{ level: "B", endHour: 21 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 2, other: 1 },
		{ level: "B", evening: 1, other: 3 },
	]);
});

test("boundary hours 17 and 20 are evening, 16 and 21 are other", () => {
	const sessions = [
		{ level: "L1", endHour: 17 },
		{ level: "L1", endHour: 20 },
		{ level: "L1", endHour: 16 },
		{ level: "L1", endHour: 21 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "L1", evening: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: -1 },
		{ level: "A", endHour: 24 },
		{ level: "A", endHour: 25 },
		{ level: "A", endHour: 18 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: 17.5 },
		{ level: "A", endHour: "18" },
		{ level: "A", endHour: Number.NaN },
		{ level: "A", endHour: null },
		{ level: "A", endHour: 18 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ endHour: 18 },
		{ level: "", endHour: 18 },
		{ level: "   ", endHour: 18 },
		{ level: null, endHour: 18 },
		{ level: undefined, endHour: 18 },
		{ level: Number.NaN, endHour: 18 },
		{ level: Number.POSITIVE_INFINITY, endHour: 18 },
		{ level: true, endHour: 18 },
		{ level: {}, endHour: 18 },
		{ level: "A", endHour: 18 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, endHour: 18 },
		{ level: "1", endHour: 9 },
		{ level: 2, endHour: 19 },
		{ level: 0, endHour: 8 },
		{ level: -1, endHour: 20 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "-1", evening: 1, other: 0 },
		{ level: "0", evening: 0, other: 1 },
		{ level: "1", evening: 1, other: 1 },
		{ level: "2", evening: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endHour: 18 },
		{ level: "A", endHour: 18 },
		{ level: "M", endHour: 10 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 1, other: 1 },
		{ level: "M", evening: 0, other: 1 },
		{ level: "Z", evening: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelEveningSessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelEveningSessionEnds(null), []);
	assert.deepStrictEqual(levelEveningSessionEnds(undefined), []);
	assert.deepStrictEqual(levelEveningSessionEnds("A"), []);
	assert.deepStrictEqual(levelEveningSessionEnds(42), []);
	assert.deepStrictEqual(levelEveningSessionEnds({}), []);
	assert.deepStrictEqual(levelEveningSessionEnds(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", endHour: 18 },
		{ level: "A" },
		{ endHour: 18 },
	];

	assert.deepStrictEqual(levelEveningSessionEnds(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endHour: 18 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelEveningSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", evening: 0, other: 1 },
		{ level: "B", evening: 1, other: 1 },
	]);
});
