const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotAfternoonSessionEnds,
} = require("../src/lib/spot-afternoon-session-ends");

test("counts afternoon session ends per spot", () => {
	const sessions = [
		{ spot: "A1", endHour: 13, durationMinutes: 60 },
		{ spot: "A1", endHour: 14, durationMinutes: 90 },
		{ spot: "B2", endHour: 15, durationMinutes: 30 },
		{ spot: "A1", endHour: 9, durationMinutes: 120 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 2, averageMinutes: 75 },
		{ spot: "B2", ends: 1, averageMinutes: 30 },
	]);
});

test("normalises numeric spots with String", () => {
	const sessions = [
		{ spot: 7, endHour: 12, durationMinutes: 40 },
		{ spot: "7", endHour: 13, durationMinutes: 60 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "7", ends: 2, averageMinutes: 50 },
	]);
});

test("rounds average duration to 2 decimals", () => {
	const sessions = [
		{ spot: "A1", endHour: 12, durationMinutes: 10 },
		{ spot: "A1", endHour: 13, durationMinutes: 15 },
		{ spot: "A1", endHour: 14, durationMinutes: 16 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 3, averageMinutes: 13.67 },
	]);
});

test("includes boundary hours 12 and 16 but excludes 11 and 17", () => {
	const sessions = [
		{ spot: "A1", endHour: 11, durationMinutes: 10 },
		{ spot: "A1", endHour: 12, durationMinutes: 20 },
		{ spot: "A1", endHour: 16, durationMinutes: 40 },
		{ spot: "A1", endHour: 17, durationMinutes: 80 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 2, averageMinutes: 30 },
	]);
});

test("ignores sessions with negative duration", () => {
	const sessions = [
		{ spot: "A1", endHour: 13, durationMinutes: -10 },
		{ spot: "A1", endHour: 13, durationMinutes: 50 },
		{ spot: "B2", endHour: 13, durationMinutes: -1 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 1, averageMinutes: 50 },
	]);
});

test("ignores sessions with a non-integer hour", () => {
	const sessions = [
		{ spot: "A1", endHour: 12.5, durationMinutes: 30 },
		{ spot: "A1", endHour: 13, durationMinutes: 60 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 1, averageMinutes: 60 },
	]);
});

test("ignores sessions with a missing or empty spot", () => {
	const sessions = [
		{ endHour: 13, durationMinutes: 30 },
		{ spot: "", endHour: 13, durationMinutes: 30 },
		{ spot: null, endHour: 13, durationMinutes: 30 },
		{ spot: "A1", endHour: 13, durationMinutes: 45 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 1, averageMinutes: 45 },
	]);
});

test("returns results sorted by spot ascending", () => {
	const sessions = [
		{ spot: "C3", endHour: 14, durationMinutes: 30 },
		{ spot: "A1", endHour: 14, durationMinutes: 10 },
		{ spot: "B2", endHour: 14, durationMinutes: 20 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 1, averageMinutes: 10 },
		{ spot: "B2", ends: 1, averageMinutes: 20 },
		{ spot: "C3", ends: 1, averageMinutes: 30 },
	]);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(spotAfternoonSessionEnds([]), []);
});

test("returns an empty array for non-array input", () => {
	for (const input of [null, undefined, "sessions", 42, {}, true]) {
		assert.deepStrictEqual(spotAfternoonSessionEnds(input), []);
	}
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: "B2", endHour: 15, durationMinutes: 30 },
		{ spot: "A1", endHour: 12, durationMinutes: 60 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotAfternoonSessionEnds(sessions);

	assert.deepStrictEqual(sessions, original);
});


test("non-object session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		13,
		true,
		{ spot: "A1", endHour: 13, durationMinutes: 60 },
	];

	assert.deepStrictEqual(spotAfternoonSessionEnds(sessions), [
		{ spot: "A1", ends: 1, averageMinutes: 60 },
	]);
});
