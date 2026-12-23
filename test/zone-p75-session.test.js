"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { zoneP75Session } = require("../src/lib/zone-p75-session");

test("p75 per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 200 },
		{ zone: "A", startMs: 0, endMs: 300 },
		{ zone: "A", startMs: 0, endMs: 400 },
		{ zone: "B", startMs: 0, endMs: 1000 },
	];
	const result = zoneP75Session(sessions);
	// For A: [100, 200, 300, 400], n = 4. ceil(0.75 * 4) - 1 = 3 - 1 = index 2 (300).
	// Sorted by p75Ms descending, then zone ascending: B (1000) comes before A (300).
	assert.deepStrictEqual(result, [
		{ zone: "B", sessions: 1, p75Ms: 1000 },
		{ zone: "A", sessions: 4, p75Ms: 300 },
	]);
});

test("single session", () => {
	const sessions = [{ zone: "Z", startMs: 1000, endMs: 2500 }];
	const result = zoneP75Session(sessions);
	assert.deepStrictEqual(result, [{ zone: "Z", sessions: 1, p75Ms: 1500 }]);
});

test("zero length session", () => {
	const sessions = [{ zone: "A", startMs: 1000, endMs: 1000 }];
	const result = zoneP75Session(sessions);
	assert.deepStrictEqual(result, [{ zone: "A", sessions: 1, p75Ms: 0 }]);
});

test("end before start ignored", () => {
	const sessions = [
		{ zone: "A", startMs: 2000, endMs: 1000 },
		{ zone: "A", startMs: 1000, endMs: 2000 },
	];
	const result = zoneP75Session(sessions);
	assert.deepStrictEqual(result, [{ zone: "A", sessions: 1, p75Ms: 1000 }]);
});

test("missing zone ignored", () => {
	const sessions = [
		{ startMs: 0, endMs: 1000 },
		{ zone: "", startMs: 0, endMs: 1000 },
		{ zone: "   ", startMs: 0, endMs: 1000 },
		{ zone: null, startMs: 0, endMs: 1000 },
		{ zone: "A", startMs: 0, endMs: 500 },
	];
	const result = zoneP75Session(sessions);
	assert.deepStrictEqual(result, [{ zone: "A", sessions: 1, p75Ms: 500 }]);
});

test("nearest-rank index for small counts", () => {
	// n = 3: ceil(0.75 * 3) - 1 = ceil(2.25) - 1 = 3 - 1 = index 2 (largest element).
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 10 },
		{ zone: "A", startMs: 0, endMs: 20 },
		{ zone: "A", startMs: 0, endMs: 30 },
	];
	const result = zoneP75Session(sessions);
	assert.deepStrictEqual(result, [{ zone: "A", sessions: 3, p75Ms: 30 }]);
});

test("ordering and ties", () => {
	const sessions = [
		{ zone: "B", startMs: 0, endMs: 500 },
		{ zone: "A", startMs: 0, endMs: 500 },
		{ zone: "C", startMs: 0, endMs: 1000 },
	];
	const result = zoneP75Session(sessions);
	// C: p75Ms = 1000
	// A and B: p75Ms = 500. Tied p75Ms sorted by zone ascending: A then B.
	assert.deepStrictEqual(result, [
		{ zone: "C", sessions: 1, p75Ms: 1000 },
		{ zone: "A", sessions: 1, p75Ms: 500 },
		{ zone: "B", sessions: 1, p75Ms: 500 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(zoneP75Session(null), []);
	assert.deepStrictEqual(zoneP75Session(undefined), []);
	assert.deepStrictEqual(zoneP75Session({}), []);
	assert.deepStrictEqual(zoneP75Session("string"), []);
	assert.deepStrictEqual(zoneP75Session(123), []);
});

test("inputs not mutated", () => {
	const original = [
		{ zone: "A", startMs: 0, endMs: 200 },
		{ zone: "A", startMs: 0, endMs: 100 },
	];
	const copy = JSON.parse(JSON.stringify(original));
	zoneP75Session(original);
	assert.deepStrictEqual(original, copy);
});

test("non-object sessions are skipped", () => {
	assert.deepEqual(zoneP75Session([null, 0, "A"]), []);
});
