"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	spotNightSessionStarts,
} = require("../src/lib/spot-night-session-starts");

test("counts night and other session starts per spot", () => {
	const sessions = [
		{ spot: "A1", startHour: 22 },
		{ spot: "A1", startHour: 2 },
		{ spot: "A1", startHour: 10 },
		{ spot: "B2", startHour: 14 },
		{ spot: "B2", startHour: 23 },
		{ spot: "B2", startHour: 15 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "A1", night: 2, other: 1 },
		{ spot: "B2", night: 1, other: 2 },
	]);
});

test("boundary hours 21, 5, and 0 are night; 20 and 6 are other", () => {
	const sessions = [
		{ spot: "S1", startHour: 21 },
		{ spot: "S1", startHour: 20 },
		{ spot: "S1", startHour: 5 },
		{ spot: "S1", startHour: 6 },
		{ spot: "S1", startHour: 0 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "S1", night: 3, other: 2 },
	]);
});

test("out of range startHour values are ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: -1 },
		{ spot: "A1", startHour: 24 },
		{ spot: "A1", startHour: 100 },
		{ spot: "A1", startHour: 22 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "A1", night: 1, other: 0 },
	]);
});

test("non-integer startHour values are ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: 21.5 },
		{ spot: "A1", startHour: "21" },
		{ spot: "A1", startHour: Number.NaN },
		{ spot: "A1", startHour: Number.POSITIVE_INFINITY },
		{ spot: "A1", startHour: null },
		{ spot: "A1", startHour: undefined },
		{ spot: "A1", startHour: 22 },
		{ spot: "A1", startHour: 12 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "A1", night: 1, other: 1 },
	]);
});

test("numeric spot is normalised and merged with matching string spot", () => {
	const sessions = [
		{ spot: 12, startHour: 22 },
		{ spot: " 12 ", startHour: 10 },
		{ spot: 0, startHour: 3 },
		{ spot: 2, startHour: 15 },
		{ spot: Number.NaN, startHour: 22 },
		{ spot: Number.POSITIVE_INFINITY, startHour: 22 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "0", night: 1, other: 0 },
		{ spot: "12", night: 1, other: 1 },
		{ spot: "2", night: 0, other: 1 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		42,
		true,
		{ spot: "A1", startHour: 23 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "A1", night: 1, other: 0 },
	]);
});

test("spot empty after trim or invalid type is ignored", () => {
	const sessions = [
		{ spot: "", startHour: 22 },
		{ spot: "   ", startHour: 22 },
		{ spot: null, startHour: 22 },
		{ spot: undefined, startHour: 22 },
		{ spot: true, startHour: 22 },
		{ spot: {}, startHour: 22 },
		{ startHour: 22 },
		{ spot: "  C3  ", startHour: 4 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "C3", night: 1, other: 0 },
	]);
});

test("results are sorted by spot ascending", () => {
	const sessions = [
		{ spot: "Z9", startHour: 22 },
		{ spot: "A1", startHour: 10 },
		{ spot: "M5", startHour: 23 },
		{ spot: "A1", startHour: 1 },
	];

	assert.deepStrictEqual(spotNightSessionStarts(sessions), [
		{ spot: "A1", night: 1, other: 1 },
		{ spot: "M5", night: 1, other: 0 },
		{ spot: "Z9", night: 1, other: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotNightSessionStarts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotNightSessionStarts(null), []);
	assert.deepStrictEqual(spotNightSessionStarts(undefined), []);
	assert.deepStrictEqual(spotNightSessionStarts("A1"), []);
	assert.deepStrictEqual(spotNightSessionStarts(42), []);
	assert.deepStrictEqual(spotNightSessionStarts({}), []);
	assert.deepStrictEqual(spotNightSessionStarts(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spot: "B2", startHour: 22 },
		{ spot: "A1", startHour: 11 },
		{ spot: "B2", startHour: 9 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	const result = spotNightSessionStarts(sessions);

	assert.deepStrictEqual(sessions, snapshot);
	assert.deepStrictEqual(result, [
		{ spot: "A1", night: 0, other: 1 },
		{ spot: "B2", night: 1, other: 1 },
	]);
});
