"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneAverageSession } = require("../src/lib/zone-average-session");

test("computes average completed session length per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 1000, endMs: 4000 },
		{ zone: "A", startMs: 5000, endMs: 10000 },
		{ zone: "B", startMs: 0, endMs: 2000 },
		{ zone: "B", startMs: 2000, endMs: 6000 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "A", sessions: 2, averageMs: 4000 },
		{ zone: "B", sessions: 2, averageMs: 3000 },
	]);
});

test("rounds averageMs to the nearest integer", () => {
	const sessions = [
		// Zone Up: (1 + 2 + 2) / 3 = 1.666... -> 2
		{ zone: "Up", startMs: 0, endMs: 1 },
		{ zone: "Up", startMs: 10, endMs: 12 },
		{ zone: "Up", startMs: 20, endMs: 22 },
		// Zone Half: (1 + 2) / 2 = 1.5 -> 2
		{ zone: "Half", startMs: 0, endMs: 1 },
		{ zone: "Half", startMs: 10, endMs: 12 },
		// Zone Down: (1 + 1 + 2) / 3 = 1.333... -> 1
		{ zone: "Down", startMs: 0, endMs: 1 },
		{ zone: "Down", startMs: 10, endMs: 11 },
		{ zone: "Down", startMs: 20, endMs: 22 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "Half", sessions: 2, averageMs: 2 },
		{ zone: "Up", sessions: 3, averageMs: 2 },
		{ zone: "Down", sessions: 3, averageMs: 1 },
	]);
});

test("handles a single session", () => {
	const sessions = [{ zone: "North", startMs: 10_000, endMs: 25_500 }];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "North", sessions: 1, averageMs: 15_500 },
	]);
});

test("includes zero-length sessions where endMs equals startMs", () => {
	const sessions = [
		{ zone: "Zero", startMs: 5000, endMs: 5000 },
		{ zone: "Mix", startMs: 1000, endMs: 1000 },
		{ zone: "Mix", startMs: 2000, endMs: 4000 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "Mix", sessions: 2, averageMs: 1000 },
		{ zone: "Zero", sessions: 1, averageMs: 0 },
	]);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ zone: "A", startMs: 5000, endMs: 4999 },
		{ zone: "A", startMs: 1000, endMs: 3000 },
		{ zone: "B", startMs: 2000, endMs: 1000 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "A", sessions: 1, averageMs: 2000 },
	]);
});

test("ignores sessions with missing, empty, or invalid zone or timestamps", () => {
	const sessions = [
		null,
		undefined,
		"not-an-object",
		{ startMs: 0, endMs: 1000 },
		{ zone: "", startMs: 0, endMs: 1000 },
		{ zone: "   ", startMs: 0, endMs: 1000 },
		{ zone: 123, startMs: 0, endMs: 1000 },
		{ zone: "A", startMs: Number.NaN, endMs: 1000 },
		{ zone: "A", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ zone: "A", startMs: "0", endMs: 1000 },
		{ zone: "A", startMs: 0, endMs: "1000" },
		{ zone: "Valid", startMs: 100, endMs: 600 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "Valid", sessions: 1, averageMs: 500 },
	]);
});

test("orders results by averageMs descending then zone ascending on ties", () => {
	const sessions = [
		{ zone: "C", startMs: 0, endMs: 1000 },
		{ zone: "B", startMs: 0, endMs: 3000 },
		{ zone: "A", startMs: 0, endMs: 3000 },
		{ zone: "D", startMs: 0, endMs: 5000 },
		{ zone: "E", startMs: 0, endMs: 1000 },
	];

	assert.deepEqual(zoneAverageSession(sessions), [
		{ zone: "D", sessions: 1, averageMs: 5000 },
		{ zone: "A", sessions: 1, averageMs: 3000 },
		{ zone: "B", sessions: 1, averageMs: 3000 },
		{ zone: "C", sessions: 1, averageMs: 1000 },
		{ zone: "E", sessions: 1, averageMs: 1000 },
	]);
});

test("returns empty array for non-array or empty input", () => {
	assert.deepEqual(zoneAverageSession(null), []);
	assert.deepEqual(zoneAverageSession(undefined), []);
	assert.deepEqual(zoneAverageSession({}), []);
	assert.deepEqual(zoneAverageSession("sessions"), []);
	assert.deepEqual(zoneAverageSession(42), []);
	assert.deepEqual(zoneAverageSession([]), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ zone: "B", startMs: 100, endMs: 400 },
		{ zone: "A", startMs: 200, endMs: 700 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	const result = zoneAverageSession(sessions);
	assert.deepEqual(sessions, snapshot);
	assert.equal(result.length, 2);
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
		zoneAverageSession([{ zone: "B", startMs: 0, endMs: 10 }, { zone: "A", startMs: 0, endMs: 10 }, { zone: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
