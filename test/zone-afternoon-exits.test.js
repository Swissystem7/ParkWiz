"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneAfternoonExits } = require("../src/lib/zone-afternoon-exits");

test("counts afternoon and other exits per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 13 },
		{ zone: "A", endHour: 15 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 12 },
		{ zone: "B", endHour: 18 },
		{ zone: "B", endHour: 22 },
		{ zone: "B", endHour: 16 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 2, other: 1 },
		{ zone: "B", afternoon: 2, other: 2 },
	]);
});

test("boundary hours 12 and 16 are afternoon, 11 and 17 are other", () => {
	const sessions = [
		{ zone: "Z1", endHour: 12 },
		{ zone: "Z1", endHour: 16 },
		{ zone: "Z1", endHour: 11 },
		{ zone: "Z1", endHour: 17 },
		{ zone: "Z1", endHour: 0 },
		{ zone: "Z1", endHour: 23 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "Z1", afternoon: 2, other: 4 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 100 },
		{ zone: "A", endHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 12.5 },
		{ zone: "A", endHour: "14" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: Number.POSITIVE_INFINITY },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: undefined },
		{ zone: "A", endHour: 14 },
		{ zone: "A", endHour: 8 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ endHour: 14 },
		{ zone: "", endHour: 14 },
		{ zone: "   ", endHour: 14 },
		{ zone: null, endHour: 14 },
		{ zone: undefined, endHour: 14 },
		{ zone: 1, endHour: 14 },
		{ zone: true, endHour: 14 },
		{ zone: {}, endHour: 14 },
		{ zone: "A", endHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endHour: 13 },
		{ zone: "A", endHour: 14 },
		{ zone: "M", endHour: 10 },
		{ zone: "A", endHour: 19 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 1, other: 1 },
		{ zone: "M", afternoon: 0, other: 1 },
		{ zone: "Z", afternoon: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonExits(null), []);
	assert.deepStrictEqual(zoneAfternoonExits(undefined), []);
	assert.deepStrictEqual(zoneAfternoonExits("A"), []);
	assert.deepStrictEqual(zoneAfternoonExits(42), []);
	assert.deepStrictEqual(zoneAfternoonExits({}), []);
	assert.deepStrictEqual(zoneAfternoonExits(true), []);
});

test("invalid session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", endHour: 15 },
		{ zone: "A" },
		{ endHour: 15 },
	];

	assert.deepStrictEqual(zoneAfternoonExits(sessions), [
		{ zone: "A", afternoon: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 14 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 20 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneAfternoonExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", afternoon: 0, other: 1 },
		{ zone: "B", afternoon: 1, other: 1 },
	]);
});
