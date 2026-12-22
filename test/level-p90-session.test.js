"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelP90Session } = require("../src/lib/level-p90-session");

test("computes p90 per level", () => {
	const sessions = [
		// Level B: 10 durations [100..1000] -> ceil(0.9 * 10) - 1 = 8 -> 900
		...Array.from({ length: 10 }, (_, i) => ({
			level: "B",
			startMs: 1000,
			endMs: 1000 + (i + 1) * 100,
		})),
		// Level A: 10 durations [50..500] -> index 8 -> 450
		...Array.from({ length: 10 }, (_, i) => ({
			level: "A",
			startMs: 2000,
			endMs: 2000 + (i + 1) * 50,
		})),
	];

	assert.deepEqual(levelP90Session(sessions), [
		{ level: "B", sessions: 10, p90Ms: 900 },
		{ level: "A", sessions: 10, p90Ms: 450 },
	]);
});

test("normalises numeric levels to strings and merges with matching string levels", () => {
	const sessions = [
		{ level: 1, startMs: 0, endMs: 100 },
		{ level: "1", startMs: 0, endMs: 300 },
		{ level: 0, startMs: 10, endMs: 60 },
		{ level: -2, startMs: 0, endMs: 200 },
	];

	assert.deepEqual(levelP90Session(sessions), [
		{ level: "1", sessions: 2, p90Ms: 300 },
		{ level: "-2", sessions: 1, p90Ms: 200 },
		{ level: "0", sessions: 1, p90Ms: 50 },
	]);
});

test("handles a single session including zero duration", () => {
	assert.deepEqual(
		levelP90Session([{ level: "P1", startMs: 500, endMs: 500 }]),
		[{ level: "P1", sessions: 1, p90Ms: 0 }],
	);

	assert.deepEqual(
		levelP90Session([{ level: "P2", startMs: 100, endMs: 350 }]),
		[{ level: "P2", sessions: 1, p90Ms: 250 }],
	);
});

test("ignores sessions where endMs is before startMs or timestamps are invalid", () => {
	const sessions = [
		{ level: "A", startMs: 500, endMs: 400 },
		{ level: "A", startMs: Number.NaN, endMs: 400 },
		{ level: "A", startMs: 100, endMs: Number.POSITIVE_INFINITY },
		{ level: "A", startMs: "100", endMs: 200 },
		{ level: "A", startMs: 100, endMs: null },
		null,
		undefined,
		"invalid",
		{ level: "A", startMs: 100, endMs: 250 },
	];

	assert.deepEqual(levelP90Session(sessions), [
		{ level: "A", sessions: 1, p90Ms: 150 },
	]);
});

test("ignores sessions with missing or invalid level", () => {
	const sessions = [
		{ startMs: 0, endMs: 100 },
		{ level: "", startMs: 0, endMs: 100 },
		{ level: "   ", startMs: 0, endMs: 100 },
		{ level: null, startMs: 0, endMs: 100 },
		{ level: Number.NaN, startMs: 0, endMs: 100 },
		{ level: Number.POSITIVE_INFINITY, startMs: 0, endMs: 100 },
		{ level: true, startMs: 0, endMs: 100 },
		{ level: "G", startMs: 0, endMs: 120 },
	];

	assert.deepEqual(levelP90Session(sessions), [
		{ level: "G", sessions: 1, p90Ms: 120 },
	]);
});

test("uses nearest-rank index ceil(0.9 * n) - 1 for small counts", () => {
	// n = 2 -> ceil(1.8) - 1 = 1 (max)
	assert.deepEqual(
		levelP90Session([
			{ level: "L2", startMs: 0, endMs: 500 },
			{ level: "L2", startMs: 0, endMs: 100 },
		]),
		[{ level: "L2", sessions: 2, p90Ms: 500 }],
	);

	// n = 5 -> ceil(4.5) - 1 = 4 (5th element)
	assert.deepEqual(
		levelP90Session([
			{ level: "L5", startMs: 0, endMs: 40 },
			{ level: "L5", startMs: 0, endMs: 10 },
			{ level: "L5", startMs: 0, endMs: 50 },
			{ level: "L5", startMs: 0, endMs: 30 },
			{ level: "L5", startMs: 0, endMs: 20 },
		]),
		[{ level: "L5", sessions: 5, p90Ms: 50 }],
	);

	// n = 11 -> ceil(9.9) - 1 = 9 (10th smallest out of 11)
	const eleven = [110, 10, 90, 30, 70, 50, 100, 20, 80, 40, 60].map((d) => ({
		level: "L11",
		startMs: 0,
		endMs: d,
	}));
	assert.deepEqual(levelP90Session(eleven), [
		{ level: "L11", sessions: 11, p90Ms: 100 },
	]);
});

test("sorts by p90Ms descending then level ascending on ties", () => {
	const sessions = [
		{ level: "C", startMs: 0, endMs: 200 },
		{ level: "A", startMs: 0, endMs: 200 },
		{ level: "B", startMs: 0, endMs: 500 },
		{ level: "D", startMs: 0, endMs: 100 },
		{ level: "B2", startMs: 0, endMs: 200 },
	];

	assert.deepEqual(levelP90Session(sessions), [
		{ level: "B", sessions: 1, p90Ms: 500 },
		{ level: "A", sessions: 1, p90Ms: 200 },
		{ level: "B2", sessions: 1, p90Ms: 200 },
		{ level: "C", sessions: 1, p90Ms: 200 },
		{ level: "D", sessions: 1, p90Ms: 100 },
	]);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(levelP90Session(null), []);
	assert.deepEqual(levelP90Session(undefined), []);
	assert.deepEqual(levelP90Session({}), []);
	assert.deepEqual(levelP90Session("sessions"), []);
	assert.deepEqual(levelP90Session(42), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ level: "B", startMs: 0, endMs: 300 },
		{ level: "A", startMs: 10, endMs: 110 },
		{ level: "B", startMs: 0, endMs: 100 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	levelP90Session(sessions);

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
		levelP90Session([{ level: "B", startMs: 0, endMs: 10 }, { level: "A", startMs: 0, endMs: 10 }, { level: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
