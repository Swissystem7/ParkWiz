"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelMedianSession } = require("../src/lib/level-median-session");

test("median per level with odd session count", () => {
	const sessions = [
		{ level: "L1", startMs: 1000, endMs: 4000 },
		{ level: "L1", startMs: 2000, endMs: 3000 },
		{ level: "L1", startMs: 5000, endMs: 10000 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "L1", sessions: 3, medianMs: 3000 },
	]);
});

test("median with even session count is averaged and rounded to nearest integer", () => {
	const sessions = [
		{ level: "L2", startMs: 0, endMs: 100 },
		{ level: "L2", startMs: 0, endMs: 201 },
		{ level: "L2", startMs: 0, endMs: 50 },
		{ level: "L2", startMs: 0, endMs: 500 },
	];

	// Sorted durations: [50, 100, 201, 500] -> average of 100 and 201 is 150.5 -> rounds to 151
	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "L2", sessions: 4, medianMs: 151 },
	]);
});

test("numeric levels are normalised with String and grouped with matching strings", () => {
	const sessions = [
		{ level: 1, startMs: 0, endMs: 1000 },
		{ level: "1", startMs: 0, endMs: 3000 },
		{ level: 0, startMs: 0, endMs: 500 },
		{ level: -1, startMs: 0, endMs: 4000 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "-1", sessions: 1, medianMs: 4000 },
		{ level: "1", sessions: 2, medianMs: 2000 },
		{ level: "0", sessions: 1, medianMs: 500 },
	]);
});

test("zero length sessions are included", () => {
	const sessions = [
		{ level: "P1", startMs: 5000, endMs: 5000 },
		{ level: "P1", startMs: 1000, endMs: 1000 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "P1", sessions: 2, medianMs: 0 },
	]);
});

test("sessions with endMs before startMs or invalid timestamps are ignored", () => {
	const sessions = [
		{ level: "A", startMs: 500, endMs: 499 },
		{ level: "A", startMs: Number.NaN, endMs: 1000 },
		{ level: "A", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ level: "A", startMs: "0", endMs: 1000 },
		{ level: "A", startMs: 0, endMs: "1000" },
		{ level: "A", startMs: 100, endMs: 600 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "A", sessions: 1, medianMs: 500 },
	]);
});

test("sessions with missing or invalid levels are ignored", () => {
	const sessions = [
		{ startMs: 0, endMs: 1000 },
		{ level: "", startMs: 0, endMs: 1000 },
		{ level: "   ", startMs: 0, endMs: 1000 },
		{ level: null, startMs: 0, endMs: 1000 },
		{ level: Number.NaN, startMs: 0, endMs: 1000 },
		{ level: Number.POSITIVE_INFINITY, startMs: 0, endMs: 1000 },
		{ level: true, startMs: 0, endMs: 1000 },
		null,
		"not-an-object",
		{ level: "B2", startMs: 10, endMs: 210 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "B2", sessions: 1, medianMs: 200 },
	]);
});

test("results are sorted by medianMs descending then level ascending on ties", () => {
	const sessions = [
		{ level: "L3", startMs: 0, endMs: 300 },
		{ level: "L1", startMs: 0, endMs: 300 },
		{ level: "L2", startMs: 0, endMs: 500 },
		{ level: "B1", startMs: 0, endMs: 300 },
		{ level: "A1", startMs: 0, endMs: 100 },
	];

	assert.deepEqual(levelMedianSession(sessions), [
		{ level: "L2", sessions: 1, medianMs: 500 },
		{ level: "B1", sessions: 1, medianMs: 300 },
		{ level: "L1", sessions: 1, medianMs: 300 },
		{ level: "L3", sessions: 1, medianMs: 300 },
		{ level: "A1", sessions: 1, medianMs: 100 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(levelMedianSession(null), []);
	assert.deepEqual(levelMedianSession(undefined), []);
	assert.deepEqual(levelMedianSession({}), []);
	assert.deepEqual(levelMedianSession("L1"), []);
	assert.deepEqual(levelMedianSession(42), []);
});

test("input array and session objects are not mutated", () => {
	const sessions = [
		{ level: "L2", startMs: 0, endMs: 400 },
		{ level: "L1", startMs: 0, endMs: 200 },
		{ level: 1, startMs: 10, endMs: 110 },
	];
	const snapshot = structuredClone(sessions);

	levelMedianSession(sessions);

	assert.deepEqual(sessions, snapshot);
});

test("sort comparator is consistent: self is equal, swapped pairs flip sign", () => {
	const originalSort = Array.prototype.sort;
	const checks = [];
	Array.prototype.sort = function (compare) {
		if (typeof compare === "function") {
			for (const a of this) {
				checks.push([compare(a, a), 0]);
				for (const b of this) {
					if (a !== b) checks.push([Math.sign(compare(a, b)), -Math.sign(compare(b, a))]);
				}
			}
		}
		return originalSort.call(this, compare);
	};
	try {
		levelMedianSession([{ level: "B", startMs: 0, endMs: 10 }, { level: "A", startMs: 0, endMs: 10 }, { level: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
