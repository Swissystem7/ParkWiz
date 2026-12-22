const test = require("node:test");
const assert = require("node:assert/strict");
const { weekdaySessionStarts } = require("../src/lib/weekday-session-starts");

test("counts session starts per weekday", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: 1 },
		{ spotId: "A2", startWeekday: 3 },
		{ spotId: "A1", startWeekday: 1 },
		{ spotId: "B1", startWeekday: 1 },
		{ spotId: "B2", startWeekday: 3 },
		{ spotId: "C1", startWeekday: 5 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 1, starts: 3 },
		{ weekday: 3, starts: 2 },
		{ weekday: 5, starts: 1 },
	]);
});

test("handles boundary weekdays 0 and 6", () => {
	const sessions = [
		{ spotId: "S1", startWeekday: 0 },
		{ spotId: "S2", startWeekday: 6 },
		{ spotId: "S3", startWeekday: 0 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 0, starts: 2 },
		{ weekday: 6, starts: 1 },
	]);
});

test("ignores out of range weekdays", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: -1 },
		{ spotId: "A2", startWeekday: 7 },
		{ spotId: "A3", startWeekday: 100 },
		{ spotId: "A4", startWeekday: -10 },
		{ spotId: "A5", startWeekday: 2 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 2, starts: 1 },
	]);
});

test("ignores non-integer weekdays", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: 1.5 },
		{ spotId: "A2", startWeekday: Number.NaN },
		{ spotId: "A3", startWeekday: Number.POSITIVE_INFINITY },
		{ spotId: "A4", startWeekday: Number.NEGATIVE_INFINITY },
		{ spotId: "A5", startWeekday: "2" },
		{ spotId: "A6", startWeekday: null },
		{ spotId: "A7", startWeekday: undefined },
		{ spotId: "A8", startWeekday: true },
		{ spotId: "A9", startWeekday: 4 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 4, starts: 1 },
	]);
});

test("ignores sessions with missing, empty, or invalid spotId and non-object entries", () => {
	const sessions = [
		{ startWeekday: 1 },
		{ spotId: "", startWeekday: 1 },
		{ spotId: "   ", startWeekday: 2 },
		{ spotId: null, startWeekday: 2 },
		{ spotId: 101, startWeekday: 3 },
		null,
		undefined,
		"A1",
		{ spotId: "B4", startWeekday: 3 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 3, starts: 1 },
	]);
});

test("returns results sorted ascending by weekday", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: 5 },
		{ spotId: "A2", startWeekday: 1 },
		{ spotId: "A3", startWeekday: 6 },
		{ spotId: "A4", startWeekday: 0 },
		{ spotId: "A5", startWeekday: 3 },
		{ spotId: "A6", startWeekday: 2 },
		{ spotId: "A7", startWeekday: 4 },
	];

	assert.deepStrictEqual(weekdaySessionStarts(sessions), [
		{ weekday: 0, starts: 1 },
		{ weekday: 1, starts: 1 },
		{ weekday: 2, starts: 1 },
		{ weekday: 3, starts: 1 },
		{ weekday: 4, starts: 1 },
		{ weekday: 5, starts: 1 },
		{ weekday: 6, starts: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(weekdaySessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(weekdaySessionStarts(null), []);
	assert.deepStrictEqual(weekdaySessionStarts(undefined), []);
	assert.deepStrictEqual(weekdaySessionStarts("Monday"), []);
	assert.deepStrictEqual(weekdaySessionStarts(123), []);
	assert.deepStrictEqual(
		weekdaySessionStarts({ spotId: "A1", startWeekday: 1 }),
		[],
	);
	assert.deepStrictEqual(weekdaySessionStarts(false), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ spotId: "A2", startWeekday: 5 }),
		Object.freeze({ spotId: "A1", startWeekday: 1 }),
		Object.freeze({ spotId: "", startWeekday: 2 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = weekdaySessionStarts(sessions);

	assert.deepStrictEqual(result, [
		{ weekday: 1, starts: 1 },
		{ weekday: 5, starts: 1 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
