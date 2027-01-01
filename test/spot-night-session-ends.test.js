"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	spotNightSessionEnds,
} = require("../src/lib/spot-night-session-ends");

test("counts night and other session ends per spot", () => {
	const sessions = [
		{ spot: "A", endHour: 22 },
		{ spot: "A", endHour: 21 },
		{ spot: "A", endHour: 9 },
		{ spot: "B", endHour: 23 },
		{ spot: "B", endHour: 12 },
		{ spot: "B", endHour: 13 },
		{ spot: "B", endHour: 20 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 2, other: 1 },
		{ spot: "B", night: 1, other: 3 },
	]);
});

test("boundary hours 21 and 23 are night, 20 is other", () => {
	const sessions = [
		{ spot: "S1", endHour: 21 },
		{ spot: "S1", endHour: 23 },
		{ spot: "S1", endHour: 20 },
		{ spot: "S1", endHour: 0 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "S1", night: 2, other: 2 },
	]);
});

test("hour 24 and other out of range hours are ignored", () => {
	const sessions = [
		{ spot: "A", endHour: 24 },
		{ spot: "A", endHour: -1 },
		{ spot: "A", endHour: 25 },
		{ spot: "A", endHour: 22 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ spot: "A", endHour: 21.5 },
		{ spot: "A", endHour: "22" },
		{ spot: "A", endHour: Number.NaN },
		{ spot: "A", endHour: null },
		{ spot: "A", endHour: 22 },
		{ spot: "A", endHour: 10 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 1, other: 1 },
	]);
});

test("missing or invalid spot is ignored", () => {
	const sessions = [
		{ endHour: 22 },
		{ spot: "", endHour: 22 },
		{ spot: "   ", endHour: 22 },
		{ spot: null, endHour: 22 },
		{ spot: undefined, endHour: 22 },
		{ spot: Number.NaN, endHour: 22 },
		{ spot: Number.POSITIVE_INFINITY, endHour: 22 },
		{ spot: true, endHour: 22 },
		{ spot: {}, endHour: 22 },
		{ spot: "A", endHour: 22 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 1, other: 0 },
	]);
});

test("numeric spots are normalised with String and merged with string spots", () => {
	const sessions = [
		{ spot: 1, endHour: 22 },
		{ spot: "1", endHour: 9 },
		{ spot: 2, endHour: 23 },
		{ spot: 0, endHour: 8 },
		{ spot: -1, endHour: 21 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "-1", night: 1, other: 0 },
		{ spot: "0", night: 0, other: 1 },
		{ spot: "1", night: 1, other: 1 },
		{ spot: "2", night: 1, other: 0 },
	]);
});

test("results are sorted by spot ascending", () => {
	const sessions = [
		{ spot: "Z", endHour: 22 },
		{ spot: "A", endHour: 22 },
		{ spot: "M", endHour: 10 },
		{ spot: "A", endHour: 10 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 1, other: 1 },
		{ spot: "M", night: 0, other: 1 },
		{ spot: "Z", night: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotNightSessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotNightSessionEnds(null), []);
	assert.deepStrictEqual(spotNightSessionEnds(undefined), []);
	assert.deepStrictEqual(spotNightSessionEnds("A"), []);
	assert.deepStrictEqual(spotNightSessionEnds(42), []);
	assert.deepStrictEqual(spotNightSessionEnds({}), []);
	assert.deepStrictEqual(spotNightSessionEnds(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ spot: "A", endHour: 22 },
		{ spot: "A" },
		{ endHour: 22 },
	];

	assert.deepStrictEqual(spotNightSessionEnds(sessions), [
		{ spot: "A", night: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spot: "B", endHour: 22 },
		{ spot: "A", endHour: 9 },
		{ spot: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = spotNightSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ spot: "A", night: 0, other: 1 },
		{ spot: "B", night: 1, other: 1 },
	]);
});
