"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotP90Session } = require("../src/lib/spot-p90-session");

test("computes p90 per spot", () => {
	const sessions = [
		{ spotId: "A", startMs: 0, endMs: 1000 },
		{ spotId: "A", startMs: 0, endMs: 2000 },
		{ spotId: "A", startMs: 0, endMs: 3000 },
		{ spotId: "A", startMs: 0, endMs: 4000 },
		{ spotId: "A", startMs: 0, endMs: 5000 },
		{ spotId: "A", startMs: 0, endMs: 6000 },
		{ spotId: "A", startMs: 0, endMs: 7000 },
		{ spotId: "A", startMs: 0, endMs: 8000 },
		{ spotId: "A", startMs: 0, endMs: 9000 },
		{ spotId: "A", startMs: 0, endMs: 10000 },
		{ spotId: "B", startMs: 100, endMs: 600 },
		{ spotId: "B", startMs: 200, endMs: 1200 },
	];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A", sessions: 10, p90Ms: 9000 },
		{ spotId: "B", sessions: 2, p90Ms: 1000 },
	]);
});

test("single session returns its duration as p90Ms", () => {
	const sessions = [{ spotId: "S1", startMs: 1000, endMs: 4500 }];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [{ spotId: "S1", sessions: 1, p90Ms: 3500 }]);
});

test("zero-length session is counted", () => {
	const sessions = [{ spotId: "Z1", startMs: 5000, endMs: 5000 }];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [{ spotId: "Z1", sessions: 1, p90Ms: 0 }]);
});

test("session with end before start is ignored", () => {
	const sessions = [
		{ spotId: "E1", startMs: 5000, endMs: 2000 },
		{ spotId: "E1", startMs: 1000, endMs: 1800 },
		{ spotId: "E2", startMs: 3000, endMs: 1000 },
	];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [{ spotId: "E1", sessions: 1, p90Ms: 800 }]);
});

test("missing, empty, or non-string spotId and invalid entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"invalid",
		{ startMs: 0, endMs: 100 },
		{ spotId: "", startMs: 0, endMs: 100 },
		{ spotId: "   ", startMs: 0, endMs: 100 },
		{ spotId: 42, startMs: 0, endMs: 100 },
		{ spotId: "V1", startMs: Number.NaN, endMs: 100 },
		{ spotId: "V1", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ spotId: "V1", startMs: "0", endMs: 100 },
		{ spotId: "V1", startMs: 0, endMs: "100" },
		{ spotId: "V1", startMs: 100, endMs: 350 },
	];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [{ spotId: "V1", sessions: 1, p90Ms: 250 }]);
});

test("nearest-rank index for small counts", () => {
	const sessions = [
		// n = 2: ceil(1.8) - 1 = 1 -> 200
		{ spotId: "N2", startMs: 0, endMs: 200 },
		{ spotId: "N2", startMs: 0, endMs: 100 },
		// n = 5: ceil(4.5) - 1 = 4 -> 500
		{ spotId: "N5", startMs: 0, endMs: 300 },
		{ spotId: "N5", startMs: 0, endMs: 100 },
		{ spotId: "N5", startMs: 0, endMs: 500 },
		{ spotId: "N5", startMs: 0, endMs: 200 },
		{ spotId: "N5", startMs: 0, endMs: 400 },
		// n = 11: ceil(9.9) - 1 = 9 -> 1000
		{ spotId: "N11", startMs: 0, endMs: 1100 },
		{ spotId: "N11", startMs: 0, endMs: 100 },
		{ spotId: "N11", startMs: 0, endMs: 900 },
		{ spotId: "N11", startMs: 0, endMs: 200 },
		{ spotId: "N11", startMs: 0, endMs: 800 },
		{ spotId: "N11", startMs: 0, endMs: 300 },
		{ spotId: "N11", startMs: 0, endMs: 700 },
		{ spotId: "N11", startMs: 0, endMs: 400 },
		{ spotId: "N11", startMs: 0, endMs: 600 },
		{ spotId: "N11", startMs: 0, endMs: 500 },
		{ spotId: "N11", startMs: 0, endMs: 1000 },
	];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "N11", sessions: 11, p90Ms: 1000 },
		{ spotId: "N5", sessions: 5, p90Ms: 500 },
		{ spotId: "N2", sessions: 2, p90Ms: 200 },
	]);
});

test("orders by p90Ms descending then spotId ascending on ties", () => {
	const sessions = [
		{ spotId: "C", startMs: 0, endMs: 500 },
		{ spotId: "A", startMs: 0, endMs: 500 },
		{ spotId: "B", startMs: 0, endMs: 900 },
		{ spotId: "D", startMs: 0, endMs: 200 },
	];
	const result = spotP90Session(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "B", sessions: 1, p90Ms: 900 },
		{ spotId: "A", sessions: 1, p90Ms: 500 },
		{ spotId: "C", sessions: 1, p90Ms: 500 },
		{ spotId: "D", sessions: 1, p90Ms: 200 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotP90Session(null), []);
	assert.deepStrictEqual(spotP90Session(undefined), []);
	assert.deepStrictEqual(spotP90Session({}), []);
	assert.deepStrictEqual(spotP90Session("A"), []);
	assert.deepStrictEqual(spotP90Session(123), []);
});

test("input array and session objects are not mutated", () => {
	const original = [
		{ spotId: "M1", startMs: 0, endMs: 400 },
		{ spotId: "M1", startMs: 100, endMs: 200 },
		{ spotId: "M2", startMs: 0, endMs: 150 },
	];
	const copy = JSON.parse(JSON.stringify(original));
	spotP90Session(original);
	assert.deepStrictEqual(original, copy);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		spotP90Session([{ spotId: "A", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
		[],
	);
});
