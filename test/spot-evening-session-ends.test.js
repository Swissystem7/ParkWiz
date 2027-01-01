"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotEveningSessionEnds } = require("../src/lib/spot-evening-session-ends");

test("evening and other session end counts per spot", () => {
	const sessions = [
		{ spot: "A1", endHour: 18 },
		{ spot: "A1", endHour: 20 },
		{ spot: "A1", endHour: 9 },
		{ spot: "B1", endHour: 17 },
		{ spot: "B1", endHour: 12 },
		{ spot: "B1", endHour: 21 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 2, other: 1 },
		{ spot: "B1", evening: 1, other: 2 },
	]);
});

test("boundary hours 17 and 20 are evening, 16 and 21 are other", () => {
	const sessions = [
		{ spot: "S1", endHour: 17 },
		{ spot: "S1", endHour: 20 },
		{ spot: "S1", endHour: 16 },
		{ spot: "S1", endHour: 21 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "S1", evening: 2, other: 2 },
	]);
});

test("out of range hour ignored", () => {
	const sessions = [
		{ spot: "A1", endHour: -1 },
		{ spot: "A1", endHour: 24 },
		{ spot: "A1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 1, other: 0 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ spot: "A1", endHour: 17.5 },
		{ spot: "A1", endHour: "18" },
		{ spot: "A1", endHour: Number.NaN },
		{ spot: "A1", endHour: null },
		{ spot: "A1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 1, other: 0 },
	]);
});

test("missing spot ignored", () => {
	const sessions = [
		{ endHour: 18 },
		{ spot: "", endHour: 18 },
		{ spot: "   ", endHour: 18 },
		{ spot: null, endHour: 18 },
		{ spot: undefined, endHour: 18 },
		{ spot: "A1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 1, other: 0 },
	]);
});

test("sorted by spot ascending", () => {
	const sessions = [
		{ spot: "Z9", endHour: 18 },
		{ spot: "A1", endHour: 18 },
		{ spot: "M5", endHour: 10 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 1, other: 0 },
		{ spot: "M5", evening: 0, other: 1 },
		{ spot: "Z9", evening: 1, other: 0 },
	]);
});

test("empty input", () => {
	assert.deepStrictEqual(spotEveningSessionEnds([]), []);
});

test("non-array input", () => {
	assert.deepStrictEqual(spotEveningSessionEnds(null), []);
	assert.deepStrictEqual(spotEveningSessionEnds(undefined), []);
	assert.deepStrictEqual(spotEveningSessionEnds("string"), []);
	assert.deepStrictEqual(spotEveningSessionEnds({}), []);
	assert.deepStrictEqual(spotEveningSessionEnds(123), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ spot: "B1", endHour: 18 },
		{ spot: "A1", endHour: 9 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = spotEveningSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ spot: "A1", evening: 0, other: 1 },
		{ spot: "B1", evening: 1, other: 0 },
	]);
});

test("numeric spots normalised with String", () => {
	const sessions = [
		{ spot: 101, endHour: 18 },
		{ spot: "101", endHour: 8 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "101", evening: 1, other: 1 },
	]);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		18,
		true,
		{ spot: "A1", endHour: 18 },
	];

	assert.deepStrictEqual(spotEveningSessionEnds(sessions), [
		{ spot: "A1", evening: 1, other: 0 },
	]);
});
