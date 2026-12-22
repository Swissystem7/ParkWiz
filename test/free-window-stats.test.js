"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { freeWindowStats } = require("../src/lib/free-window-stats");

test("1. single window", () => {
	const events = [
		{ spotId: "A1", state: "free", at: 1000 },
		{ spotId: "A1", state: "occupied", at: 4000 },
	];
	const stats = freeWindowStats(events);
	assert.deepEqual(stats, [
		{ spotId: "A1", windows: 1, averageFreeMs: 3000, maxFreeMs: 3000 },
	]);
});

test("2. several spots sorted by spotId", () => {
	const events = [
		{ spotId: "B2", state: "free", at: 0 },
		{ spotId: "B2", state: "occupied", at: 1000 },
		{ spotId: "A1", state: "free", at: 100 },
		{ spotId: "A1", state: "occupied", at: 600 },
	];
	const stats = freeWindowStats(events);
	assert.deepEqual(stats, [
		{ spotId: "A1", windows: 1, averageFreeMs: 500, maxFreeMs: 500 },
		{ spotId: "B2", windows: 1, averageFreeMs: 1000, maxFreeMs: 1000 },
	]);
});

test("3. average rounding", () => {
	const events = [
		{ spotId: "A1", state: "free", at: 0 },
		{ spotId: "A1", state: "occupied", at: 333 },
		{ spotId: "A1", state: "free", at: 1000 },
		{ spotId: "A1", state: "occupied", at: 1334 },
	];
	const stats = freeWindowStats(events);
	// Windows: 333 and 334. Total: 667. Avg: 333.5 -> rounds to 334.
	assert.deepEqual(stats, [
		{ spotId: "A1", windows: 2, averageFreeMs: 334, maxFreeMs: 334 },
	]);
});

test("4. max window calculation with multiple windows", () => {
	const events = [
		{ spotId: "A1", state: "free", at: 0 },
		{ spotId: "A1", state: "occupied", at: 1000 },
		{ spotId: "A1", state: "free", at: 2000 },
		{ spotId: "A1", state: "occupied", at: 5000 },
	];
	const stats = freeWindowStats(events);
	assert.deepEqual(stats, [
		{ spotId: "A1", windows: 2, averageFreeMs: 2000, maxFreeMs: 3000 },
	]);
});

test("5. open window or unmatched state ignored", () => {
	const events = [
		{ spotId: "A1", state: "free", at: 1000 },
		{ spotId: "A1", state: "free", at: 2000 }, // consecutive free, first overwritten or ignored
		{ spotId: "B1", state: "free", at: 500 },
		// B1 has no occupied event, should be ignored
	];
	const stats = freeWindowStats(events);
	// A1: first free at 1000, next occupied missing? Wait, let's see:
	// evs for A1: free@1000, free@2000. Second free sets currentFreeAt to 2000. Then no occupied. So 0 complete windows for A1.
	assert.deepEqual(stats, []);
});

test("6. malformed events ignored", () => {
	const events = [
		null,
		{},
		{ spotId: "A1", state: "unknown", at: 1000 },
		{ spotId: "", state: "free", at: 1000 },
		{ spotId: "A1", state: "free", at: "not-a-number" },
		{ spotId: "A1", state: "free", at: 1000 },
		{ spotId: "A1", state: "occupied", at: 2000 },
	];
	const stats = freeWindowStats(events);
	assert.deepEqual(stats, [
		{ spotId: "A1", windows: 1, averageFreeMs: 1000, maxFreeMs: 1000 },
	]);
});

test("7. non-array input returns empty array", () => {
	assert.deepEqual(freeWindowStats(null), []);
	assert.deepEqual(freeWindowStats(undefined), []);
	assert.deepEqual(freeWindowStats({}), []);
	assert.deepEqual(freeWindowStats("string"), []);
});

test("8. inputs are not mutated", () => {
	const events = [
		{ spotId: "B2", state: "free", at: 2000 },
		{ spotId: "B2", state: "occupied", at: 3000 },
		{ spotId: "A1", state: "free", at: 1000 },
		{ spotId: "A1", state: "occupied", at: 1500 },
	];
	const clone = JSON.parse(JSON.stringify(events));
	freeWindowStats(events);
	assert.deepEqual(events, clone);
});
