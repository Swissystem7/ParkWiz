"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotWeekendEntries } = require("../src/lib/spot-weekend-entries");

test("counts weekend and weekday entries per spot correctly", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: 0 }, // Sunday -> weekday
		{ spotId: "A1", startWeekday: 5 }, // Friday -> weekend
		{ spotId: "A1", startWeekday: 6 }, // Saturday -> weekend
		{ spotId: "B1", startWeekday: 1 }, // Monday -> weekday
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "A1", weekend: 2, weekday: 1 },
		{ spotId: "B1", weekend: 0, weekday: 1 },
	]);
});

test("counts Friday (5) and Saturday (6) as weekend", () => {
	const sessions = [
		{ spotId: "S1", startWeekday: 5 },
		{ spotId: "S1", startWeekday: 6 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "S1", weekend: 2, weekday: 0 },
	]);
});

test("counts Sunday (0) through Thursday (4) as weekday", () => {
	const sessions = [
		{ spotId: "S1", startWeekday: 0 },
		{ spotId: "S1", startWeekday: 1 },
		{ spotId: "S1", startWeekday: 2 },
		{ spotId: "S1", startWeekday: 3 },
		{ spotId: "S1", startWeekday: 4 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "S1", weekend: 0, weekday: 5 },
	]);
});

test("ignores out of range weekdays", () => {
	const sessions = [
		{ spotId: "S1", startWeekday: -1 },
		{ spotId: "S1", startWeekday: 7 },
		{ spotId: "S1", startWeekday: 3 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "S1", weekend: 0, weekday: 1 },
	]);
});

test("ignores non-integer weekdays", () => {
	const sessions = [
		{ spotId: "S1", startWeekday: 1.5 },
		{ spotId: "S1", startWeekday: "2" },
		{ spotId: "S1", startWeekday: null },
		{ spotId: "S1", startWeekday: 2 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "S1", weekend: 0, weekday: 1 },
	]);
});

test("ignores missing or non-string spotId", () => {
	const sessions = [
		{ startWeekday: 1 },
		{ spotId: "", startWeekday: 1 },
		{ spotId: 123, startWeekday: 1 },
		{ spotId: "S1", startWeekday: 1 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "S1", weekend: 0, weekday: 1 },
	]);
});

test("sorts output by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z9", startWeekday: 1 },
		{ spotId: "A1", startWeekday: 1 },
		{ spotId: "M5", startWeekday: 1 },
	];

	assert.deepStrictEqual(spotWeekendEntries(sessions), [
		{ spotId: "A1", weekend: 0, weekday: 1 },
		{ spotId: "M5", weekend: 0, weekday: 1 },
		{ spotId: "Z9", weekend: 0, weekday: 1 },
	]);
});

test("handles empty input or non-array input gracefully", () => {
	assert.deepStrictEqual(spotWeekendEntries([]), []);
	assert.deepStrictEqual(spotWeekendEntries(null), []);
	assert.deepStrictEqual(spotWeekendEntries(undefined), []);
	assert.deepStrictEqual(spotWeekendEntries("sessions"), []);
	assert.deepStrictEqual(spotWeekendEntries(123), []);
});

test("does not mutate input sessions array or objects", () => {
	const sessions = [
		{ spotId: "A1", startWeekday: 5 },
		{ spotId: "B1", startWeekday: 1 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotWeekendEntries(sessions);

	assert.deepStrictEqual(sessions, original);
});

test("non-object sessions are skipped", () => {
	assert.deepEqual(spotWeekendEntries([null, 0, "A"]), []);
});
