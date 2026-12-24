"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotMedianSession } = require("../src/lib/spot-median-session");

test("median per spot with odd session count", () => {
	const sessions = [
		{ spotId: "A1", startMs: 1000, endMs: 4000 },
		{ spotId: "A1", startMs: 2000, endMs: 3000 },
		{ spotId: "A1", startMs: 5000, endMs: 15000 },
	];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "A1", sessions: 3, medianMs: 3000 },
	]);
});

test("median per spot with even session count is averaged and rounded", () => {
	const sessions = [
		{ spotId: "B1", startMs: 0, endMs: 100 },
		{ spotId: "B1", startMs: 0, endMs: 400 },
		{ spotId: "B1", startMs: 0, endMs: 200 },
		{ spotId: "B1", startMs: 0, endMs: 201 },
	];
	// Middle values are 200 and 201 -> average 200.5 -> rounded to 201
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "B1", sessions: 4, medianMs: 201 },
	]);
});

test("single session returns its duration as median", () => {
	const sessions = [{ spotId: "S1", startMs: 500, endMs: 1250 }];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "S1", sessions: 1, medianMs: 750 },
	]);
});

test("zero length session is valid and included", () => {
	const sessions = [{ spotId: "Z1", startMs: 1000, endMs: 1000 }];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "Z1", sessions: 1, medianMs: 0 },
	]);
});

test("sessions with endMs before startMs or invalid timestamps are ignored", () => {
	const sessions = [
		{ spotId: "A1", startMs: 500, endMs: 400 },
		{ spotId: "A1", startMs: Number.NaN, endMs: 500 },
		{ spotId: "A1", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ spotId: "A1", startMs: "0", endMs: 500 },
		null,
		"invalid",
		{ spotId: "A1", startMs: 100, endMs: 350 },
	];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "A1", sessions: 1, medianMs: 250 },
	]);
});

test("sessions with missing, empty, or non-string spotId are ignored", () => {
	const sessions = [
		{ startMs: 0, endMs: 100 },
		{ spotId: "", startMs: 0, endMs: 100 },
		{ spotId: "   ", startMs: 0, endMs: 100 },
		{ spotId: 42, startMs: 0, endMs: 100 },
		{ spotId: "P2", startMs: 10, endMs: 110 },
	];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "P2", sessions: 1, medianMs: 100 },
	]);
});

test("results are ordered by medianMs descending then spotId ascending on ties", () => {
	const sessions = [
		{ spotId: "B2", startMs: 0, endMs: 300 },
		{ spotId: "A1", startMs: 0, endMs: 300 },
		{ spotId: "C3", startMs: 0, endMs: 500 },
		{ spotId: "A0", startMs: 0, endMs: 100 },
	];
	assert.deepEqual(spotMedianSession(sessions), [
		{ spotId: "C3", sessions: 1, medianMs: 500 },
		{ spotId: "A1", sessions: 1, medianMs: 300 },
		{ spotId: "B2", sessions: 1, medianMs: 300 },
		{ spotId: "A0", sessions: 1, medianMs: 100 },
	]);
});

test("non-array input returns an empty array", () => {
	assert.deepEqual(spotMedianSession(null), []);
	assert.deepEqual(spotMedianSession(undefined), []);
	assert.deepEqual(spotMedianSession({}), []);
	assert.deepEqual(spotMedianSession("A1"), []);
	assert.deepEqual(spotMedianSession(123), []);
});

test("input array and session objects are not mutated", () => {
	const sessions = [
		{ spotId: "B1", startMs: 0, endMs: 300 },
		{ spotId: "A1", startMs: 0, endMs: 100 },
		{ spotId: "B1", startMs: 0, endMs: 100 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));
	spotMedianSession(sessions);
	assert.deepEqual(sessions, snapshot);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		spotMedianSession([{ spotId: "A", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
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
		spotMedianSession([{ spotId: "B", startMs: 0, endMs: 10 }, { spotId: "A", startMs: 0, endMs: 10 }, { spotId: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
