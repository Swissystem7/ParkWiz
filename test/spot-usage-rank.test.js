"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotUsageRank } = require("../src/lib/spot-usage-rank");

test("counts completed sessions per spot", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: 100 },
		{ spotId: "A1", state: "free", at: 200 },
		{ spotId: "A1", state: "occupied", at: 300 },
		{ spotId: "A1", state: "free", at: 400 },
		{ spotId: "B2", state: "occupied", at: 150 },
		{ spotId: "B2", state: "free", at: 250 },
	];
	const result = spotUsageRank(events);
	assert.deepEqual(result, [
		{ spotId: "A1", sessions: 2, rank: 1 },
		{ spotId: "B2", sessions: 1, rank: 2 },
	]);
});

test("sorts by sessions descending then spotId ascending", () => {
	const events = [
		{ spotId: "Z9", state: "occupied", at: 1 },
		{ spotId: "Z9", state: "free", at: 2 },
		{ spotId: "A1", state: "occupied", at: 1 },
		{ spotId: "A1", state: "free", at: 2 },
		{ spotId: "M5", state: "occupied", at: 1 },
		{ spotId: "M5", state: "free", at: 2 },
	];
	const result = spotUsageRank(events);
	assert.deepEqual(result, [
		{ spotId: "A1", sessions: 1, rank: 1 },
		{ spotId: "M5", sessions: 1, rank: 1 },
		{ spotId: "Z9", sessions: 1, rank: 1 },
	]);
});

test("competition ranking with ties shares rank (1, 2, 2, 4)", () => {
	const events = [
		{ spotId: "S1", state: "occupied", at: 1 },
		{ spotId: "S1", state: "free", at: 2 },
		{ spotId: "S1", state: "occupied", at: 3 },
		{ spotId: "S1", state: "free", at: 4 },
		{ spotId: "S1", state: "occupied", at: 5 },
		{ spotId: "S1", state: "free", at: 6 }, // 3 sessions
		{ spotId: "S2", state: "occupied", at: 1 },
		{ spotId: "S2", state: "free", at: 2 },
		{ spotId: "S2", state: "occupied", at: 3 },
		{ spotId: "S2", state: "free", at: 4 }, // 2 sessions
		{ spotId: "S3", state: "occupied", at: 1 },
		{ spotId: "S3", state: "free", at: 2 },
		{ spotId: "S3", state: "occupied", at: 3 },
		{ spotId: "S3", state: "free", at: 4 }, // 2 sessions
		{ spotId: "S4", state: "occupied", at: 1 },
		{ spotId: "S4", state: "free", at: 2 }, // 1 session
	];
	const result = spotUsageRank(events);
	assert.deepEqual(result, [
		{ spotId: "S1", sessions: 3, rank: 1 },
		{ spotId: "S2", sessions: 2, rank: 2 },
		{ spotId: "S3", sessions: 2, rank: 2 },
		{ spotId: "S4", sessions: 1, rank: 4 },
	]);
});

test("respects opts.limit positive integer", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: 1 },
		{ spotId: "A1", state: "free", at: 2 },
		{ spotId: "B2", state: "occupied", at: 1 },
		{ spotId: "B2", state: "free", at: 2 },
		{ spotId: "C3", state: "occupied", at: 1 },
		{ spotId: "C3", state: "free", at: 2 },
	];
	const result = spotUsageRank(events, { limit: 2 });
	assert.deepEqual(result, [
		{ spotId: "A1", sessions: 1, rank: 1 },
		{ spotId: "B2", sessions: 1, rank: 1 },
	]);
});

test("unfinished session is not counted", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: 1 },
		{ spotId: "A1", state: "free", at: 2 },
		{ spotId: "A1", state: "occupied", at: 3 }, // unfinished
	];
	const result = spotUsageRank(events);
	assert.deepEqual(result, [
		{ spotId: "A1", sessions: 1, rank: 1 },
	]);
});

test("ignores malformed events", () => {
	const events = [
		null,
		undefined,
		"not-an-object",
		{ spotId: "", state: "occupied" },
		{ state: "occupied" },
		{ spotId: "A1", state: "unknown" },
		{ spotId: "A1", state: "occupied", at: 1 },
		{ spotId: "A1", state: "free", at: 2 },
	];
	const result = spotUsageRank(events);
	assert.deepEqual(result, [
		{ spotId: "A1", sessions: 1, rank: 1 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(spotUsageRank(null), []);
	assert.deepEqual(spotUsageRank(undefined), []);
	assert.deepEqual(spotUsageRank({}), []);
	assert.deepEqual(spotUsageRank("string"), []);
});

test("does not mutate input events array or objects", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: 1 },
		{ spotId: "A1", state: "free", at: 2 },
	];
	const eventsClone = JSON.parse(JSON.stringify(events));
	spotUsageRank(events);
	assert.deepEqual(events, eventsClone);
});
