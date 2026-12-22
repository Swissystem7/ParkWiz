const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotWeekdaySessionEnds,
} = require("../src/lib/spot-weekday-session-ends");

test("counts weekday and weekend session ends per spot", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "A-1", endDay: 1 },
			{ spot: "A-1", endDay: 3 },
			{ spot: "A-1", endDay: 0 },
			{ spot: "B-2", endDay: 5 },
			{ spot: "B-2", endDay: 6 },
			{ spot: "B-2", endDay: 6 },
		]),
		[
			{ spot: "A-1", weekday: 2, weekend: 1 },
			{ spot: "B-2", weekday: 1, weekend: 2 },
		],
	);
});

test("classifies boundary days 0, 1, 5 and 6", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "A-1", endDay: 0 },
			{ spot: "A-1", endDay: 1 },
			{ spot: "A-1", endDay: 5 },
			{ spot: "A-1", endDay: 6 },
		]),
		[{ spot: "A-1", weekday: 2, weekend: 2 }],
	);
});

test("ignores out of range days", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "A-1", endDay: -1 },
			{ spot: "A-1", endDay: 7 },
			{ spot: "A-1", endDay: 2 },
		]),
		[{ spot: "A-1", weekday: 1, weekend: 0 }],
	);
});

test("ignores non-integer days", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "A-1", endDay: 1.5 },
			{ spot: "A-1", endDay: "2" },
			{ spot: "A-1", endDay: Number.NaN },
			{ spot: "A-1" },
			{ spot: "A-1", endDay: 4 },
		]),
		[{ spot: "A-1", weekday: 1, weekend: 0 }],
	);
});

test("normalises numeric spots and trims string spots", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: 12, endDay: 1 },
			{ spot: " 12 ", endDay: 0 },
			{ spot: " A-1 ", endDay: 2 },
			{ spot: 0, endDay: 6 },
		]),
		[
			{ spot: "0", weekday: 0, weekend: 1 },
			{ spot: "12", weekday: 1, weekend: 1 },
			{ spot: "A-1", weekday: 1, weekend: 0 },
		],
	);
});

test("ignores non-finite numeric and other non-string spots", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: Number.NaN, endDay: 1 },
			{ spot: Number.POSITIVE_INFINITY, endDay: 1 },
			{ spot: true, endDay: 1 },
			{ spot: null, endDay: 1 },
			{ endDay: 1 },
			{ spot: "A-1", endDay: 1 },
		]),
		[{ spot: "A-1", weekday: 1, weekend: 0 }],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			null,
			undefined,
			1,
			"A-1",
			true,
			{ spot: "A-1", endDay: 3 },
		]),
		[{ spot: "A-1", weekday: 1, weekend: 0 }],
	);
});

test("ignores spots that are empty after trim", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "", endDay: 1 },
			{ spot: "   ", endDay: 0 },
			{ spot: "A-1", endDay: 1 },
		]),
		[{ spot: "A-1", weekday: 1, weekend: 0 }],
	);
});

test("sorts results by spot ascending", () => {
	assert.deepStrictEqual(
		spotWeekdaySessionEnds([
			{ spot: "C-3", endDay: 2 },
			{ spot: "A-1", endDay: 2 },
			{ spot: "B-2", endDay: 0 },
		]),
		[
			{ spot: "A-1", weekday: 1, weekend: 0 },
			{ spot: "B-2", weekday: 0, weekend: 1 },
			{ spot: "C-3", weekday: 1, weekend: 0 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(spotWeekdaySessionEnds([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(spotWeekdaySessionEnds(null), []);
	assert.deepStrictEqual(spotWeekdaySessionEnds(undefined), []);
	assert.deepStrictEqual(spotWeekdaySessionEnds("sessions"), []);
	assert.deepStrictEqual(spotWeekdaySessionEnds({}), []);
	assert.deepStrictEqual(spotWeekdaySessionEnds(1), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: " B-2 ", endDay: 1 },
		{ spot: 12, endDay: 0 },
		{ spot: "A-1", endDay: 6 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotWeekdaySessionEnds(sessions);

	assert.deepStrictEqual(sessions, original);
});
