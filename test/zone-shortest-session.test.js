"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneShortestSession } = require("../src/lib/zone-shortest-session");

test("shortest per zone: finds minimum session duration per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 100, endMs: 500 },
		{ zone: "A", startMs: 200, endMs: 350 },
		{ zone: "B", startMs: 100, endMs: 250 },
		{ zone: "B", startMs: 300, endMs: 600 },
	];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "A", shortestMs: 150 },
		{ zone: "B", shortestMs: 150 },
	]);
});

test("single session: handles array with one valid session", () => {
	const sessions = [{ zone: "North", startMs: 1000, endMs: 2500 }];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [{ zone: "North", shortestMs: 1500 }]);
});

test("zero length session: handles session where endMs equals startMs", () => {
	const sessions = [{ zone: "ZoneZ", startMs: 500, endMs: 500 }];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [{ zone: "ZoneZ", shortestMs: 0 }]);
});

test("end before start ignored: ignores sessions where endMs < startMs", () => {
	const sessions = [
		{ zone: "A", startMs: 500, endMs: 400 },
		{ zone: "A", startMs: 100, endMs: 300 },
	];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [{ zone: "A", shortestMs: 200 }]);
});

test("missing zone ignored: ignores sessions with missing, null, undefined, or empty zone", () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ zone: null, startMs: 100, endMs: 200 },
		{ zone: undefined, startMs: 100, endMs: 200 },
		{ zone: "", startMs: 100, endMs: 200 },
		{ zone: "   ", startMs: 100, endMs: 200 },
		{ zone: "ValidZone", startMs: 100, endMs: 300 },
	];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [{ zone: "ValidZone", shortestMs: 200 }]);
});

test("ordering and ties: sorts by shortestMs ascending then zone ascending", () => {
	const sessions = [
		{ zone: "Zeta", startMs: 0, endMs: 200 },
		{ zone: "Alpha", startMs: 0, endMs: 100 },
		{ zone: "Beta", startMs: 0, endMs: 100 },
	];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [
		{ zone: "Alpha", shortestMs: 100 },
		{ zone: "Beta", shortestMs: 100 },
		{ zone: "Zeta", shortestMs: 200 },
	]);
});

test("non-array input: returns empty array for non-array inputs", () => {
	assert.deepEqual(zoneShortestSession(null), []);
	assert.deepEqual(zoneShortestSession(undefined), []);
	assert.deepEqual(zoneShortestSession({}), []);
	assert.deepEqual(zoneShortestSession("sessions"), []);
	assert.deepEqual(zoneShortestSession(123), []);
});

test("inputs not mutated: does not mutate input array or session objects", () => {
	const sessions = [
		{ zone: "A", startMs: 10, endMs: 50 },
		{ zone: "B", startMs: 20, endMs: 40 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));
	zoneShortestSession(sessions);
	assert.deepEqual(sessions, snapshot);
});

test("non-finite or non-number timestamps ignored", () => {
	const sessions = [
		{ zone: "A", startMs: "100", endMs: 200 },
		{ zone: "A", startMs: 100, endMs: NaN },
		{ zone: "A", startMs: 100, endMs: Infinity },
		{ zone: "A", startMs: null, endMs: 200 },
		{ zone: "B", startMs: 100, endMs: 300 },
	];
	const result = zoneShortestSession(sessions);
	assert.deepEqual(result, [{ zone: "B", shortestMs: 200 }]);
});

test("non-object sessions are skipped", () => {
	assert.deepEqual(zoneShortestSession([null, 0, "A"]), []);
});
