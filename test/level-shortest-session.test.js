"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	levelShortestSession,
} = require("../src/lib/level-shortest-session.js");

test("finds the shortest completed parking session per level", () => {
	const sessions = [
		{ level: "A", startMs: 1000, endMs: 5000 },
		{ level: "A", startMs: 2000, endMs: 3500 },
		{ level: "B", startMs: 1000, endMs: 2000 },
		{ level: "B", startMs: 5000, endMs: 8000 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [
		{ level: "B", shortestMs: 1000 },
		{ level: "A", shortestMs: 1500 },
	]);
});

test("normalises numeric levels to strings", () => {
	const sessions = [
		{ level: 1, startMs: 0, endMs: 2000 },
		{ level: 1, startMs: 1000, endMs: 1500 },
		{ level: 2, startMs: 0, endMs: 3000 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [
		{ level: "1", shortestMs: 500 },
		{ level: "2", shortestMs: 3000 },
	]);
});

test("handles single session correctly", () => {
	const sessions = [{ level: "G", startMs: 100, endMs: 500 }];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [{ level: "G", shortestMs: 400 }]);
});

test("handles zero length session correctly (endMs === startMs)", () => {
	const sessions = [
		{ level: "P1", startMs: 1000, endMs: 1000 },
		{ level: "P1", startMs: 1000, endMs: 2000 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [{ level: "P1", shortestMs: 0 }]);
});

test("ignores sessions where end before start (endMs < startMs)", () => {
	const sessions = [
		{ level: "P2", startMs: 5000, endMs: 2000 },
		{ level: "P2", startMs: 1000, endMs: 3000 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [{ level: "P2", shortestMs: 2000 }]);
});

test("ignores sessions with missing or invalid level", () => {
	const sessions = [
		{ startMs: 0, endMs: 1000 },
		{ level: "", startMs: 0, endMs: 1000 },
		{ level: null, startMs: 0, endMs: 1000 },
		{ level: undefined, startMs: 0, endMs: 1000 },
		{ level: NaN, startMs: 0, endMs: 1000 },
		{ level: {}, startMs: 0, endMs: 1000 },
		{ level: "C", startMs: 0, endMs: 1000 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [{ level: "C", shortestMs: 1000 }]);
});

test("sorts by shortestMs ascending then level ascending (with ties in shortestMs)", () => {
	const sessions = [
		{ level: "Z", startMs: 0, endMs: 1000 },
		{ level: "M", startMs: 0, endMs: 1000 },
		{ level: "A", startMs: 0, endMs: 500 },
	];

	const result = levelShortestSession(sessions);

	assert.deepStrictEqual(result, [
		{ level: "A", shortestMs: 500 },
		{ level: "M", shortestMs: 1000 },
		{ level: "Z", shortestMs: 1000 },
	]);
});

test("returns empty array for non-array inputs", () => {
	assert.deepStrictEqual(levelShortestSession(null), []);
	assert.deepStrictEqual(levelShortestSession(undefined), []);
	assert.deepStrictEqual(levelShortestSession({}), []);
	assert.deepStrictEqual(levelShortestSession("sessions"), []);
	assert.deepStrictEqual(levelShortestSession(123), []);
});

test("does not mutate input sessions array or session objects", () => {
	const sessions = [
		{ level: "B", startMs: 100, endMs: 300 },
		{ level: "A", startMs: 200, endMs: 400 },
	];
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));

	levelShortestSession(sessions);

	assert.deepStrictEqual(sessions, sessionsCopy);
});

test("non-object and array sessions are skipped", () => {
	assert.deepEqual(levelShortestSession([null, "1", ["1", 0, 10]]), []);
});
