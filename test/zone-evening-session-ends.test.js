"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneEveningSessionEnds,
} = require("../src/lib/zone-evening-session-ends");

test("counts evening and other session ends per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 18 },
		{ zone: "A", endHour: 20 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 17 },
		{ zone: "B", endHour: 12 },
		{ zone: "B", endHour: 13 },
		{ zone: "B", endHour: 21 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 2, other: 1 },
		{ zone: "B", evening: 1, other: 3 },
	]);
});

test("boundary hours 17 and 20 are evening, 16 and 21 are other", () => {
	const sessions = [
		{ zone: "Z1", endHour: 17 },
		{ zone: "Z1", endHour: 20 },
		{ zone: "Z1", endHour: 16 },
		{ zone: "Z1", endHour: 21 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "Z1", evening: 2, other: 2 },
	]);
});

test("out of range hour ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 17.5 },
		{ zone: "A", endHour: "18" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("missing zone ignored", () => {
	const sessions = [
		{ endHour: 18 },
		{ zone: "", endHour: 18 },
		{ zone: "   ", endHour: 18 },
		{ zone: null, endHour: 18 },
		{ zone: undefined, endHour: 18 },
		{ zone: "A", endHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("sorted by zone", () => {
	const sessions = [
		{ zone: "Z", endHour: 18 },
		{ zone: "A", endHour: 18 },
		{ zone: "M", endHour: 10 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 1, other: 0 },
		{ zone: "M", evening: 0, other: 1 },
		{ zone: "Z", evening: 1, other: 0 },
	]);
});

test("empty input", () => {
	assert.deepStrictEqual(zoneEveningSessionEnds([]), []);
});

test("non-array input", () => {
	assert.deepStrictEqual(zoneEveningSessionEnds(null), []);
	assert.deepStrictEqual(zoneEveningSessionEnds(undefined), []);
	assert.deepStrictEqual(zoneEveningSessionEnds("zone"), []);
	assert.deepStrictEqual(zoneEveningSessionEnds(123), []);
	assert.deepStrictEqual(zoneEveningSessionEnds({}), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 18 },
		{ zone: "A", endHour: 9 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneEveningSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", evening: 0, other: 1 },
		{ zone: "B", evening: 1, other: 0 },
	]);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		18,
		true,
		{ zone: "A", endHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("numeric zones are normalised with String", () => {
	const sessions = [
		{ zone: 3, endHour: 18 },
		{ zone: "3", endHour: 9 },
		{ zone: Number.NaN, endHour: 18 },
		{ zone: Number.POSITIVE_INFINITY, endHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningSessionEnds(sessions), [
		{ zone: "3", evening: 1, other: 1 },
	]);
});
