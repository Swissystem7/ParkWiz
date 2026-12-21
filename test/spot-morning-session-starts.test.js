"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotMorningSessionStarts,
} = require("../src/lib/spot-morning-session-starts");

test("counts morning starts per spot", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "A1", startHour: 7, durationMinutes: 30 },
			{ spot: "A1", startHour: 9, durationMinutes: 45 },
			{ spot: "B2", startHour: 8, durationMinutes: 60 },
			{ spot: "B2", startHour: 15, durationMinutes: 20 },
		]),
		[
			{ spot: "A1", starts: 2, totalMinutes: 75 },
			{ spot: "B2", starts: 1, totalMinutes: 60 },
		],
	);
});

test("sums durations for morning starts only", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "A1", startHour: 6, durationMinutes: 10.5 },
			{ spot: "A1", startHour: 11, durationMinutes: 20 },
			{ spot: "A1", startHour: 13, durationMinutes: 100 },
		]),
		[{ spot: "A1", starts: 2, totalMinutes: 30.5 }],
	);
});

test("includes hour 6 and 11 but excludes hours 5 and 12", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "A1", startHour: 5, durationMinutes: 10 },
			{ spot: "A1", startHour: 6, durationMinutes: 10 },
			{ spot: "A1", startHour: 11, durationMinutes: 10 },
			{ spot: "A1", startHour: 12, durationMinutes: 10 },
		]),
		[{ spot: "A1", starts: 2, totalMinutes: 20 }],
	);
});

test("ignores sessions with a negative duration", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "A1", startHour: 8, durationMinutes: -5 },
			{ spot: "A1", startHour: 8, durationMinutes: 15 },
		]),
		[{ spot: "A1", starts: 1, totalMinutes: 15 }],
	);
});

test("ignores sessions with a non-integer start hour", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "A1", startHour: 8.5, durationMinutes: 15 },
			{ spot: "A1", startHour: 8, durationMinutes: 15 },
		]),
		[{ spot: "A1", starts: 1, totalMinutes: 15 }],
	);
});

test("ignores sessions with a missing or empty spot", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ startHour: 8, durationMinutes: 15 },
			{ spot: "", startHour: 8, durationMinutes: 15 },
			{ spot: null, startHour: 8, durationMinutes: 15 },
			{ spot: "A1", startHour: 8, durationMinutes: 15 },
		]),
		[{ spot: "A1", starts: 1, totalMinutes: 15 }],
	);
});

test("normalises numeric spots to strings", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: 2, startHour: 8, durationMinutes: 10 },
			{ spot: "2", startHour: 9, durationMinutes: 5 },
		]),
		[{ spot: "2", starts: 2, totalMinutes: 15 }],
	);
});

test("sorts results by spot ascending", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			{ spot: "Z9", startHour: 7, durationMinutes: 10 },
			{ spot: "A1", startHour: 7, durationMinutes: 10 },
			{ spot: "M5", startHour: 7, durationMinutes: 10 },
		]),
		[
			{ spot: "A1", starts: 1, totalMinutes: 10 },
			{ spot: "M5", starts: 1, totalMinutes: 10 },
			{ spot: "Z9", starts: 1, totalMinutes: 10 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(spotMorningSessionStarts([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(spotMorningSessionStarts(null), []);
	assert.deepStrictEqual(spotMorningSessionStarts(undefined), []);
	assert.deepStrictEqual(spotMorningSessionStarts("sessions"), []);
	assert.deepStrictEqual(spotMorningSessionStarts({}), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: "B2", startHour: 7, durationMinutes: 30 },
		{ spot: "A1", startHour: 8, durationMinutes: 45 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotMorningSessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});


test("non-object session entries are ignored", () => {
	assert.deepStrictEqual(
		spotMorningSessionStarts([
			null,
			undefined,
			"A1",
			8,
			true,
			{ spot: "A1", startHour: 8, durationMinutes: 30 },
		]),
		[{ spot: "A1", starts: 1, totalMinutes: 30 }],
	);
});
