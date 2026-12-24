"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotEveningSessionStarts } = require("../src/lib/spot-evening-session-starts.js");

test("evening starts counted per spot and durations summed", () => {
	const sessions = [
		{ spot: "A1", startHour: 18, durationMinutes: 60 },
		{ spot: "A1", startHour: 20, durationMinutes: 30 },
		{ spot: "B2", startHour: 19, durationMinutes: 45 },
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "A1", starts: 2, totalMinutes: 90 },
		{ spot: "B2", starts: 1, totalMinutes: 45 },
	]);
});

test("boundary hours 18, 17, 21 and 22", () => {
	const sessions = [
		{ spot: "S1", startHour: 17, durationMinutes: 60 }, // ignored (< 18)
		{ spot: "S1", startHour: 18, durationMinutes: 60 }, // included (18)
		{ spot: "S1", startHour: 21, durationMinutes: 60 }, // included (21)
		{ spot: "S1", startHour: 22, durationMinutes: 60 }, // ignored (>= 22)
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "S1", starts: 2, totalMinutes: 120 },
	]);
});

test("negative duration ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: 19, durationMinutes: -10 },
		{ spot: "A1", startHour: 19, durationMinutes: 30 },
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "A1", starts: 1, totalMinutes: 30 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ spot: "A1", startHour: 18.5, durationMinutes: 30 },
		{ spot: "A1", startHour: 19, durationMinutes: 30 },
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "A1", starts: 1, totalMinutes: 30 },
	]);
});

test("missing spot ignored", () => {
	const sessions = [
		{ spot: "", startHour: 19, durationMinutes: 30 },
		{ startHour: 19, durationMinutes: 30 },
		{ spot: "A1", startHour: 19, durationMinutes: 30 },
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "A1", starts: 1, totalMinutes: 30 },
	]);
});

test("sorted by spot", () => {
	const sessions = [
		{ spot: "Z9", startHour: 19, durationMinutes: 10 },
		{ spot: "M1", startHour: 19, durationMinutes: 10 },
		{ spot: "A1", startHour: 19, durationMinutes: 10 },
	];
	const res = spotEveningSessionStarts(sessions);
	assert.deepEqual(res, [
		{ spot: "A1", starts: 1, totalMinutes: 10 },
		{ spot: "M1", starts: 1, totalMinutes: 10 },
		{ spot: "Z9", starts: 1, totalMinutes: 10 },
	]);
});

test("empty input", () => {
	assert.deepEqual(spotEveningSessionStarts([]), []);
});

test("non-array input", () => {
	assert.deepEqual(spotEveningSessionStarts(null), []);
	assert.deepEqual(spotEveningSessionStarts(undefined), []);
	assert.deepEqual(spotEveningSessionStarts("not-an-array"), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ spot: "A1", startHour: 19, durationMinutes: 30 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	spotEveningSessionStarts(sessions);
	assert.deepEqual(sessions, copy);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		18,
		true,
		{ spot: "A1", startHour: 18, durationMinutes: 60 },
	];

	assert.deepEqual(spotEveningSessionStarts(sessions), [
		{ spot: "A1", starts: 1, totalMinutes: 60 },
	]);
});
