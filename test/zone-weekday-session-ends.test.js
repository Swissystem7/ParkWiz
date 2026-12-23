const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneWeekdaySessionEnds,
} = require("../src/lib/zone-weekday-session-ends");

test("counts weekday and weekend session ends per zone", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "A", endDay: 1 },
			{ zone: "A", endDay: 3 },
			{ zone: "A", endDay: 0 },
			{ zone: "B", endDay: 5 },
			{ zone: "B", endDay: 6 },
			{ zone: "B", endDay: 6 },
		]),
		[
			{ zone: "A", weekday: 2, weekend: 1 },
			{ zone: "B", weekday: 1, weekend: 2 },
		],
	);
});

test("classifies boundary days 0, 1, 5 and 6", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "A", endDay: 0 },
			{ zone: "A", endDay: 1 },
			{ zone: "A", endDay: 5 },
			{ zone: "A", endDay: 6 },
		]),
		[{ zone: "A", weekday: 2, weekend: 2 }],
	);
});

test("ignores out of range days", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "A", endDay: -1 },
			{ zone: "A", endDay: 7 },
			{ zone: "A", endDay: 100 },
			{ zone: "A", endDay: 2 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("ignores non-integer days", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "A", endDay: 1.5 },
			{ zone: "A", endDay: "1" },
			{ zone: "A", endDay: NaN },
			{ zone: "A", endDay: null },
			{ zone: "A" },
			{ zone: "A", endDay: 4 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("normalises numeric zones", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: 2, endDay: 1 },
			{ zone: "2", endDay: 0 },
			{ zone: 10, endDay: 6 },
			{ zone: " 3 ", endDay: 2 },
			{ zone: NaN, endDay: 1 },
			{ zone: Infinity, endDay: 1 },
		]),
		[
			{ zone: "10", weekday: 0, weekend: 1 },
			{ zone: "2", weekday: 1, weekend: 1 },
			{ zone: "3", weekday: 1, weekend: 0 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			null,
			undefined,
			1,
			"session",
			true,
			{ zone: "A", endDay: 1 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("ignores zones empty after trim", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "", endDay: 1 },
			{ zone: "   ", endDay: 0 },
			{ endDay: 1 },
			{ zone: null, endDay: 1 },
			{ zone: true, endDay: 1 },
			{ zone: "A", endDay: 1 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionEnds([
			{ zone: "C", endDay: 1 },
			{ zone: "A", endDay: 0 },
			{ zone: "B", endDay: 6 },
		]),
		[
			{ zone: "A", weekday: 0, weekend: 1 },
			{ zone: "B", weekday: 0, weekend: 1 },
			{ zone: "C", weekday: 1, weekend: 0 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekdaySessionEnds([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekdaySessionEnds(null), []);
	assert.deepStrictEqual(zoneWeekdaySessionEnds(undefined), []);
	assert.deepStrictEqual(zoneWeekdaySessionEnds("sessions"), []);
	assert.deepStrictEqual(zoneWeekdaySessionEnds({}), []);
	assert.deepStrictEqual(zoneWeekdaySessionEnds(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ zone: " B ", endDay: 1 },
		{ zone: "A", endDay: 0 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneWeekdaySessionEnds(sessions);

	assert.deepStrictEqual(sessions, original);
});
