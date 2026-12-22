const test = require("node:test");
const assert = require("node:assert/strict");
const {
	weekdaySessionDuration,
} = require("../src/lib/weekday-session-duration.js");

test("computes total duration and session count per weekday", () => {
	const sessions = [
		{ startWeekday: 0, startMs: 0, endMs: 3600000 },
		{ startWeekday: 0, startMs: 0, endMs: 7200000 },
		{ startWeekday: 1, startMs: 0, endMs: 1800000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 0, sessions: 2, totalMs: 10800000 },
		{ weekday: 1, sessions: 1, totalMs: 1800000 },
	]);
});

test("supports boundary weekdays 0 and 6", () => {
	const sessions = [
		{ startWeekday: 0, startMs: 1000, endMs: 2000 },
		{ startWeekday: 6, startMs: 1000, endMs: 3000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 0, sessions: 1, totalMs: 1000 },
		{ weekday: 6, sessions: 1, totalMs: 2000 },
	]);
});

test("ignores out of range weekday values (< 0 or > 6)", () => {
	const sessions = [
		{ startWeekday: -1, startMs: 0, endMs: 1000 },
		{ startWeekday: 7, startMs: 0, endMs: 1000 },
		{ startWeekday: 3, startMs: 0, endMs: 1000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 3, sessions: 1, totalMs: 1000 },
	]);
});

test("ignores non-integer weekday values", () => {
	const sessions = [
		{ startWeekday: 1.5, startMs: 0, endMs: 1000 },
		{ startWeekday: "2", startMs: 0, endMs: 1000 },
		{ startWeekday: null, startMs: 0, endMs: 1000 },
		{ startWeekday: 2, startMs: 0, endMs: 1000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 2, sessions: 1, totalMs: 1000 },
	]);
});

test("ignores sessions where endMs is before startMs or invalid", () => {
	const sessions = [
		{ startWeekday: 2, startMs: 2000, endMs: 1000 },
		{ startWeekday: 2, startMs: NaN, endMs: 2000 },
		{ startWeekday: 2, startMs: 1000, endMs: Infinity },
		{ startWeekday: 2, startMs: 1000, endMs: 2000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 2, sessions: 1, totalMs: 1000 },
	]);
});

test("sorts output ascending by weekday", () => {
	const sessions = [
		{ startWeekday: 5, startMs: 0, endMs: 1000 },
		{ startWeekday: 1, startMs: 0, endMs: 1000 },
		{ startWeekday: 3, startMs: 0, endMs: 1000 },
	];

	const result = weekdaySessionDuration(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 1, sessions: 1, totalMs: 1000 },
		{ weekday: 3, sessions: 1, totalMs: 1000 },
		{ weekday: 5, sessions: 1, totalMs: 1000 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(weekdaySessionDuration([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(weekdaySessionDuration(null), []);
	assert.deepStrictEqual(weekdaySessionDuration(undefined), []);
	assert.deepStrictEqual(weekdaySessionDuration({}), []);
	assert.deepStrictEqual(weekdaySessionDuration("sessions"), []);
});

test("does not mutate input sessions array or objects", () => {
	const sessions = [
		{ startWeekday: 2, startMs: 1000, endMs: 2000 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	weekdaySessionDuration(sessions);

	assert.deepStrictEqual(sessions, original);
});

test("non-object and array sessions are skipped", () => {
	assert.deepEqual(weekdaySessionDuration([null, 0, [1, 0, 10]]), []);
});
