"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelPeakHour } = require("../src/lib/level-peak-hour");

test("finds peak hour per level including boundary hours 0 and 23", () => {
	const sessions = [
		{ level: "A", startHour: 0 },
		{ level: "A", startHour: 0 },
		{ level: "A", startHour: 12 },
		{ level: "B", startHour: 9 },
		{ level: "B", startHour: 23 },
		{ level: "B", startHour: 23 },
		{ level: "B", startHour: 23 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "A", peakHour: 0, starts: 2 },
		{ level: "B", peakHour: 23, starts: 3 },
	]);
});

test("tie chooses the smaller hour regardless of input order", () => {
	const sessions = [
		{ level: "A", startHour: 15 },
		{ level: "A", startHour: 15 },
		{ level: "A", startHour: 8 },
		{ level: "A", startHour: 8 },
		{ level: "B", startHour: 10 },
		{ level: "B", startHour: 14 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "A", peakHour: 8, starts: 2 },
		{ level: "B", peakHour: 10, starts: 1 },
	]);
});

test("out of range startHour values are ignored", () => {
	const sessions = [
		{ level: "A", startHour: -1 },
		{ level: "A", startHour: 24 },
		{ level: "A", startHour: 100 },
		{ level: "A", startHour: 11 },
		{ level: "B", startHour: -5 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "A", peakHour: 11, starts: 1 },
	]);
});

test("non-integer and non-number startHour values are ignored", () => {
	const sessions = [
		{ level: "A", startHour: 10.5 },
		{ level: "A", startHour: Number.NaN },
		{ level: "A", startHour: Number.POSITIVE_INFINITY },
		{ level: "A", startHour: "10" },
		{ level: "A", startHour: null },
		{ level: "A", startHour: undefined },
		{ level: "A", startHour: 7 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "A", peakHour: 7, starts: 1 },
	]);
});

test("numeric levels are normalised and merged with trimmed string levels", () => {
	const sessions = [
		{ level: 1, startHour: 8 },
		{ level: " 1 ", startHour: 8 },
		{ level: 0, startHour: 6 },
		{ level: -2, startHour: 19 },
		{ level: Number.NaN, startHour: 8 },
		{ level: Number.POSITIVE_INFINITY, startHour: 8 },
		{ level: Number.NEGATIVE_INFINITY, startHour: 8 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "-2", peakHour: 19, starts: 1 },
		{ level: "0", peakHour: 6, starts: 1 },
		{ level: "1", peakHour: 8, starts: 2 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"not an object",
		42,
		true,
		{ level: "P1", startHour: 14 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "P1", peakHour: 14, starts: 1 },
	]);
});

test("levels empty after trim or of invalid type are ignored", () => {
	const sessions = [
		{ level: "", startHour: 9 },
		{ level: "   \t\n ", startHour: 10 },
		{ level: null, startHour: 11 },
		{ level: undefined, startHour: 12 },
		{ level: true, startHour: 13 },
		{ level: {}, startHour: 14 },
		{ level: "  B2  ", startHour: 16 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "B2", peakHour: 16, starts: 1 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startHour: 10 },
		{ level: "B", startHour: 10 },
		{ level: "M", startHour: 10 },
		{ level: "A", startHour: 10 },
	];

	assert.deepEqual(levelPeakHour(sessions), [
		{ level: "A", peakHour: 10, starts: 1 },
		{ level: "B", peakHour: 10, starts: 1 },
		{ level: "M", peakHour: 10, starts: 1 },
		{ level: "Z", peakHour: 10, starts: 1 },
	]);
});

test("empty array returns empty array", () => {
	assert.deepEqual(levelPeakHour([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(levelPeakHour(null), []);
	assert.deepEqual(levelPeakHour(undefined), []);
	assert.deepEqual(levelPeakHour("sessions"), []);
	assert.deepEqual(levelPeakHour(123), []);
	assert.deepEqual(levelPeakHour({ level: "A", startHour: 8 }), []);
});

test("input array and session objects are not mutated", () => {
	const sessions = [
		{ level: " B ", startHour: 9 },
		{ level: 1, startHour: 8 },
		{ level: "A", startHour: 8 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	levelPeakHour(sessions);
	assert.deepEqual(sessions, snapshot);
});
