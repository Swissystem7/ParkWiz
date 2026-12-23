"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneMedianSession } = require("../src/lib/zone-median-session");

test("median per zone with odd count", () => {
	const sessions = [
		{ zone: "A", startMs: 1000, endMs: 1600 },
		{ zone: "A", startMs: 2000, endMs: 2100 },
		{ zone: "A", startMs: 3000, endMs: 3300 },
		{ zone: "B", startMs: 0, endMs: 500 },
		{ zone: "B", startMs: 100, endMs: 1000 },
		{ zone: "B", startMs: 200, endMs: 400 },
	];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "B", sessions: 3, medianMs: 500 },
		{ zone: "A", sessions: 3, medianMs: 300 },
	]);
});

test("median with even count averages two middle durations and rounds", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 400 },
		{ zone: "A", startMs: 0, endMs: 200 },
		{ zone: "A", startMs: 0, endMs: 201 },
	];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "A", sessions: 4, medianMs: 201 },
	]);
});

test("single session returns its duration as median", () => {
	const sessions = [{ zone: "Z1", startMs: 5000, endMs: 5750 }];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "Z1", sessions: 1, medianMs: 750 },
	]);
});

test("zero length session is valid and yields medianMs 0", () => {
	const sessions = [{ zone: "A", startMs: 1234, endMs: 1234 }];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "A", sessions: 1, medianMs: 0 },
	]);
});

test("end before start and non-finite timestamps are ignored", () => {
	const sessions = [
		{ zone: "A", startMs: 500, endMs: 400 },
		{ zone: "A", startMs: Number.NaN, endMs: 500 },
		{ zone: "A", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ zone: "A", startMs: "0", endMs: 100 },
		{ zone: "A", startMs: 100, endMs: 350 },
		{ zone: "B", startMs: 900, endMs: 100 },
	];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "A", sessions: 1, medianMs: 250 },
	]);
});

test("missing, empty, whitespace, or non-string zone is ignored", () => {
	const sessions = [
		{ startMs: 0, endMs: 100 },
		{ zone: "", startMs: 0, endMs: 100 },
		{ zone: "   ", startMs: 0, endMs: 100 },
		{ zone: 42, startMs: 0, endMs: 100 },
		null,
		"invalid",
		{ zone: " C ", startMs: 10, endMs: 90 },
	];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "C", sessions: 1, medianMs: 80 },
	]);
});

test("ordering by medianMs descending then zone ascending on ties", () => {
	const sessions = [
		{ zone: "C", startMs: 0, endMs: 300 },
		{ zone: "A", startMs: 0, endMs: 300 },
		{ zone: "B", startMs: 0, endMs: 500 },
		{ zone: "D", startMs: 0, endMs: 100 },
		{ zone: "AA", startMs: 0, endMs: 300 },
	];
	assert.deepEqual(zoneMedianSession(sessions), [
		{ zone: "B", sessions: 1, medianMs: 500 },
		{ zone: "A", sessions: 1, medianMs: 300 },
		{ zone: "AA", sessions: 1, medianMs: 300 },
		{ zone: "C", sessions: 1, medianMs: 300 },
		{ zone: "D", sessions: 1, medianMs: 100 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(zoneMedianSession(null), []);
	assert.deepEqual(zoneMedianSession(undefined), []);
	assert.deepEqual(zoneMedianSession({}), []);
	assert.deepEqual(zoneMedianSession("A"), []);
	assert.deepEqual(zoneMedianSession(123), []);
	assert.deepEqual(zoneMedianSession([]), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ zone: "B", startMs: 100, endMs: 500 },
		{ zone: "A", startMs: 200, endMs: 300 },
		{ zone: "B", startMs: 0, endMs: 100 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));
	zoneMedianSession(sessions);
	assert.deepEqual(sessions, snapshot);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		zoneMedianSession([{ zone: "A", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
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
		zoneMedianSession([{ zone: "B", startMs: 0, endMs: 10 }, { zone: "A", startMs: 0, endMs: 10 }, { zone: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
