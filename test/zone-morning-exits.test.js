"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneMorningExits } = require("../src/lib/zone-morning-exits");

test("counts morning and other exits per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 7 },
		{ zone: "A", endHour: 10 },
		{ zone: "A", endHour: 14 },
		{ zone: "B", endHour: 6 },
		{ zone: "B", endHour: 12 },
		{ zone: "B", endHour: 13 },
		{ zone: "B", endHour: 11 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 2, other: 1 },
		{ zone: "B", morning: 2, other: 2 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are other", () => {
	const sessions = [
		{ zone: "A", endHour: 6 },
		{ zone: "A", endHour: 11 },
		{ zone: "A", endHour: 5 },
		{ zone: "A", endHour: 12 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 25 },
		{ zone: "A", endHour: 8 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 7.5 },
		{ zone: "A", endHour: "8" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: 8 },
		{ zone: "A", endHour: 15 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ endHour: 8 },
		{ zone: "", endHour: 8 },
		{ zone: "   ", endHour: 8 },
		{ zone: null, endHour: 8 },
		{ zone: undefined, endHour: 8 },
		{ zone: 42, endHour: 8 },
		{ zone: true, endHour: 8 },
		{ zone: {}, endHour: 8 },
		{ zone: "A", endHour: 8 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endHour: 8 },
		{ zone: "A", endHour: 8 },
		{ zone: "M", endHour: 15 },
		{ zone: "A", endHour: 15 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 1, other: 1 },
		{ zone: "M", morning: 0, other: 1 },
		{ zone: "Z", morning: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneMorningExits([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneMorningExits(null), []);
	assert.deepStrictEqual(zoneMorningExits(undefined), []);
	assert.deepStrictEqual(zoneMorningExits("A"), []);
	assert.deepStrictEqual(zoneMorningExits(42), []);
	assert.deepStrictEqual(zoneMorningExits({}), []);
	assert.deepStrictEqual(zoneMorningExits(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", endHour: 8 },
		{ zone: "A" },
		{ endHour: 8 },
	];

	assert.deepStrictEqual(zoneMorningExits(sessions), [
		{ zone: "A", morning: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 8 },
		{ zone: "A", endHour: 15 },
		{ zone: "B", endHour: 16 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneMorningExits(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", morning: 0, other: 1 },
		{ zone: "B", morning: 1, other: 1 },
	]);
});
