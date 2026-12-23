"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneNightSessionStarts } = require("../src/lib/zone-night-session-starts");

test("night starts counted per zone and durations summed", () => {
	const sessions = [
		{ zone: "A", startHour: 23, durationMinutes: 60 },
		{ zone: "A", startHour: 2, durationMinutes: 30 },
		{ zone: "A", startHour: 10, durationMinutes: 45 }, // daytime, ignored
		{ zone: "B", startHour: 22, durationMinutes: 90 },
		{ zone: "B", startHour: 5, durationMinutes: 15 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 90 },
		{ zone: "B", starts: 2, totalMinutes: 105 },
	]);
});

test("boundary hours 22, 21, 5 and 6", () => {
	const sessions = [
		{ zone: "A", startHour: 22, durationMinutes: 10 }, // night (>= 22)
		{ zone: "A", startHour: 21, durationMinutes: 20 }, // daytime (< 22)
		{ zone: "A", startHour: 5, durationMinutes: 30 },  // night (< 6)
		{ zone: "A", startHour: 6, durationMinutes: 40 },  // daytime (>= 6)
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 40 },
	]);
});

test("negative duration ignored", () => {
	const sessions = [
		{ zone: "A", startHour: 23, durationMinutes: -10 },
		{ zone: "A", startHour: 23, durationMinutes: 60 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 60 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ zone: "A", startHour: 22.5, durationMinutes: 60 },
		{ zone: "A", startHour: 23, durationMinutes: 30 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("missing or empty zone ignored", () => {
	const sessions = [
		{ startHour: 23, durationMinutes: 60 },
		{ zone: "", startHour: 23, durationMinutes: 60 },
		{ zone: "   ", startHour: 23, durationMinutes: 60 },
		{ zone: null, startHour: 23, durationMinutes: 60 },
		{ zone: 123, startHour: 23, durationMinutes: 60 },
		{ zone: "A", startHour: 23, durationMinutes: 60 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 60 },
	]);
});

test("sorted by zone ascending", () => {
	const sessions = [
		{ zone: "C", startHour: 23, durationMinutes: 10 },
		{ zone: "A", startHour: 0, durationMinutes: 20 },
		{ zone: "B", startHour: 22, durationMinutes: 30 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 20 },
		{ zone: "B", starts: 1, totalMinutes: 30 },
		{ zone: "C", starts: 1, totalMinutes: 10 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepEqual(zoneNightSessionStarts([]), []);
});

test("non-array input returns empty array and inputs not mutated", () => {
	const sessions = [
		{ zone: "A", startHour: 23, durationMinutes: 60 },
		{ zone: "B", startHour: 2, durationMinutes: 30 },
	];
	const originalSessions = JSON.parse(JSON.stringify(sessions));

	assert.deepEqual(zoneNightSessionStarts(null), []);
	assert.deepEqual(zoneNightSessionStarts(undefined), []);
	assert.deepEqual(zoneNightSessionStarts("not-an-array"), []);
	assert.deepEqual(zoneNightSessionStarts(123), []);
	assert.deepEqual(zoneNightSessionStarts({}), []);

	assert.deepEqual(sessions, originalSessions);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		23,
		true,
		{ zone: "A", startHour: 23, durationMinutes: 60 },
	];

	assert.deepEqual(zoneNightSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 60 },
	]);
});
