"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelAverageSession } = require("../src/lib/level-average-session");

test("computes average completed session length per level", () => {
	const sessions = [
		{ level: "P1", startMs: 1000, endMs: 4000 },
		{ level: "P1", startMs: 5000, endMs: 10000 },
		{ level: "P2", startMs: 0, endMs: 2000 },
		{ level: "P2", startMs: 2000, endMs: 4000 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "P1", sessions: 2, averageMs: 4000 },
		{ level: "P2", sessions: 2, averageMs: 2000 },
	]);
});

test("normalises finite numeric levels with String and merges matching levels", () => {
	const sessions = [
		{ level: 1, startMs: 0, endMs: 1000 },
		{ level: "1", startMs: 0, endMs: 3000 },
		{ level: 0, startMs: 100, endMs: 600 },
		{ level: -2, startMs: 0, endMs: 4000 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "-2", sessions: 1, averageMs: 4000 },
		{ level: "1", sessions: 2, averageMs: 2000 },
		{ level: "0", sessions: 1, averageMs: 500 },
	]);
});

test("rounds averageMs to the nearest integer", () => {
	const sessions = [
		{ level: "A", startMs: 0, endMs: 1 },
		{ level: "A", startMs: 0, endMs: 2 },
		{ level: "B", startMs: 0, endMs: 1 },
		{ level: "B", startMs: 0, endMs: 1 },
		{ level: "B", startMs: 0, endMs: 2 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "A", sessions: 2, averageMs: 2 },
		{ level: "B", sessions: 3, averageMs: 1 },
	]);
});

test("includes zero-length completed sessions where endMs equals startMs", () => {
	const sessions = [
		{ level: "G", startMs: 5000, endMs: 5000 },
		{ level: "L1", startMs: 1000, endMs: 1000 },
		{ level: "L1", startMs: 2000, endMs: 3000 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "L1", sessions: 2, averageMs: 500 },
		{ level: "G", sessions: 1, averageMs: 0 },
	]);
});

test("ignores sessions with endMs before startMs or non-finite timestamps", () => {
	const sessions = [
		{ level: "P1", startMs: 5000, endMs: 4000 },
		{ level: "P1", startMs: Number.NaN, endMs: 4000 },
		{ level: "P1", startMs: 1000, endMs: Number.POSITIVE_INFINITY },
		{ level: "P1", startMs: "1000", endMs: "2000" },
		{ level: "P1", startMs: 1000, endMs: 2500 },
		{ level: "P2", startMs: 2000, endMs: 1000 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "P1", sessions: 1, averageMs: 1500 },
	]);
});

test("ignores sessions with missing, empty, or invalid levels and non-object entries", () => {
	const sessions = [
		null,
		undefined,
		"invalid",
		{ startMs: 0, endMs: 1000 },
		{ level: "", startMs: 0, endMs: 1000 },
		{ level: "   ", startMs: 0, endMs: 1000 },
		{ level: null, startMs: 0, endMs: 1000 },
		{ level: Number.NaN, startMs: 0, endMs: 1000 },
		{ level: Number.POSITIVE_INFINITY, startMs: 0, endMs: 1000 },
		{ level: true, startMs: 0, endMs: 1000 },
		{ level: "B1", startMs: 100, endMs: 700 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "B1", sessions: 1, averageMs: 600 },
	]);
});

test("orders results by averageMs descending then level ascending on ties", () => {
	const sessions = [
		{ level: "P3", startMs: 0, endMs: 3000 },
		{ level: "P1", startMs: 0, endMs: 3000 },
		{ level: "P2", startMs: 0, endMs: 5000 },
		{ level: "B1", startMs: 0, endMs: 3000 },
		{ level: "A1", startMs: 0, endMs: 1000 },
	];

	assert.deepEqual(levelAverageSession(sessions), [
		{ level: "P2", sessions: 1, averageMs: 5000 },
		{ level: "B1", sessions: 1, averageMs: 3000 },
		{ level: "P1", sessions: 1, averageMs: 3000 },
		{ level: "P3", sessions: 1, averageMs: 3000 },
		{ level: "A1", sessions: 1, averageMs: 1000 },
	]);
});

test("returns empty array for non-array or empty input", () => {
	assert.deepEqual(levelAverageSession(null), []);
	assert.deepEqual(levelAverageSession(undefined), []);
	assert.deepEqual(levelAverageSession({}), []);
	assert.deepEqual(levelAverageSession("P1"), []);
	assert.deepEqual(levelAverageSession(123), []);
	assert.deepEqual(levelAverageSession([]), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ level: "P2", startMs: 1000, endMs: 4000 },
		{ level: 1, startMs: 2000, endMs: 5000 },
	];
	const snapshot = structuredClone(sessions);

	levelAverageSession(sessions);

	assert.deepEqual(sessions, snapshot);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		levelAverageSession([{ level: "1", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
		[],
	);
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
		levelAverageSession([{ level: "B", startMs: 0, endMs: 10 }, { level: "A", startMs: 0, endMs: 10 }, { level: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
