"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotMorningEntries } = require("../src/lib/spot-morning-entries");

test("counts morning and other entries per spot", () => {
	const sessions = [
		{ spotId: "A1", startHour: 7 },
		{ spotId: "A1", startHour: 9 },
		{ spotId: "A1", startHour: 15 },
		{ spotId: "B2", startHour: 6 },
		{ spotId: "B2", startHour: 0 },
		{ spotId: "B2", startHour: 23 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "A1", morning: 2, other: 1 },
		{ spotId: "B2", morning: 1, other: 2 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are other", () => {
	const sessions = [
		{ spotId: "S1", startHour: 6 },
		{ spotId: "S1", startHour: 11 },
		{ spotId: "S1", startHour: 5 },
		{ spotId: "S1", startHour: 12 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "S1", morning: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ spotId: "S1", startHour: -1 },
		{ spotId: "S1", startHour: 24 },
		{ spotId: "S1", startHour: 100 },
		{ spotId: "S1", startHour: 8 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "S1", morning: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ spotId: "S1", startHour: 7.5 },
		{ spotId: "S1", startHour: "8" },
		{ spotId: "S1", startHour: Number.NaN },
		{ spotId: "S1", startHour: Number.POSITIVE_INFINITY },
		{ spotId: "S1", startHour: null },
		{ spotId: "S1", startHour: 9 },
		{ spotId: "S1", startHour: 14 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "S1", morning: 1, other: 1 },
	]);
});

test("missing or invalid spotId is ignored", () => {
	const sessions = [
		{ startHour: 8 },
		{ spotId: "", startHour: 8 },
		{ spotId: "   ", startHour: 8 },
		{ spotId: null, startHour: 8 },
		{ spotId: 42, startHour: 8 },
		{ spotId: {}, startHour: 8 },
		{ spotId: "S1", startHour: 8 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "S1", morning: 1, other: 0 },
	]);
});

test("results are sorted by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z9", startHour: 10 },
		{ spotId: "A1", startHour: 10 },
		{ spotId: "M5", startHour: 18 },
		{ spotId: "A1", startHour: 19 },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "A1", morning: 1, other: 1 },
		{ spotId: "M5", morning: 0, other: 1 },
		{ spotId: "Z9", morning: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotMorningEntries([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotMorningEntries(null), []);
	assert.deepStrictEqual(spotMorningEntries(undefined), []);
	assert.deepStrictEqual(spotMorningEntries("A1"), []);
	assert.deepStrictEqual(spotMorningEntries(123), []);
	assert.deepStrictEqual(spotMorningEntries({}), []);
	assert.deepStrictEqual(spotMorningEntries(true), []);
});

test("invalid session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ spotId: "A1", startHour: 7 },
		{ spotId: "A1" },
	];

	assert.deepStrictEqual(spotMorningEntries(sessions), [
		{ spotId: "A1", morning: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spotId: "B1", startHour: 8 },
		{ spotId: "A1", startHour: 14 },
		{ spotId: "B1", startHour: 19 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = spotMorningEntries(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", morning: 0, other: 1 },
		{ spotId: "B1", morning: 1, other: 1 },
	]);
});
