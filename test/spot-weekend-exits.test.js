"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotWeekendExits } = require("../src/lib/spot-weekend-exits.js");

test("counts weekend and weekday exits per spot", () => {
	const sessions = [
		{ spotId: "A1", endWeekday: 0 }, // Sunday -> weekday
		{ spotId: "A1", endWeekday: 5 }, // Friday -> weekend
		{ spotId: "A1", endWeekday: 6 }, // Saturday -> weekend
		{ spotId: "B1", endWeekday: 1 }, // Monday -> weekday
		{ spotId: "B1", endWeekday: 2 }, // Tuesday -> weekday
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", weekend: 2, weekday: 1 },
		{ spotId: "B1", weekend: 0, weekday: 2 },
	]);
});

test("counts Friday and Saturday as weekend, Sunday as weekday", () => {
	const sessions = [
		{ spotId: "S1", endWeekday: 5 }, // Friday
		{ spotId: "S1", endWeekday: 6 }, // Saturday
		{ spotId: "S1", endWeekday: 0 }, // Sunday
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "S1", weekend: 2, weekday: 1 },
	]);
});

test("ignores out of range weekday", () => {
	const sessions = [
		{ spotId: "A1", endWeekday: -1 },
		{ spotId: "A1", endWeekday: 7 },
		{ spotId: "A1", endWeekday: 3 }, // valid weekday (Wednesday)
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", weekend: 0, weekday: 1 },
	]);
});

test("ignores non-integer weekday", () => {
	const sessions = [
		{ spotId: "A1", endWeekday: 3.5 },
		{ spotId: "A1", endWeekday: "3" },
		{ spotId: "A1", endWeekday: null },
		{ spotId: "A1", endWeekday: 3 }, // valid
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", weekend: 0, weekday: 1 },
	]);
});

test("ignores missing or invalid spotId", () => {
	const sessions = [
		{ endWeekday: 3 },
		{ spotId: "", endWeekday: 3 },
		{ spotId: 123, endWeekday: 3 },
		{ spotId: "A1", endWeekday: 3 },
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", weekend: 0, weekday: 1 },
	]);
});

test("sorts results by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z9", endWeekday: 1 },
		{ spotId: "A1", endWeekday: 1 },
		{ spotId: "M5", endWeekday: 1 },
	];

	const result = spotWeekendExits(sessions);
	assert.deepStrictEqual(result, [
		{ spotId: "A1", weekend: 0, weekday: 1 },
		{ spotId: "M5", weekend: 0, weekday: 1 },
		{ spotId: "Z9", weekend: 0, weekday: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotWeekendExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotWeekendExits(null), []);
	assert.deepStrictEqual(spotWeekendExits(undefined), []);
	assert.deepStrictEqual(spotWeekendExits({}), []);
	assert.deepStrictEqual(spotWeekendExits("sessions"), []);
});

test("does not mutate inputs", () => {
	const sessions = [
		{ spotId: "A1", endWeekday: 5 },
		{ spotId: "A1", endWeekday: 1 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));

	spotWeekendExits(sessions);
	assert.deepStrictEqual(sessions, copy);
});

test("non-object and array sessions are skipped", () => {
	assert.deepEqual(spotWeekendExits([null, 0, ["A", 6]]), []);
});
