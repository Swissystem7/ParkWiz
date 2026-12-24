const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotWeekdaySessionStarts,
} = require("../src/lib/spot-weekday-session-starts");

test("counts weekday and weekend session starts per spot", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "A1", startDay: 1 },
			{ spot: "A1", startDay: 3 },
			{ spot: "A1", startDay: 0 },
			{ spot: "B2", startDay: 5 },
			{ spot: "B2", startDay: 6 },
			{ spot: "B2", startDay: 6 },
		]),
		[
			{ spot: "A1", weekday: 2, weekend: 1 },
			{ spot: "B2", weekday: 1, weekend: 2 },
		],
	);
});

test("boundary days 0, 1, 5 and 6", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "A1", startDay: 0 },
			{ spot: "A1", startDay: 1 },
			{ spot: "A1", startDay: 5 },
			{ spot: "A1", startDay: 6 },
		]),
		[{ spot: "A1", weekday: 2, weekend: 2 }],
	);
});

test("ignores out of range days", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "A1", startDay: -1 },
			{ spot: "A1", startDay: 7 },
			{ spot: "A1", startDay: 2 },
		]),
		[{ spot: "A1", weekday: 1, weekend: 0 }],
	);
});

test("ignores non-integer days", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "A1", startDay: 1.5 },
			{ spot: "A1", startDay: "1" },
			{ spot: "A1", startDay: Number.NaN },
			{ spot: "A1" },
			{ spot: "A1", startDay: 4 },
		]),
		[{ spot: "A1", weekday: 1, weekend: 0 }],
	);
});

test("normalises numeric spots", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: 12, startDay: 1 },
			{ spot: " 12 ", startDay: 0 },
			{ spot: 3, startDay: 6 },
			{ spot: Number.POSITIVE_INFINITY, startDay: 1 },
		]),
		[
			{ spot: "12", weekday: 1, weekend: 1 },
			{ spot: "3", weekday: 0, weekend: 1 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			null,
			undefined,
			1,
			"A1",
			true,
			{ spot: "A1", startDay: 2 },
		]),
		[{ spot: "A1", weekday: 1, weekend: 0 }],
	);
});

test("ignores spots empty after trim", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "", startDay: 1 },
			{ spot: "   ", startDay: 1 },
			{ spot: true, startDay: 1 },
			{ startDay: 1 },
			{ spot: "A1", startDay: 1 },
		]),
		[{ spot: "A1", weekday: 1, weekend: 0 }],
	);
});

test("sorts by spot ascending", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionStarts([
			{ spot: "C3", startDay: 1 },
			{ spot: "A1", startDay: 0 },
			{ spot: "B2", startDay: 6 },
		]),
		[
			{ spot: "A1", weekday: 0, weekend: 1 },
			{ spot: "B2", weekday: 0, weekend: 1 },
			{ spot: "C3", weekday: 1, weekend: 0 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotWeekdaySessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotWeekdaySessionStarts(null), []);
	assert.deepStrictEqual(spotWeekdaySessionStarts(undefined), []);
	assert.deepStrictEqual(spotWeekdaySessionStarts("sessions"), []);
	assert.deepStrictEqual(spotWeekdaySessionStarts({}), []);
	assert.deepStrictEqual(spotWeekdaySessionStarts(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: " B2 ", startDay: 1 },
		{ spot: "A1", startDay: 0 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotWeekdaySessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});
