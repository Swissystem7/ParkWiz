"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneAfternoonEntries } = require("../src/lib/zone-afternoon-entries");

test("counts afternoon and other entries per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 13 },
		{ zone: "A", startHour: 15 },
		{ zone: "A", startHour: 8 },
		{ zone: "B", startHour: 12 },
		{ zone: "B", startHour: 9 },
		{ zone: "B", startHour: 20 },
		{ zone: "B", startHour: 16 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 2, other: 1 },
		{ zone: "B", afternoon: 2, other: 2 },
	]);
});

test("boundary hours 12 and 16 are afternoon, 11 and 17 are other", () => {
	const sessions = [
		{ zone: "Z1", startHour: 12 },
		{ zone: "Z1", startHour: 16 },
		{ zone: "Z1", startHour: 11 },
		{ zone: "Z1", startHour: 17 },
		{ zone: "Z1", startHour: 0 },
		{ zone: "Z1", startHour: 23 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "Z1", afternoon: 2, other: 4 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", startHour: -1 },
		{ zone: "A", startHour: 24 },
		{ zone: "A", startHour: 25 },
		{ zone: "A", startHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", startHour: 12.5 },
		{ zone: "A", startHour: "14" },
		{ zone: "A", startHour: Number.NaN },
		{ zone: "A", startHour: Number.POSITIVE_INFINITY },
		{ zone: "A", startHour: null },
		{ zone: "A", startHour: undefined },
		{ zone: "A", startHour: 14 },
		{ zone: "A", startHour: 9 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ startHour: 14 },
		{ zone: "", startHour: 14 },
		{ zone: "   ", startHour: 14 },
		{ zone: null, startHour: 14 },
		{ zone: undefined, startHour: 14 },
		{ zone: 123, startHour: 14 },
		{ zone: true, startHour: 14 },
		{ zone: {}, startHour: 14 },
		{ zone: " A ", startHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", startHour: 14 },
		{ zone: "A", startHour: 14 },
		{ zone: "M", startHour: 10 },
		{ zone: "A", startHour: 10 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 1, other: 1 },
		{ zone: "M", afternoon: 0, other: 1 },
		{ zone: "Z", afternoon: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonEntries([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonEntries(null), []);
	assert.deepStrictEqual(zoneAfternoonEntries(undefined), []);
	assert.deepStrictEqual(zoneAfternoonEntries("A"), []);
	assert.deepStrictEqual(zoneAfternoonEntries(42), []);
	assert.deepStrictEqual(zoneAfternoonEntries({}), []);
	assert.deepStrictEqual(zoneAfternoonEntries(true), []);
});

test("invalid session items are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", startHour: 14 },
		{ zone: "A" },
		{ startHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonEntries(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", startHour: 14 },
		{ zone: "A", startHour: 9 },
		{ zone: "B", startHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneAfternoonEntries(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", afternoon: 0, other: 1 },
		{ zone: "B", afternoon: 1, other: 1 },
	]);
});
