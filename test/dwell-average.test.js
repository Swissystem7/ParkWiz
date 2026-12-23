"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dwellAverage } = require("../src/lib/dwell-average");

test("average per spot", () => {
	const sessions = [
		{ spotId: "A", startMs: 0, endMs: 1000 },
		{ spotId: "A", startMs: 2000, endMs: 4000 },
		{ spotId: "B", startMs: 0, endMs: 500 },
	];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A", sessions: 2, averageMs: 1500 },
		{ spotId: "B", sessions: 1, averageMs: 500 },
	]);
});

test("rounding to nearest integer", () => {
	const sessions = [
		{ spotId: "C", startMs: 0, endMs: 1 },
		{ spotId: "C", startMs: 0, endMs: 0 },
		{ spotId: "C2", startMs: 0, endMs: 1 },
		{ spotId: "C2", startMs: 0, endMs: 1 },
		{ spotId: "C2", startMs: 0, endMs: 2 },
	];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "C", sessions: 2, averageMs: 1 },
		{ spotId: "C2", sessions: 3, averageMs: 1 },
	]);
});

test("zero-length session is counted", () => {
	const sessions = [{ spotId: "D", startMs: 1000, endMs: 1000 }];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [{ spotId: "D", sessions: 1, averageMs: 0 }]);
});

test("session with end before start is ignored", () => {
	const sessions = [
		{ spotId: "E", startMs: 2000, endMs: 1000 },
		{ spotId: "E", startMs: 0, endMs: 500 },
	];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "E", sessions: 1, averageMs: 500 },
	]);
});

test("missing, empty, or non-string spotId and non-finite times are ignored", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		{ spotId: "", startMs: 0, endMs: 100 },
		{ spotId: "   ", startMs: 0, endMs: 100 },
		{ startMs: 0, endMs: 100 },
		{ spotId: 123, startMs: 0, endMs: 100 },
		{ spotId: "F", startMs: Number.NaN, endMs: 100 },
		{ spotId: "F", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ spotId: "F", startMs: "0", endMs: 100 },
		{ spotId: "F", startMs: 0, endMs: 100 },
	];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "F", sessions: 1, averageMs: 100 },
	]);
});

test("spots are sorted ascending by spotId", () => {
	const sessions = [
		{ spotId: "Z", startMs: 0, endMs: 100 },
		{ spotId: "A", startMs: 0, endMs: 200 },
		{ spotId: "M", startMs: 10, endMs: 60 },
	];
	const result = dwellAverage(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A", sessions: 1, averageMs: 200 },
		{ spotId: "M", sessions: 1, averageMs: 50 },
		{ spotId: "Z", sessions: 1, averageMs: 100 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(dwellAverage(null), []);
	assert.deepStrictEqual(dwellAverage(undefined), []);
	assert.deepStrictEqual(dwellAverage({}), []);
	assert.deepStrictEqual(dwellAverage("A"), []);
	assert.deepStrictEqual(dwellAverage(42), []);
});

test("input array and session objects are not mutated", () => {
	const original = [
		{ spotId: "G", startMs: 0, endMs: 100 },
		{ spotId: "G", startMs: 200, endMs: 300 },
	];
	const copy = JSON.parse(JSON.stringify(original));
	dwellAverage(original);
	assert.deepStrictEqual(original, copy);
});
