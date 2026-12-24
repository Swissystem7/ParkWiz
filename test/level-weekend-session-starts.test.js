const test = require("node:test");
const assert = require("node:assert/strict");
const {
	levelWeekendSessionStarts,
} = require("../src/lib/level-weekend-session-starts");

test("counts weekend and weekday session starts per level", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "L1", startDay: 0 },
			{ level: "L1", startDay: 6 },
			{ level: "L1", startDay: 3 },
			{ level: "L2", startDay: 6 },
			{ level: "L2", startDay: 2 },
			{ level: "L2", startDay: 4 },
		]),
		[
			{ level: "L1", weekend: 2, weekday: 1 },
			{ level: "L2", weekend: 1, weekday: 2 },
		],
	);
});

test("treats boundary days 0 and 6 as weekend and 1 and 5 as weekday", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "A", startDay: 0 },
			{ level: "A", startDay: 1 },
			{ level: "A", startDay: 5 },
			{ level: "A", startDay: 6 },
		]),
		[{ level: "A", weekend: 2, weekday: 2 }],
	);
});

test("ignores out of range start days", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "A", startDay: -1 },
			{ level: "A", startDay: 7 },
			{ level: "A", startDay: 0 },
		]),
		[{ level: "A", weekend: 1, weekday: 0 }],
	);
});

test("ignores non-integer start days", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "A", startDay: 1.5 },
			{ level: "A", startDay: "6" },
			{ level: "A", startDay: NaN },
			{ level: "A", startDay: null },
			{ level: "A", startDay: 6 },
		]),
		[{ level: "A", weekend: 1, weekday: 0 }],
	);
});

test("normalises numeric levels and trims string levels", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: 1, startDay: 0 },
			{ level: " 1 ", startDay: 2 },
			{ level: 2, startDay: 6 },
			{ level: 0, startDay: 3 },
		]),
		[
			{ level: "0", weekend: 0, weekday: 1 },
			{ level: "1", weekend: 1, weekday: 1 },
			{ level: "2", weekend: 1, weekday: 0 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			null,
			undefined,
			42,
			"session",
			true,
			{ level: "A", startDay: 0 },
		]),
		[{ level: "A", weekend: 1, weekday: 0 }],
	);
});

test("ignores levels that are empty after trim", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "", startDay: 0 },
			{ level: "   ", startDay: 6 },
			{ level: "B", startDay: 1 },
		]),
		[{ level: "B", weekend: 0, weekday: 1 }],
	);
});

test("ignores invalid and non-finite levels", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: NaN, startDay: 0 },
			{ level: Infinity, startDay: 0 },
			{ level: true, startDay: 0 },
			{ level: null, startDay: 0 },
			{ startDay: 0 },
			{ level: "A", startDay: 6 },
		]),
		[{ level: "A", weekend: 1, weekday: 0 }],
	);
});

test("sorts results by level ascending", () => {
	assert.deepStrictEqual(
		levelWeekendSessionStarts([
			{ level: "C", startDay: 1 },
			{ level: "A", startDay: 6 },
			{ level: "B", startDay: 0 },
		]),
		[
			{ level: "A", weekend: 1, weekday: 0 },
			{ level: "B", weekend: 1, weekday: 0 },
			{ level: "C", weekend: 0, weekday: 1 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(levelWeekendSessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(levelWeekendSessionStarts(null), []);
	assert.deepStrictEqual(levelWeekendSessionStarts(undefined), []);
	assert.deepStrictEqual(levelWeekendSessionStarts("sessions"), []);
	assert.deepStrictEqual(levelWeekendSessionStarts({}), []);
	assert.deepStrictEqual(levelWeekendSessionStarts(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ level: " B ", startDay: 6 },
		{ level: "A", startDay: 1 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	levelWeekendSessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});
