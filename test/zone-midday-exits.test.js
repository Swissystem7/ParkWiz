"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneMiddayExits } = require("../src/lib/zone-midday-exits");

test("counts midday and other exits per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 11 },
		{ zone: "A", endHour: 12 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 10 },
		{ zone: "B", endHour: 13 },
		{ zone: "B", endHour: 14 },
		{ zone: "B", endHour: 15 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 2, other: 1 },
		{ zone: "B", midday: 1, other: 3 },
	]);
});

test("boundary hours 11 and 13 are midday, 10 and 14 are other", () => {
	const sessions = [
		{ zone: "Z1", endHour: 11 },
		{ zone: "Z1", endHour: 13 },
		{ zone: "Z1", endHour: 10 },
		{ zone: "Z1", endHour: 14 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "Z1", midday: 2, other: 2 },
	]);
});

test("out of range hour is ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("non-integer hour is ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 11.5 },
		{ zone: "A", endHour: "12" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: 12 },
		{ zone: "A", endHour: 9 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 1, other: 1 },
	]);
});

test("missing zone is ignored", () => {
	const sessions = [
		{ endHour: 12 },
		{ zone: "", endHour: 12 },
		{ zone: "   ", endHour: 12 },
		{ zone: null, endHour: 12 },
		{ zone: undefined, endHour: 12 },
		{ zone: Number.NaN, endHour: 12 },
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endHour: 12 },
		{ zone: "A", endHour: 12 },
		{ zone: "M", endHour: 9 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 1, other: 0 },
		{ zone: "M", midday: 0, other: 1 },
		{ zone: "Z", midday: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneMiddayExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneMiddayExits(null), []);
	assert.deepStrictEqual(zoneMiddayExits(undefined), []);
	assert.deepStrictEqual(zoneMiddayExits("A"), []);
	assert.deepStrictEqual(zoneMiddayExits(42), []);
	assert.deepStrictEqual(zoneMiddayExits({}), []);
	assert.deepStrictEqual(zoneMiddayExits(true), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 12 },
		{ zone: "A", endHour: 9 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneMiddayExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", midday: 0, other: 1 },
		{ zone: "B", midday: 1, other: 0 },
	]);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		12,
		true,
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "A", midday: 1, other: 0 },
	]);
});

test("numeric zones are normalised with String", () => {
	const sessions = [
		{ zone: 2, endHour: 12 },
		{ zone: "2", endHour: 9 },
		{ zone: Number.NaN, endHour: 12 },
	];

	assert.deepStrictEqual(zoneMiddayExits(sessions), [
		{ zone: "2", midday: 1, other: 1 },
	]);
});
