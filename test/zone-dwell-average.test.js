const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneDwellAverage } = require("../src/lib/zone-dwell-average");

test("computes average parking session length per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 1000, endMs: 4000 },
		{ zone: "A", startMs: 2000, endMs: 7000 },
		{ zone: "B", startMs: 0, endMs: 60000 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "A", sessions: 2, averageMs: 4000 },
		{ zone: "B", sessions: 1, averageMs: 60000 },
	]);
});

test("rounds averageMs to the nearest integer", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 1 },
		{ zone: "A", startMs: 0, endMs: 2 },
		{ zone: "A", startMs: 0, endMs: 2 },
		{ zone: "B", startMs: 0, endMs: 1 },
		{ zone: "B", startMs: 0, endMs: 1 },
		{ zone: "B", startMs: 0, endMs: 2 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "A", sessions: 3, averageMs: 2 }, // 5 / 3 = 1.666... -> 2
		{ zone: "B", sessions: 3, averageMs: 1 }, // 4 / 3 = 1.333... -> 1
	]);
});

test("counts zero-length sessions where endMs equals startMs", () => {
	const sessions = [
		{ zone: "Z1", startMs: 5000, endMs: 5000 },
		{ zone: "Z2", startMs: 1000, endMs: 1000 },
		{ zone: "Z2", startMs: 1000, endMs: 3000 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "Z1", sessions: 1, averageMs: 0 },
		{ zone: "Z2", sessions: 2, averageMs: 1000 },
	]);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ zone: "A", startMs: 5000, endMs: 4000 },
		{ zone: "A", startMs: 1000, endMs: 3000 },
		{ zone: "B", startMs: 2000, endMs: 1000 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "A", sessions: 1, averageMs: 2000 },
	]);
});

test("ignores sessions with missing, empty, or non-string zone", () => {
	const sessions = [
		{ startMs: 0, endMs: 1000 },
		{ zone: "", startMs: 0, endMs: 1000 },
		{ zone: "   ", startMs: 0, endMs: 1000 },
		{ zone: null, startMs: 0, endMs: 1000 },
		{ zone: 123, startMs: 0, endMs: 1000 },
		{ zone: "C", startMs: 100, endMs: 600 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "C", sessions: 1, averageMs: 500 },
	]);
});

test("ignores non-object entries and non-finite or non-numeric timestamps", () => {
	const sessions = [
		null,
		undefined,
		"invalid",
		42,
		{ zone: "A", startMs: Number.NaN, endMs: 1000 },
		{ zone: "A", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ zone: "A", startMs: Number.NEGATIVE_INFINITY, endMs: 0 },
		{ zone: "A", startMs: "0", endMs: "1000" },
		{ zone: "A", startMs: 100, endMs: 400 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "A", sessions: 1, averageMs: 300 },
	]);
});

test("returns results sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Zone-C", startMs: 0, endMs: 300 },
		{ zone: "Zone-A", startMs: 0, endMs: 100 },
		{ zone: "Zone-B", startMs: 0, endMs: 200 },
	];

	assert.deepEqual(zoneDwellAverage(sessions), [
		{ zone: "Zone-A", sessions: 1, averageMs: 100 },
		{ zone: "Zone-B", sessions: 1, averageMs: 200 },
		{ zone: "Zone-C", sessions: 1, averageMs: 300 },
	]);
});

test("returns an empty array for non-array input and empty array", () => {
	for (const input of [null, undefined, "sessions", 123, {}, true, []]) {
		assert.deepEqual(zoneDwellAverage(input), []);
	}
});

test("does not mutate the input array or session objects", () => {
	const sessions = [
		{ zone: "B", startMs: 1000, endMs: 4000 },
		{ zone: "A", startMs: 500, endMs: 1500 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	zoneDwellAverage(sessions);

	assert.deepEqual(sessions, snapshot);
});
