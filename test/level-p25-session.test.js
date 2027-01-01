"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelP25Session } = require("../src/lib/level-p25-session");

test("p25 per level", () => {
	const sessions = [
		{ level: "A", startMs: 0, endMs: 1000 },
		{ level: "A", startMs: 0, endMs: 2000 },
		{ level: "A", startMs: 0, endMs: 3000 },
		{ level: "A", startMs: 0, endMs: 4000 },
	];
	const res = levelP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, "A");
	assert.equal(res[0].sessions, 4);
	assert.equal(res[0].p25Ms, 1000);
});

test("single session", () => {
	const sessions = [{ level: "B", startMs: 100, endMs: 500 }];
	const res = levelP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, "B");
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 400);
});

test("zero length session", () => {
	const sessions = [{ level: "C", startMs: 100, endMs: 100 }];
	const res = levelP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 0);
});

test("end before start ignored", () => {
	const sessions = [
		{ level: "D", startMs: 500, endMs: 100 },
		{ level: "D", startMs: 0, endMs: 200 },
	];
	const res = levelP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 200);
});

test("missing level ignored", () => {
	const sessions = [
		{ level: "", startMs: 0, endMs: 100 },
		{ startMs: 0, endMs: 100 },
		{ level: "E", startMs: 0, endMs: 300 },
	];
	const res = levelP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, "E");
	assert.equal(res[0].p25Ms, 300);
});

test("nearest-rank index for small counts", () => {
	const sessions = [
		{ level: "F", startMs: 0, endMs: 10 },
		{ level: "F", startMs: 0, endMs: 20 },
		{ level: "F", startMs: 0, endMs: 30 },
	];
	// n = 3, ceil(0.25 * 3) - 1 = ceil(0.75) - 1 = 1 - 1 = 0 -> index 0 (10)
	const res = levelP25Session(sessions);
	assert.equal(res[0].p25Ms, 10);
});

test("ordering and ties", () => {
	const sessions = [
		{ level: "Z", startMs: 0, endMs: 100 },
		{ level: "M", startMs: 0, endMs: 200 },
		{ level: "A", startMs: 0, endMs: 200 },
	];
	// Z: p25=100, M: p25=200, A: p25=200
	// Sorted by p25Ms descending, then level ascending:
	// 1. M (200), 2. A (200), 3. Z (100)
	const res = levelP25Session(sessions);
	assert.equal(res.length, 3);
	assert.equal(res[0].level, "A");
	assert.equal(res[0].p25Ms, 200);
	assert.equal(res[1].level, "M");
	assert.equal(res[1].p25Ms, 200);
	assert.equal(res[2].level, "Z");
	assert.equal(res[2].p25Ms, 100);
});

test("non-array input", () => {
	assert.deepEqual(levelP25Session(null), []);
	assert.deepEqual(levelP25Session(undefined), []);
	assert.deepEqual(levelP25Session({}), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ level: "X", startMs: 0, endMs: 300 },
		{ level: "X", startMs: 0, endMs: 100 },
	];
	const snapshot = JSON.stringify(sessions);
	levelP25Session(sessions);
	assert.equal(JSON.stringify(sessions), snapshot);
});

test("non-object items, blank levels and non-numeric times are skipped", () => {
	assert.deepEqual(
		levelP25Session([null, "L1", { level: "   ", startMs: 0, endMs: 10 }, { level: "L1", startMs: "x", endMs: 10 }]),
		[],
	);
});
