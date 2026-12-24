const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotWeekendSessionStarts,
} = require("../src/lib/spot-weekend-session-starts");

test("counts weekend and weekday session starts per spot", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "A1", startDay: 0 },
			{ spot: "A1", startDay: 6 },
			{ spot: "A1", startDay: 2 },
			{ spot: "B2", startDay: 3 },
			{ spot: "B2", startDay: 6 },
		]),
		[
			{ spot: "A1", weekend: 2, weekday: 1 },
			{ spot: "B2", weekend: 1, weekday: 1 },
		],
	);
});

test("treats boundary days 0 and 6 as weekend and 1 and 5 as weekday", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "A1", startDay: 0 },
			{ spot: "A1", startDay: 1 },
			{ spot: "A1", startDay: 5 },
			{ spot: "A1", startDay: 6 },
		]),
		[{ spot: "A1", weekend: 2, weekday: 2 }],
	);
});

test("ignores out-of-range start days", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "A1", startDay: -1 },
			{ spot: "A1", startDay: 7 },
			{ spot: "A1", startDay: 1 },
		]),
		[{ spot: "A1", weekend: 0, weekday: 1 }],
	);
});

test("ignores non-integer start days", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "A1", startDay: 1.5 },
			{ spot: "A1", startDay: "6" },
			{ spot: "A1", startDay: null },
			{ spot: "A1", startDay: 6 },
		]),
		[{ spot: "A1", weekend: 1, weekday: 0 }],
	);
});

test("normalises numeric spots to strings", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: 12, startDay: 0 },
			{ spot: "12", startDay: 2 },
			{ spot: 7, startDay: 6 },
		]),
		[
			{ spot: "12", weekend: 1, weekday: 1 },
			{ spot: "7", weekend: 1, weekday: 0 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			null,
			undefined,
			42,
			"A1",
			{ spot: "A1", startDay: 0 },
		]),
		[{ spot: "A1", weekend: 1, weekday: 0 }],
	);
});

test("ignores records with non-string or non-finite spot values", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: Number.NaN, startDay: 0 },
			{ spot: Infinity, startDay: 0 },
			{ spot: true, startDay: 0 },
			{ spot: null, startDay: 0 },
			{ startDay: 0 },
			{ spot: "A1", startDay: 0 },
		]),
		[{ spot: "A1", weekend: 1, weekday: 0 }],
	);
});

test("ignores spots that are empty after trim", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "", startDay: 0 },
			{ spot: "   ", startDay: 6 },
			{ spot: " A1 ", startDay: 6 },
		]),
		[{ spot: "A1", weekend: 1, weekday: 0 }],
	);
});

test("sorts results by spot ascending", () => {
	assert.deepStrictEqual(
		spotWeekendSessionStarts([
			{ spot: "C3", startDay: 1 },
			{ spot: "A1", startDay: 0 },
			{ spot: "B2", startDay: 6 },
		]),
		[
			{ spot: "A1", weekend: 1, weekday: 0 },
			{ spot: "B2", weekend: 1, weekday: 0 },
			{ spot: "C3", weekend: 0, weekday: 1 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(spotWeekendSessionStarts([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(spotWeekendSessionStarts(null), []);
	assert.deepStrictEqual(spotWeekendSessionStarts(undefined), []);
	assert.deepStrictEqual(spotWeekendSessionStarts("sessions"), []);
	assert.deepStrictEqual(spotWeekendSessionStarts({}), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: " B2 ", startDay: 6 },
		{ spot: "A1", startDay: 1 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotWeekendSessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});
