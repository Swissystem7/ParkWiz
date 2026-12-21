"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelMorningSessionEnds } = require("../src/lib/level-morning-session-ends.js");

test("morning ends counted per level and durations summed", () => {
	const sessions = [
		{ level: "A", endHour: 8, durationMinutes: 60 },
		{ level: "A", endHour: 10, durationMinutes: 30 },
		{ level: "B", endHour: 7, durationMinutes: 45 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "A", ends: 2, totalMinutes: 90 },
		{ level: "B", ends: 1, totalMinutes: 45 },
	]);
});

test("numeric level normalised to string", () => {
	const sessions = [
		{ level: 2, endHour: 9, durationMinutes: 50 },
		{ level: "2", endHour: 11, durationMinutes: 30 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "2", ends: 2, totalMinutes: 80 },
	]);
});

test("boundary hours 6, 5, 11 and 12", () => {
	const sessions = [
		{ level: "P1", endHour: 5, durationMinutes: 60 }, // ignored (< 6)
		{ level: "P1", endHour: 6, durationMinutes: 60 }, // included (>= 6)
		{ level: "P2", endHour: 11, durationMinutes: 60 }, // included (< 12)
		{ level: "P2", endHour: 12, durationMinutes: 60 }, // ignored (>= 12)
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "P1", ends: 1, totalMinutes: 60 },
		{ level: "P2", ends: 1, totalMinutes: 60 },
	]);
});

test("negative duration ignored", () => {
	const sessions = [
		{ level: "A", endHour: 8, durationMinutes: -10 },
		{ level: "A", endHour: 8, durationMinutes: 30 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "A", ends: 1, totalMinutes: 30 },
	]);
});

test("non-integer hour ignored", () => {
	const sessions = [
		{ level: "A", endHour: 8.5, durationMinutes: 30 },
		{ level: "A", endHour: 8, durationMinutes: 30 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "A", ends: 1, totalMinutes: 30 },
	]);
});

test("missing level ignored", () => {
	const sessions = [
		{ endHour: 8, durationMinutes: 30 },
		{ level: "", endHour: 8, durationMinutes: 30 },
		{ level: "A", endHour: 8, durationMinutes: 30 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "A", ends: 1, totalMinutes: 30 },
	]);
});

test("sorted by level ascending", () => {
	const sessions = [
		{ level: "Z", endHour: 8, durationMinutes: 10 },
		{ level: "B", endHour: 8, durationMinutes: 20 },
		{ level: "A", endHour: 8, durationMinutes: 30 },
	];
	const res = levelMorningSessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: "A", ends: 1, totalMinutes: 30 },
		{ level: "B", ends: 1, totalMinutes: 20 },
		{ level: "Z", ends: 1, totalMinutes: 10 },
	]);
});

test("empty input and non-array input return empty array", () => {
	assert.deepEqual(levelMorningSessionEnds([]), []);
	assert.deepEqual(levelMorningSessionEnds(null), []);
	assert.deepEqual(levelMorningSessionEnds(undefined), []);
	assert.deepEqual(levelMorningSessionEnds("not an array"), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ level: "A", endHour: 8, durationMinutes: 30 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));
	levelMorningSessionEnds(sessions);
	assert.deepEqual(sessions, snapshot);
});


test("non-object entries, non string/number levels and blank levels ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		8,
		{ level: true, endHour: 8, durationMinutes: 10 },
		{ level: {}, endHour: 8, durationMinutes: 10 },
		{ level: "   ", endHour: 8, durationMinutes: 10 },
		{ level: "A", endHour: 8, durationMinutes: 60 },
		{ level: "A", endHour: 9, durationMinutes: 30 },
	];
	assert.deepEqual(levelMorningSessionEnds(sessions), [
		{ level: "A", ends: 2, totalMinutes: 90 },
	]);
});
