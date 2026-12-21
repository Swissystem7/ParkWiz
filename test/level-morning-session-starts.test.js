"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	levelMorningSessionStarts,
} = require("../src/lib/level-morning-session-starts");

test("counts morning starts per level", () => {
	const sessions = [
		{ level: "A", startHour: 7, durationMinutes: 30 },
		{ level: "A", startHour: 9, durationMinutes: 45 },
		{ level: "A", startHour: 14, durationMinutes: 60 },
		{ level: "B", startHour: 8, durationMinutes: 20 },
		{ level: "B", startHour: 13, durationMinutes: 90 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 2, totalMinutes: 75 },
		{ level: "B", starts: 1, totalMinutes: 20 },
	]);
});

test("sums durations for morning starts only", () => {
	const sessions = [
		{ level: "L1", startHour: 6, durationMinutes: 10 },
		{ level: "L1", startHour: 11, durationMinutes: 25.5 },
		{ level: "L1", startHour: 10, durationMinutes: 0 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "L1", starts: 3, totalMinutes: 35.5 },
	]);
});

test("boundary hours 6 and 11 are morning, 5 and 12 are not", () => {
	const sessions = [
		{ level: "A", startHour: 5, durationMinutes: 10 },
		{ level: "A", startHour: 6, durationMinutes: 10 },
		{ level: "A", startHour: 11, durationMinutes: 20 },
		{ level: "A", startHour: 12, durationMinutes: 40 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 2, totalMinutes: 30 },
	]);
});

test("negative duration is ignored", () => {
	const sessions = [
		{ level: "A", startHour: 8, durationMinutes: -5 },
		{ level: "A", startHour: 8, durationMinutes: 30 },
		{ level: "B", startHour: 8, durationMinutes: -1 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("non-integer hour is ignored", () => {
	const sessions = [
		{ level: "A", startHour: 7.5, durationMinutes: 30 },
		{ level: "A", startHour: "8", durationMinutes: 30 },
		{ level: "A", startHour: Number.NaN, durationMinutes: 30 },
		{ level: "A", startHour: 24, durationMinutes: 30 },
		{ level: "A", startHour: -1, durationMinutes: 30 },
		{ level: "A", startHour: 8, durationMinutes: 30 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("missing or invalid level is ignored", () => {
	const sessions = [
		{ startHour: 8, durationMinutes: 30 },
		{ level: "", startHour: 8, durationMinutes: 30 },
		{ level: "   ", startHour: 8, durationMinutes: 30 },
		{ level: null, startHour: 8, durationMinutes: 30 },
		{ level: Number.NaN, startHour: 8, durationMinutes: 30 },
		{ level: Number.POSITIVE_INFINITY, startHour: 8, durationMinutes: 30 },
		{ level: true, startHour: 8, durationMinutes: 30 },
		{ level: {}, startHour: 8, durationMinutes: 30 },
		{ level: "A", startHour: 8, durationMinutes: 30 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("numeric levels are normalised with String", () => {
	const sessions = [
		{ level: 1, startHour: 7, durationMinutes: 10 },
		{ level: "1", startHour: 8, durationMinutes: 20 },
		{ level: 2, startHour: 9, durationMinutes: 5 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "1", starts: 2, totalMinutes: 30 },
		{ level: "2", starts: 1, totalMinutes: 5 },
	]);
});

test("results are sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", startHour: 7, durationMinutes: 10 },
		{ level: "A", startHour: 7, durationMinutes: 10 },
		{ level: "M", startHour: 9, durationMinutes: 10 },
		{ level: "A", startHour: 10, durationMinutes: 5 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 2, totalMinutes: 15 },
		{ level: "M", starts: 1, totalMinutes: 10 },
		{ level: "Z", starts: 1, totalMinutes: 10 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(levelMorningSessionStarts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(levelMorningSessionStarts(null), []);
	assert.deepStrictEqual(levelMorningSessionStarts(undefined), []);
	assert.deepStrictEqual(levelMorningSessionStarts("A"), []);
	assert.deepStrictEqual(levelMorningSessionStarts(42), []);
	assert.deepStrictEqual(levelMorningSessionStarts({}), []);
	assert.deepStrictEqual(levelMorningSessionStarts(true), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ level: "B", startHour: 7, durationMinutes: 30 },
		{ level: "A", startHour: 9, durationMinutes: 45 },
		{ level: "B", startHour: 15, durationMinutes: 60 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	const result = levelMorningSessionStarts(sessions);

	assert.deepStrictEqual(sessions, copy);
	assert.deepStrictEqual(result, [
		{ level: "A", starts: 1, totalMinutes: 45 },
		{ level: "B", starts: 1, totalMinutes: 30 },
	]);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		8,
		true,
		{ level: "A", startHour: 8, durationMinutes: 30 },
	];

	assert.deepStrictEqual(levelMorningSessionStarts(sessions), [
		{ level: "A", starts: 1, totalMinutes: 30 },
	]);
});
