const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneWeekdaySessionStarts,
} = require("../src/lib/zone-weekday-session-starts");

test("counts weekday and weekend session starts per zone", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "A", startDay: 1 },
			{ zone: "A", startDay: 3 },
			{ zone: "A", startDay: 0 },
			{ zone: "B", startDay: 5 },
			{ zone: "B", startDay: 6 },
			{ zone: "B", startDay: 6 },
		]),
		[
			{ zone: "A", weekday: 2, weekend: 1 },
			{ zone: "B", weekday: 1, weekend: 2 },
		],
	);
});

test("treats boundary days 0 and 6 as weekend and 1 and 5 as weekday", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "A", startDay: 0 },
			{ zone: "A", startDay: 1 },
			{ zone: "A", startDay: 5 },
			{ zone: "A", startDay: 6 },
		]),
		[{ zone: "A", weekday: 2, weekend: 2 }],
	);
});

test("ignores out of range days", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "A", startDay: -1 },
			{ zone: "A", startDay: 7 },
			{ zone: "A", startDay: 2 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("ignores non-integer days", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "A", startDay: 1.5 },
			{ zone: "A", startDay: "1" },
			{ zone: "A", startDay: Number.NaN },
			{ zone: "A" },
			{ zone: "A", startDay: 4 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("normalises numeric zones and trims string zones", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: 7, startDay: 1 },
			{ zone: " 7 ", startDay: 0 },
			{ zone: " B ", startDay: 2 },
		]),
		[
			{ zone: "7", weekday: 1, weekend: 1 },
			{ zone: "B", weekday: 1, weekend: 0 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			null,
			undefined,
			1,
			"session",
			true,
			{ zone: "A", startDay: 1 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("ignores zones that are empty after trim and unsupported zone types", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "", startDay: 1 },
			{ zone: "   ", startDay: 1 },
			{ zone: true, startDay: 1 },
			{ zone: Number.NaN, startDay: 1 },
			{ zone: Number.POSITIVE_INFINITY, startDay: 1 },
			{ startDay: 1 },
			{ zone: "A", startDay: 1 },
		]),
		[{ zone: "A", weekday: 1, weekend: 0 }],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneWeekdaySessionStarts([
			{ zone: "C", startDay: 1 },
			{ zone: "A", startDay: 0 },
			{ zone: "B", startDay: 6 },
		]),
		[
			{ zone: "A", weekday: 0, weekend: 1 },
			{ zone: "B", weekday: 0, weekend: 1 },
			{ zone: "C", weekday: 1, weekend: 0 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekdaySessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekdaySessionStarts(null), []);
	assert.deepStrictEqual(zoneWeekdaySessionStarts(undefined), []);
	assert.deepStrictEqual(zoneWeekdaySessionStarts("sessions"), []);
	assert.deepStrictEqual(zoneWeekdaySessionStarts({}), []);
	assert.deepStrictEqual(zoneWeekdaySessionStarts(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ zone: " B ", startDay: 1 },
		{ zone: "A", startDay: 0 },
		{ zone: 7, startDay: 6 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneWeekdaySessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});
