"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelNightSessionEnds,
} = require("../src/lib/level-night-session-ends");

test("counts night and other session ends per level", () => {
	const sessions = [
		{ level: "A", endHour: 22 },
		{ level: "A", endHour: 21 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 23 },
		{ level: "B", endHour: 12 },
		{ level: "B", endHour: 13 },
		{ level: "B", endHour: 22 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 2, other: 1 },
		{ level: "B", night: 2, other: 2 },
	]);
});

test("boundary hours 21 and 23 are night, 20 is other", () => {
	const sessions = [
		{ level: "L1", endHour: 21 },
		{ level: "L1", endHour: 23 },
		{ level: "L1", endHour: 20 },
		{ level: "L1", endHour: 0 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "L1", night: 2, other: 2 },
	]);
});

test("hour 24 and other out of range hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: 24 },
		{ level: "A", endHour: -1 },
		{ level: "A", endHour: 25 },
		{ level: "A", endHour: 22 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ level: "A", endHour: 21.5 },
		{ level: "A", endHour: "22" },
		{ level: "A", endHour: Number.NaN },
		{ level: "A", endHour: null },
		{ level: "A", endHour: 22 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 1, other: 1 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ endHour: 22 },
		{ level: "", endHour: 22 },
		{ level: "   ", endHour: 22 },
		{ level: null, endHour: 22 },
		{ level: undefined, endHour: 22 },
		{ level: Number.NaN, endHour: 22 },
		{ level: Number.POSITIVE_INFINITY, endHour: 22 },
		{ level: true, endHour: 22 },
		{ level: {}, endHour: 22 },
		{ level: "A", endHour: 22 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 1, other: 0 },
	]);
});

test("numeric levels are normalised with String and merged with string levels", () => {
	const sessions = [
		{ level: 1, endHour: 22 },
		{ level: "1", endHour: 9 },
		{ level: 2, endHour: 23 },
		{ level: 0, endHour: 8 },
		{ level: -1, endHour: 21 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "-1", night: 1, other: 0 },
		{ level: "0", night: 0, other: 1 },
		{ level: "1", night: 1, other: 1 },
		{ level: "2", night: 1, other: 0 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endHour: 22 },
		{ level: "A", endHour: 22 },
		{ level: "M", endHour: 10 },
		{ level: "A", endHour: 10 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 1, other: 1 },
		{ level: "M", night: 0, other: 1 },
		{ level: "Z", night: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelNightSessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelNightSessionEnds(null), []);
	assert.deepStrictEqual(levelNightSessionEnds(undefined), []);
	assert.deepStrictEqual(levelNightSessionEnds("A"), []);
	assert.deepStrictEqual(levelNightSessionEnds(42), []);
	assert.deepStrictEqual(levelNightSessionEnds({}), []);
	assert.deepStrictEqual(levelNightSessionEnds(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", endHour: 22 },
		{ level: "A" },
		{ endHour: 22 },
	];

	assert.deepStrictEqual(levelNightSessionEnds(sessions), [
		{ level: "A", night: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", endHour: 22 },
		{ level: "A", endHour: 9 },
		{ level: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelNightSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", night: 0, other: 1 },
		{ level: "B", night: 1, other: 1 },
	]);
});
