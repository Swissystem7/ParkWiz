"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotEveningExits } = require("../src/lib/spot-evening-exits");

test("counts evening and other exits per spot", () => {
	const sessions = [
		{ spotId: "A-1", endHour: 18 },
		{ spotId: "A-1", endHour: 20 },
		{ spotId: "A-1", endHour: 9 },
		{ spotId: "B-2", endHour: 17 },
		{ spotId: "B-2", endHour: 12 },
		{ spotId: "B-2", endHour: 13 },
		{ spotId: "B-2", endHour: 21 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 2, other: 1 },
		{ spotId: "B-2", evening: 2, other: 2 },
	]);
});

test("boundary hours 17 and 21 are evening, 16 and 22 are other", () => {
	const sessions = [
		{ spotId: "S1", endHour: 17 },
		{ spotId: "S1", endHour: 21 },
		{ spotId: "S1", endHour: 16 },
		{ spotId: "S1", endHour: 22 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "S1", evening: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ spotId: "A-1", endHour: -1 },
		{ spotId: "A-1", endHour: 24 },
		{ spotId: "A-1", endHour: 25 },
		{ spotId: "A-1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ spotId: "A-1", endHour: 17.5 },
		{ spotId: "A-1", endHour: "18" },
		{ spotId: "A-1", endHour: Number.NaN },
		{ spotId: "A-1", endHour: null },
		{ spotId: "A-1", endHour: 18 },
		{ spotId: "A-1", endHour: 10 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 1, other: 1 },
	]);
});

test("missing or invalid spotId is ignored", () => {
	const sessions = [
		{ endHour: 18 },
		{ spotId: "", endHour: 18 },
		{ spotId: "   ", endHour: 18 },
		{ spotId: null, endHour: 18 },
		{ spotId: undefined, endHour: 18 },
		{ spotId: 42, endHour: 18 },
		{ spotId: true, endHour: 18 },
		{ spotId: "A-1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("results are sorted by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z-9", endHour: 18 },
		{ spotId: "A-1", endHour: 18 },
		{ spotId: "M-5", endHour: 10 },
		{ spotId: "A-1", endHour: 10 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 1, other: 1 },
		{ spotId: "M-5", evening: 0, other: 1 },
		{ spotId: "Z-9", evening: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotEveningExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotEveningExits(null), []);
	assert.deepStrictEqual(spotEveningExits(undefined), []);
	assert.deepStrictEqual(spotEveningExits("A-1"), []);
	assert.deepStrictEqual(spotEveningExits(42), []);
	assert.deepStrictEqual(spotEveningExits({}), []);
	assert.deepStrictEqual(spotEveningExits(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ spotId: "A-1", endHour: 18 },
		{ spotId: "A-1" },
		{ endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spotId: "B-2", endHour: 18 },
		{ spotId: "A-1", endHour: 9 },
		{ spotId: "B-2", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = spotEveningExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ spotId: "A-1", evening: 0, other: 1 },
		{ spotId: "B-2", evening: 1, other: 1 },
	]);
});

test("evening window covers 17 through 21 only", () => {
	const sessions = [
		{ spotId: "S1", endHour: 0 },
		{ spotId: "S1", endHour: 16 },
		{ spotId: "S1", endHour: 17 },
		{ spotId: "S1", endHour: 18 },
		{ spotId: "S1", endHour: 19 },
		{ spotId: "S1", endHour: 20 },
		{ spotId: "S1", endHour: 21 },
		{ spotId: "S1", endHour: 22 },
		{ spotId: "S1", endHour: 23 },
	];

	assert.deepStrictEqual(spotEveningExits(sessions), [
		{ spotId: "S1", evening: 5, other: 4 },
	]);
});
