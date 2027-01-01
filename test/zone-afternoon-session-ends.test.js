"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneAfternoonSessionEnds,
} = require("../src/lib/zone-afternoon-session-ends");

test("counts end and other session ends per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 15 },
		{ zone: "A", endHour: 14 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 16 },
		{ zone: "B", endHour: 12 },
		{ zone: "B", endHour: 18 },
		{ zone: "B", endHour: 20 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 2, other: 1 },
		{ zone: "B", end: 1, other: 3 },
	]);
});

test("boundary hours 14 and 16 are end, 13 and 17 are other", () => {
	const sessions = [
		{ zone: "Z1", endHour: 14 },
		{ zone: "Z1", endHour: 16 },
		{ zone: "Z1", endHour: 13 },
		{ zone: "Z1", endHour: 17 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "Z1", end: 2, other: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "A", endHour: 25 },
		{ zone: "A", endHour: 15 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 1, other: 0 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ zone: "A", endHour: 14.5 },
		{ zone: "A", endHour: "15" },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: 15 },
		{ zone: "A", endHour: 10 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 1, other: 1 },
	]);
});

test("missing or invalid zone is ignored", () => {
	const sessions = [
		{ endHour: 15 },
		{ zone: "", endHour: 15 },
		{ zone: "   ", endHour: 15 },
		{ zone: null, endHour: 15 },
		{ zone: undefined, endHour: 15 },
		{ zone: Number.NaN, endHour: 15 },
		{ zone: Number.POSITIVE_INFINITY, endHour: 15 },
		{ zone: true, endHour: 15 },
		{ zone: {}, endHour: 15 },
		{ zone: "A", endHour: 15 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 1, other: 0 },
	]);
});

test("numeric zones are normalised with String and merged with string zones", () => {
	const sessions = [
		{ zone: 1, endHour: 15 },
		{ zone: "1", endHour: 9 },
		{ zone: 2, endHour: 16 },
		{ zone: 0, endHour: 8 },
		{ zone: -1, endHour: 14 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "-1", end: 1, other: 0 },
		{ zone: "0", end: 0, other: 1 },
		{ zone: "1", end: 1, other: 1 },
		{ zone: "2", end: 1, other: 0 },
	]);
});

test("results are sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endHour: 15 },
		{ zone: "A", endHour: 15 },
		{ zone: "M", endHour: 10 },
		{ zone: "A", endHour: 10 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 1, other: 1 },
		{ zone: "M", end: 0, other: 1 },
		{ zone: "Z", end: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonSessionEnds([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneAfternoonSessionEnds(null), []);
	assert.deepStrictEqual(zoneAfternoonSessionEnds(undefined), []);
	assert.deepStrictEqual(zoneAfternoonSessionEnds("A"), []);
	assert.deepStrictEqual(zoneAfternoonSessionEnds(42), []);
	assert.deepStrictEqual(zoneAfternoonSessionEnds({}), []);
	assert.deepStrictEqual(zoneAfternoonSessionEnds(true), []);
});

test("invalid sessions are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ zone: "A", endHour: 15 },
		{ zone: "A" },
		{ endHour: 15 },
	];

	assert.deepStrictEqual(zoneAfternoonSessionEnds(sessions), [
		{ zone: "A", end: 1, other: 0 },
	]);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", endHour: 15 },
		{ zone: "A", endHour: 9 },
		{ zone: "B", endHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = zoneAfternoonSessionEnds(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ zone: "A", end: 0, other: 1 },
		{ zone: "B", end: 1, other: 1 },
	]);
});
