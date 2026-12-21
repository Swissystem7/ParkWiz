"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelNightSessionStarts,
} = require("../src/lib/level-night-session-starts");

test("night starts counted per level", () => {
	const sessions = [
		{ level: "A", startHour: 22, durationMinutes: 30 },
		{ level: "A", startHour: 23, durationMinutes: 45 },
		{ level: "A", startHour: 12, durationMinutes: 60 },
		{ level: "B", startHour: 0, durationMinutes: 20 },
		{ level: "B", startHour: 10, durationMinutes: 20 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 2, totalMinutes: 75 },
		{ level: "B", starts: 1, totalMinutes: 20 },
	]);
});

test("durations summed for night starts only", () => {
	const sessions = [
		{ level: "L1", startHour: 5, durationMinutes: 15 },
		{ level: "L1", startHour: 3, durationMinutes: 25 },
		{ level: "L1", startHour: 14, durationMinutes: 100 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "L1", starts: 2, totalMinutes: 40 },
	]);
});

test("boundary hours 22 and 5 are night, 21 and 6 are not", () => {
	const sessions = [
		{ level: "A", startHour: 22, durationMinutes: 10 },
		{ level: "A", startHour: 21, durationMinutes: 10 },
		{ level: "A", startHour: 5, durationMinutes: 10 },
		{ level: "A", startHour: 6, durationMinutes: 10 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 2, totalMinutes: 20 },
	]);
});

test("negative duration ignored", () => {
	const sessions = [
		{ level: "A", startHour: 23, durationMinutes: -10 },
		{ level: "A", startHour: 23, durationMinutes: 30 },
		{ level: "B", startHour: 1, durationMinutes: -5 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ level: "A", startHour: 22.5, durationMinutes: 30 },
		{ level: "A", startHour: "23", durationMinutes: 30 },
		{ level: "A", startHour: Number.NaN, durationMinutes: 30 },
		{ level: "A", startHour: 24, durationMinutes: 30 },
		{ level: "A", startHour: -1, durationMinutes: 30 },
		{ level: "A", startHour: 0, durationMinutes: 30 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("missing level ignored", () => {
	const sessions = [
		{ startHour: 23, durationMinutes: 30 },
		{ level: "", startHour: 23, durationMinutes: 30 },
		{ level: "   ", startHour: 23, durationMinutes: 30 },
		{ level: null, startHour: 23, durationMinutes: 30 },
		{ level: Number.NaN, startHour: 23, durationMinutes: 30 },
		{ level: "A", startHour: 23, durationMinutes: 30 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("numeric levels normalised with String and sorted by level", () => {
	const sessions = [
		{ level: "Z", startHour: 22, durationMinutes: 10 },
		{ level: 2, startHour: 2, durationMinutes: 10 },
		{ level: "A", startHour: 4, durationMinutes: 10 },
		{ level: "2", startHour: 3, durationMinutes: 5 },
		{ level: "Z", startHour: 9, durationMinutes: 10 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "2", starts: 2, totalMinutes: 15 },
		{ level: "A", starts: 1, totalMinutes: 10 },
		{ level: "Z", starts: 1, totalMinutes: 10 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelNightSessionStarts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelNightSessionStarts(null), []);
	assert.deepStrictEqual(levelNightSessionStarts(undefined), []);
	assert.deepStrictEqual(levelNightSessionStarts("A"), []);
	assert.deepStrictEqual(levelNightSessionStarts(42), []);
	assert.deepStrictEqual(levelNightSessionStarts({}), []);
	assert.deepStrictEqual(levelNightSessionStarts(true), []);
});

test("invalid sessions ignored and zero duration counted", () => {
	const sessions = [
		null,
		undefined,
		"bad",
		42,
		{ level: "A", startHour: 23 },
		{ level: "A", startHour: 23, durationMinutes: "30" },
		{
			level: "A",
			startHour: 23,
			durationMinutes: Number.POSITIVE_INFINITY,
		},
		{ level: "A", startHour: 23, durationMinutes: 0 },
	];

	assert.deepStrictEqual(levelNightSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 0 },
	]);
});

test("inputs not mutated", () => {
	const sessions = [
		{ level: "B", startHour: 22, durationMinutes: 30 },
		{ level: "A", startHour: 10, durationMinutes: 30 },
		{ level: "B", startHour: 1, durationMinutes: 15 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelNightSessionStarts(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "B", starts: 2, totalMinutes: 45 },
	]);
});
