"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelLongestSession } = require("../src/lib/level-longest-session.js");

test("finds longest session per level across multiple sessions", () => {
	const sessions = [
		{ level: "A", startMs: 1000, endMs: 3000 }, // duration 2000
		{ level: "A", startMs: 1000, endMs: 5000 }, // duration 4000 (longest for A)
		{ level: "B", startMs: 2000, endMs: 3000 }, // duration 1000 (longest for B)
		{ level: "B", startMs: 5000, endMs: 5500 }, // duration 500
	];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "A", longestMs: 4000 },
		{ level: "B", longestMs: 1000 },
	]);
});

test("normalises numeric levels to strings", () => {
	const sessions = [
		{ level: 1, startMs: 0, endMs: 1000 },
		{ level: 2, startMs: 0, endMs: 2000 },
		{ level: 1, startMs: 0, endMs: 3000 },
	];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "1", longestMs: 3000 },
		{ level: "2", longestMs: 2000 },
	]);
});

test("handles a single session correctly", () => {
	const sessions = [{ level: "G", startMs: 100, endMs: 600 }];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "G", longestMs: 500 },
	]);
});

test("handles zero length sessions (startMs === endMs)", () => {
	const sessions = [{ level: "0", startMs: 1000, endMs: 1000 }];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "0", longestMs: 0 },
	]);
});

test("ignores sessions where endMs < startMs", () => {
	const sessions = [
		{ level: "1", startMs: 2000, endMs: 1000 }, // invalid
		{ level: "1", startMs: 1000, endMs: 2000 }, // valid
	];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "1", longestMs: 1000 },
	]);
});

test("ignores sessions with missing or invalid level", () => {
	const sessions = [
		{ startMs: 1000, endMs: 2000 }, // missing level
		{ level: "", startMs: 1000, endMs: 2000 }, // empty string level
		{ level: null, startMs: 1000, endMs: 2000 }, // null level
		{ level: undefined, startMs: 1000, endMs: 2000 }, // undefined level
		{ level: NaN, startMs: 1000, endMs: 2000 }, // NaN level
		{ level: "Valid", startMs: 1000, endMs: 3000 }, // valid
	];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "Valid", longestMs: 2000 },
	]);
});

test("sorts by longestMs descending, then level ascending on ties", () => {
	const sessions = [
		{ level: "C", startMs: 0, endMs: 1000 }, // 1000
		{ level: "A", startMs: 0, endMs: 2000 }, // 2000 (longest)
		{ level: "B", startMs: 0, endMs: 2000 }, // 2000 (longest, ties with A)
	];
	const result = levelLongestSession(sessions);
	assert.deepEqual(result, [
		{ level: "A", longestMs: 2000 },
		{ level: "B", longestMs: 2000 },
		{ level: "C", longestMs: 1000 },
	]);
});

test("returns empty array for non-array inputs", () => {
	assert.deepEqual(levelLongestSession(null), []);
	assert.deepEqual(levelLongestSession(undefined), []);
	assert.deepEqual(levelLongestSession({}), []);
	assert.deepEqual(levelLongestSession("sessions"), []);
	assert.deepEqual(levelLongestSession(123), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ level: "1", startMs: 100, endMs: 200 },
		{ level: "2", startMs: 300, endMs: 500 },
	];
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));
	const result = levelLongestSession(sessions);
	assert.deepEqual(sessions, sessionsCopy);
	assert.ok(Array.isArray(result));
});

test("non-object, missing and boolean times are skipped", () => {
	assert.deepEqual(
		levelLongestSession([
			null,
			["1"],
			{ level: "1", startMs: 0 },
			{ level: "1", startMs: true, endMs: 10 },
		]),
		[],
	);
});

test("numeric levels with equal longest sessions sort numerically", () => {
	const rows = levelLongestSession([
		{ level: "10", startMs: 0, endMs: 100 },
		{ level: "2", startMs: 0, endMs: 100 },
		{ level: 3, startMs: 0, endMs: 100 },
	]);
	assert.deepEqual(
		rows.map((r) => r.level),
		["2", "3", "10"],
	);
});
