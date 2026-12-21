"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneMorningEntries } = require("../src/lib/zone-morning-entries");

test("counts morning and other entries per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 7 },
		{ zone: "A", startHour: 10 },
		{ zone: "A", startHour: 15 },
		{ zone: "B", startHour: 6 },
		{ zone: "B", startHour: 13 },
		{ zone: "B", startHour: 22 },
		{ zone: "B", startHour: 9 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 2, other: 1 },
		{ zone: "B", morning: 2, other: 2 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are other", () => {
	const sessions = [
		{ zone: "North", startHour: 6 },
		{ zone: "North", startHour: 11 },
		{ zone: "North", startHour: 5 },
		{ zone: "North", startHour: 12 },
		{ zone: "North", startHour: 0 },
		{ zone: "North", startHour: 23 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "North", morning: 2, other: 4 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", startHour: -1 },
		{ zone: "A", startHour: 24 },
		{ zone: "A", startHour: 100 },
		{ zone: "A", startHour: 8 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", startHour: 6.5 },
		{ zone: "A", startHour: "8" },
		{ zone: "A", startHour: Number.NaN },
		{ zone: "A", startHour: Number.POSITIVE_INFINITY },
		{ zone: "A", startHour: null },
		{ zone: "A", startHour: undefined },
		{ zone: "A", startHour: 8 },
		{ zone: "A", startHour: 18 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ startHour: 8 },
		{ zone: "", startHour: 8 },
		{ zone: "   ", startHour: 8 },
		{ zone: null, startHour: 8 },
		{ zone: undefined, startHour: 8 },
		{ zone: 1, startHour: 8 },
		{ zone: true, startHour: 8 },
		{ zone: {}, startHour: 8 },
		{ zone: "A", startHour: 8 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", startHour: 8 },
		{ zone: "A", startHour: 9 },
		{ zone: "M", startHour: 16 },
		{ zone: "A", startHour: 14 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 1, other: 1 },
		{ zone: "M", morning: 0, other: 1 },
		{ zone: "Z", morning: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneMorningEntries([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneMorningEntries(null), []);
	assert.deepStrictEqual(zoneMorningEntries(undefined), []);
	assert.deepStrictEqual(zoneMorningEntries("A"), []);
	assert.deepStrictEqual(zoneMorningEntries(42), []);
	assert.deepStrictEqual(zoneMorningEntries({}), []);
	assert.deepStrictEqual(zoneMorningEntries(true), []);
});

test("invalid session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", startHour: 7 },
		{ zone: "A" },
		{ startHour: 7 },
	];

	assert.deepStrictEqual(zoneMorningEntries(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", startHour: 8 },
		{ zone: "A", startHour: 15 },
		{ zone: "B", startHour: 19 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneMorningEntries(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", morning: 0, other: 1 },
		{ zone: "B", morning: 1, other: 1 },
	]);
});
