"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotPeakHour } = require("../src/lib/spot-peak-hour");

test("finds peak hour per spot including boundary hours 0 and 23", () => {
	const sessions = [
		{ spot: "A1", startHour: 8 },
		{ spot: "A1", startHour: 14 },
		{ spot: "A1", startHour: 14 },
		{ spot: "A1", startHour: 14 },
		{ spot: "B2", startHour: 0 },
		{ spot: "B2", startHour: 0 },
		{ spot: "B2", startHour: 23 },
		{ spot: " C3 ", startHour: 23 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 14, starts: 3 },
		{ spot: "B2", peakHour: 0, starts: 2 },
		{ spot: "C3", peakHour: 23, starts: 1 },
	]);
});

test("tie chooses the smaller hour regardless of input order", () => {
	const sessions = [
		{ spot: "A1", startHour: 15 },
		{ spot: "A1", startHour: 15 },
		{ spot: "A1", startHour: 9 },
		{ spot: "A1", startHour: 9 },
		{ spot: "A1", startHour: 20 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 9, starts: 2 },
	]);
});

test("out of range hours are ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: -1 },
		{ spot: "A1", startHour: 24 },
		{ spot: "A1", startHour: 100 },
		{ spot: "A1", startHour: 7 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 7, starts: 1 },
	]);
});

test("non-integer hours are ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: 8.5 },
		{ spot: "A1", startHour: "8" },
		{ spot: "A1", startHour: Number.NaN },
		{ spot: "A1", startHour: Number.POSITIVE_INFINITY },
		{ spot: "A1", startHour: null },
		{ spot: "A1", startHour: undefined },
		{ spot: "A1", startHour: 11 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 11, starts: 1 },
	]);
});

test("numeric spot is normalised and merged with matching string spot", () => {
	const sessions = [
		{ spot: 101, startHour: 10 },
		{ spot: "101", startHour: 10 },
		{ spot: " 101 ", startHour: 12 },
		{ spot: 0, startHour: 6 },
		{ spot: -5, startHour: 18 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "-5", peakHour: 18, starts: 1 },
		{ spot: "0", peakHour: 6, starts: 1 },
		{ spot: "101", peakHour: 10, starts: 2 },
	]);
});

test("null and non-object records are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		42,
		true,
		{ spot: "A1", startHour: 5 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 5, starts: 1 },
	]);
});

test("spot empty after trim or invalid spot type is ignored", () => {
	const sessions = [
		{ spot: "", startHour: 8 },
		{ spot: "   ", startHour: 8 },
		{ spot: "\t\n", startHour: 8 },
		{ spot: null, startHour: 8 },
		{ spot: undefined, startHour: 8 },
		{ spot: Number.NaN, startHour: 8 },
		{ spot: Number.POSITIVE_INFINITY, startHour: 8 },
		{ spot: Number.NEGATIVE_INFINITY, startHour: 8 },
		{ spot: {}, startHour: 8 },
		{ spot: true, startHour: 8 },
		{ startHour: 8 },
		{ spot: "A1", startHour: 8 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 8, starts: 1 },
	]);
});

test("results are sorted by spot ascending", () => {
	const sessions = [
		{ spot: "Z9", startHour: 4 },
		{ spot: "B2", startHour: 6 },
		{ spot: "A1", startHour: 8 },
		{ spot: "M5", startHour: 10 },
	];

	assert.deepStrictEqual(spotPeakHour(sessions), [
		{ spot: "A1", peakHour: 8, starts: 1 },
		{ spot: "B2", peakHour: 6, starts: 1 },
		{ spot: "M5", peakHour: 10, starts: 1 },
		{ spot: "Z9", peakHour: 4, starts: 1 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotPeakHour([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotPeakHour(null), []);
	assert.deepStrictEqual(spotPeakHour(undefined), []);
	assert.deepStrictEqual(spotPeakHour("A1"), []);
	assert.deepStrictEqual(spotPeakHour(42), []);
	assert.deepStrictEqual(spotPeakHour({}), []);
	assert.deepStrictEqual(spotPeakHour(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spot: "B2", startHour: 10 },
		{ spot: "A1", startHour: 8 },
		{ spot: "B2", startHour: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = spotPeakHour(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ spot: "A1", peakHour: 8, starts: 1 },
		{ spot: "B2", peakHour: 10, starts: 2 },
	]);
});
