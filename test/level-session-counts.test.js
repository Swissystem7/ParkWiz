"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelSessionCounts } = require("../src/lib/level-session-counts.js");

test("counts valid sessions per level correctly", () => {
	const sessions = [
		{ level: "P1", startMs: 1000, endMs: 2000 },
		{ level: "P1", startMs: 1500, endMs: 2500 },
		{ level: "P2", startMs: 1000, endMs: 3000 },
	];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [
		{ level: "P1", sessions: 2 },
		{ level: "P2", sessions: 1 },
	]);
});

test("normalises numeric levels to strings", () => {
	const sessions = [
		{ level: 1, startMs: 1000, endMs: 2000 },
		{ level: 1, startMs: 2000, endMs: 3000 },
		{ level: 0, startMs: 1000, endMs: 1500 },
		{ level: -1, startMs: 1000, endMs: 2000 },
	];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [
		{ level: "1", sessions: 2 },
		{ level: "-1", sessions: 1 },
		{ level: "0", sessions: 1 },
	]);
});

test("counts zero-length sessions where endMs equals startMs", () => {
	const sessions = [{ level: "P1", startMs: 1000, endMs: 1000 }];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [{ level: "P1", sessions: 1 }]);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ level: "P1", startMs: 2000, endMs: 1000 },
		{ level: "P1", startMs: 1000, endMs: 2000 },
	];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [{ level: "P1", sessions: 1 }]);
});

test("ignores sessions with missing or invalid level", () => {
	const sessions = [
		{ level: "", startMs: 1000, endMs: 2000 },
		{ level: null, startMs: 1000, endMs: 2000 },
		{ level: undefined, startMs: 1000, endMs: 2000 },
		{ level: NaN, startMs: 1000, endMs: 2000 },
		{ level: Infinity, startMs: 1000, endMs: 2000 },
		{ level: {}, startMs: 1000, endMs: 2000 },
		{ startMs: 1000, endMs: 2000 },
		{ level: "Valid", startMs: 1000, endMs: 2000 },
	];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [{ level: "Valid", sessions: 1 }]);
});

test("sorts by sessions descending then level ascending in ties", () => {
	const sessions = [
		{ level: "B", startMs: 1000, endMs: 2000 },
		{ level: "A", startMs: 1000, endMs: 2000 },
		{ level: "A", startMs: 1000, endMs: 2000 },
		{ level: "C", startMs: 1000, endMs: 2000 },
		{ level: "C", startMs: 1000, endMs: 2000 },
		{ level: "C", startMs: 1000, endMs: 2000 },
	];
	const result = levelSessionCounts(sessions);
	assert.deepStrictEqual(result, [
		{ level: "C", sessions: 3 },
		{ level: "A", sessions: 2 },
		{ level: "B", sessions: 1 },
	]);
});

test("returns empty array for non-array inputs", () => {
	assert.deepStrictEqual(levelSessionCounts(null), []);
	assert.deepStrictEqual(levelSessionCounts(undefined), []);
	assert.deepStrictEqual(levelSessionCounts({}), []);
	assert.deepStrictEqual(levelSessionCounts("sessions"), []);
	assert.deepStrictEqual(levelSessionCounts(123), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ level: "P1", startMs: 1000, endMs: 2000 },
		{ level: "P2", startMs: 1500, endMs: 2500 },
	];
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));
	levelSessionCounts(sessions);
	assert.deepStrictEqual(sessions, sessionsCopy);
});

test("non-object and array sessions are skipped", () => {
	assert.deepEqual(levelSessionCounts([null, "1", ["1", 0, 10]]), []);
});
