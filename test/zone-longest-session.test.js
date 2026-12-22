"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneLongestSession } = require("../src/lib/zone-longest-session");

test("longest per zone computes maximum session duration per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 100, endMs: 500 },
		{ zone: "A", startMs: 200, endMs: 800 }, // longest for A: 600
		{ zone: "B", startMs: 100, endMs: 300 }, // longest for B: 200
		{ zone: "B", startMs: 400, endMs: 500 }, // 100
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "A", longestMs: 600 },
		{ zone: "B", longestMs: 200 },
	]);
});

test("single session returns single zone and duration", () => {
	const sessions = [
		{ zone: "Alpha", startMs: 1000, endMs: 2500 },
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "Alpha", longestMs: 1500 },
	]);
});

test("zero length session (endMs === startMs) results in 0 duration", () => {
	const sessions = [
		{ zone: "Z", startMs: 500, endMs: 500 },
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "Z", longestMs: 0 },
	]);
});

test("end before start ignored (endMs < startMs)", () => {
	const sessions = [
		{ zone: "A", startMs: 1000, endMs: 500 },
		{ zone: "B", startMs: 2000, endMs: 1999 },
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, []);
});

test("missing or invalid zone ignored", () => {
	const sessions = [
		{ zone: "", startMs: 100, endMs: 200 },
		{ zone: "   ", startMs: 100, endMs: 200 },
		{ zone: null, startMs: 100, endMs: 200 },
		{ startMs: 100, endMs: 200 },
		{ zone: 123, startMs: 100, endMs: 200 },
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, []);
});

test("ordering and ties: sorted by longestMs descending then zone ascending", () => {
	const sessions = [
		{ zone: "Delta", startMs: 0, endMs: 100 }, // 100
		{ zone: "Beta", startMs: 0, endMs: 300 },  // 300 (tie with Alpha)
		{ zone: "Alpha", startMs: 0, endMs: 300 }, // 300 (tie with Beta)
		{ zone: "Gamma", startMs: 0, endMs: 500 }, // 500
	];
	const result = zoneLongestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "Gamma", longestMs: 500 },
		{ zone: "Alpha", longestMs: 300 },
		{ zone: "Beta", longestMs: 300 },
		{ zone: "Delta", longestMs: 100 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(zoneLongestSession(null), []);
	assert.deepEqual(zoneLongestSession(undefined), []);
	assert.deepEqual(zoneLongestSession({}), []);
	assert.deepEqual(zoneLongestSession("sessions"), []);
	assert.deepEqual(zoneLongestSession(123), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ zone: "A", startMs: 100, endMs: 400 },
		{ zone: "B", startMs: 200, endMs: 500 },
	];
	const sessionsClone = JSON.parse(JSON.stringify(sessions));
	zoneLongestSession(sessions);
	assert.deepEqual(sessions, sessionsClone);
});

test("non-object sessions and sessions without numeric times are skipped", () => {
	assert.deepEqual(
		zoneLongestSession([
			null,
			"A",
			{ zone: "A", startMs: "0", endMs: 10 },
			{ zone: "A", startMs: 0, endMs: Number.NaN },
		]),
		[],
	);
});
