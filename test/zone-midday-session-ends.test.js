"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneMiddaySessionEnds } = require("../src/lib/zone-midday-session-ends");

test("counts midday and other session ends per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 11 },
		{ zone: "A", endHour: 12 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 13 },
		{ zone: "B", endHour: 14 },
		{ zone: "B", endHour: 15 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 2, other: 1 },
		{ zone: "B", midday: 1, other: 2 },
	]);
});

test("boundary hours 11 and 13 are midday, 10 and 14 are other", () => {
	const sessions = [
		{ zone: "Z1", endHour: 11 },
		{ zone: "Z1", endHour: 13 },
		{ zone: "Z1", endHour: 10 },
		{ zone: "Z1", endHour: 14 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "Z1", midday: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 100 },
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 11.5 },
		{ zone: "A", endHour: "12" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: 12 },
		{ zone: "A", endHour: 9 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ endHour: 12 },
		{ zone: "", endHour: 12 },
		{ zone: "   ", endHour: 12 },
		{ zone: null, endHour: 12 },
		{ zone: undefined, endHour: 12 },
		{ zone: Number.NaN, endHour: 12 },
		{ zone: Number.POSITIVE_INFINITY, endHour: 12 },
		{ zone: true, endHour: 12 },
		{ zone: {}, endHour: 12 },
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("numeric zones are normalised with String", () => {
	const sessions = [
		{ zone: 1, endHour: 12 },
		{ zone: "1", endHour: 9 },
		{ zone: 2, endHour: 13 },
		{ zone: 0, endHour: 8 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "0", midday: 0, other: 1 },
		{ zone: "1", midday: 1, other: 1 },
		{ zone: "2", midday: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endHour: 12 },
		{ zone: "A", endHour: 12 },
		{ zone: "M", endHour: 9 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 1, other: 0 },
		{ zone: "M", midday: 0, other: 1 },
		{ zone: "Z", midday: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneMiddaySessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneMiddaySessionEnds(null), []);
	assert.deepStrictEqual(zoneMiddaySessionEnds(undefined), []);
	assert.deepStrictEqual(zoneMiddaySessionEnds("A"), []);
	assert.deepStrictEqual(zoneMiddaySessionEnds(42), []);
	assert.deepStrictEqual(zoneMiddaySessionEnds({}), []);
	assert.deepStrictEqual(zoneMiddaySessionEnds(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", endHour: 12 },
		{ zone: "A" },
		{ endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddaySessionEnds(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 12 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneMiddaySessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", midday: 0, other: 1 },
		{ zone: "B", midday: 1, other: 1 },
	]);
});
