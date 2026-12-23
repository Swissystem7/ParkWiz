const test = require("node:test");
const assert = require("node:assert/strict");
const { levelDwellAverage } = require("../src/lib/level-dwell-average.js");

test("computes average parking session length per level", () => {
	const sessions = [
		{ level: "B1", startMs: 1000, endMs: 4000 },
		{ level: "B1", startMs: 5000, endMs: 10000 },
		{ level: "P2", startMs: 0, endMs: 60000 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "B1", sessions: 2, averageMs: 4000 },
		{ level: "P2", sessions: 1, averageMs: 60000 },
	]);
});

test("normalises finite numeric levels with String and merges with string equivalents", () => {
	const sessions = [
		{ level: -1, startMs: 0, endMs: 1000 },
		{ level: "-1", startMs: 0, endMs: 3000 },
		{ level: 0, startMs: 100, endMs: 600 },
		{ level: 2, startMs: 0, endMs: 1200 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "-1", sessions: 2, averageMs: 2000 },
		{ level: "0", sessions: 1, averageMs: 500 },
		{ level: "2", sessions: 1, averageMs: 1200 },
	]);
});

test("rounds averageMs to the nearest integer", () => {
	const sessions = [
		// (10 + 11) / 2 = 10.5 -> 11
		{ level: "A", startMs: 0, endMs: 10 },
		{ level: "A", startMs: 0, endMs: 11 },
		// (10 + 10 + 11) / 3 = 10.333... -> 10
		{ level: "B", startMs: 0, endMs: 10 },
		{ level: "B", startMs: 0, endMs: 10 },
		{ level: "B", startMs: 0, endMs: 11 },
		// (10 + 11 + 11) / 3 = 10.666... -> 11
		{ level: "C", startMs: 0, endMs: 10 },
		{ level: "C", startMs: 0, endMs: 11 },
		{ level: "C", startMs: 0, endMs: 11 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "A", sessions: 2, averageMs: 11 },
		{ level: "B", sessions: 3, averageMs: 10 },
		{ level: "C", sessions: 3, averageMs: 11 },
	]);
});

test("includes zero-length sessions where endMs equals startMs", () => {
	const sessions = [
		{ level: "L1", startMs: 5000, endMs: 5000 },
		{ level: "L2", startMs: 1000, endMs: 1000 },
		{ level: "L2", startMs: 1000, endMs: 3000 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "L1", sessions: 1, averageMs: 0 },
		{ level: "L2", sessions: 2, averageMs: 1000 },
	]);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ level: "L1", startMs: 5000, endMs: 4999 },
		{ level: "L1", startMs: 1000, endMs: 2500 },
		{ level: "L2", startMs: 2000, endMs: 1000 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "L1", sessions: 1, averageMs: 1500 },
	]);
});

test("ignores sessions with missing, empty, or invalid levels", () => {
	const sessions = [
		{ startMs: 0, endMs: 1000 },
		{ level: "", startMs: 0, endMs: 1000 },
		{ level: "   ", startMs: 0, endMs: 1000 },
		{ level: null, startMs: 0, endMs: 1000 },
		{ level: undefined, startMs: 0, endMs: 1000 },
		{ level: Number.NaN, startMs: 0, endMs: 1000 },
		{ level: Number.POSITIVE_INFINITY, startMs: 0, endMs: 1000 },
		{ level: true, startMs: 0, endMs: 1000 },
		{ level: {}, startMs: 0, endMs: 1000 },
		{ level: "G", startMs: 100, endMs: 500 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "G", sessions: 1, averageMs: 400 },
	]);
});

test("sorts output levels in ascending order", () => {
	const sessions = [
		{ level: "P3", startMs: 0, endMs: 300 },
		{ level: "B1", startMs: 0, endMs: 100 },
		{ level: "P1", startMs: 0, endMs: 200 },
		{ level: "B2", startMs: 0, endMs: 400 },
	];

	const result = levelDwellAverage(sessions);
	assert.deepStrictEqual(
		result.map((entry) => entry.level),
		["B1", "B2", "P1", "P3"],
	);
});

test("returns empty array for non-array and empty inputs", () => {
	assert.deepStrictEqual(levelDwellAverage([]), []);
	assert.deepStrictEqual(levelDwellAverage(null), []);
	assert.deepStrictEqual(levelDwellAverage(undefined), []);
	assert.deepStrictEqual(levelDwellAverage("B1"), []);
	assert.deepStrictEqual(levelDwellAverage(42), []);
	assert.deepStrictEqual(levelDwellAverage({ level: "B1" }), []);
});

test("ignores non-object entries and sessions with non-finite or non-numeric timestamps", () => {
	const sessions = [
		null,
		undefined,
		"invalid",
		123,
		{ level: "L1", startMs: "0", endMs: 1000 },
		{ level: "L1", startMs: 0, endMs: "1000" },
		{ level: "L1", startMs: Number.NaN, endMs: 1000 },
		{ level: "L1", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ level: "L1", startMs: Number.NEGATIVE_INFINITY, endMs: 0 },
		{ level: "L1", startMs: 200, endMs: 800 },
	];

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "L1", sessions: 1, averageMs: 600 },
	]);
});

test("does not mutate input array or session objects", () => {
	const sessions = Object.freeze([
		Object.freeze({ level: "B2", startMs: 100, endMs: 500 }),
		Object.freeze({ level: "B1", startMs: 200, endMs: 700 }),
	]);

	assert.deepStrictEqual(levelDwellAverage(sessions), [
		{ level: "B1", sessions: 1, averageMs: 500 },
		{ level: "B2", sessions: 1, averageMs: 400 },
	]);
});
