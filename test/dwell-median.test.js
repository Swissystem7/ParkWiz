"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { dwellMedian } = require("../src/lib/dwell-median");

test("odd count median", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 200 },
		{ zone: "A", startMs: 0, endMs: 300 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [{ zone: "A", sessions: 3, medianMs: 200 }]);
});

test("even count average", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 300 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [{ zone: "A", sessions: 2, medianMs: 200 }]);
});

test("rounding even count average", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 102 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [{ zone: "A", sessions: 2, medianMs: 101 }]);
});

test("several zones sorted", () => {
	const sessions = [
		{ zone: "B", startMs: 0, endMs: 150 },
		{ zone: "A", startMs: 0, endMs: 100 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [
		{ zone: "A", sessions: 1, medianMs: 100 },
		{ zone: "B", sessions: 1, medianMs: 150 },
	]);
});

test("invalid sessions ignored", () => {
	const sessions = [
		{ zone: "A", startMs: 200, endMs: 100 }, // endMs < startMs
		{ zone: "A", startMs: "0", endMs: 100 }, // non-number startMs
		{ zone: "A", startMs: 0, endMs: NaN },   // non-finite endMs
		null,
		"not an object",
		{ zone: "A", startMs: 0, endMs: 100 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [{ zone: "A", sessions: 1, medianMs: 100 }]);
});

test("empty zone ignored", () => {
	const sessions = [
		{ zone: "", startMs: 0, endMs: 100 },
		{ zone: "   ", startMs: 0, endMs: 100 },
		{ startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 200 },
	];
	const res = dwellMedian(sessions);
	assert.deepEqual(res, [{ zone: "A", sessions: 1, medianMs: 200 }]);
});

test("non-array input", () => {
	assert.deepEqual(dwellMedian(null), []);
	assert.deepEqual(dwellMedian(undefined), []);
	assert.deepEqual(dwellMedian({}), []);
	assert.deepEqual(dwellMedian("string"), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ zone: "B", startMs: 0, endMs: 300 },
		{ zone: "A", startMs: 0, endMs: 100 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	dwellMedian(sessions);
	assert.deepEqual(sessions, copy);
});
