const { test } = require("node:test");
const assert = require("node:assert/strict");
const { weekdaySessionEnds } = require("../src/lib/weekday-session-ends");

test("basic counting per weekday", () => {
	const sessions = [
		{ spotId: "A1", endWeekday: 1 },
		{ spotId: "A2", endWeekday: 1 },
		{ spotId: "B1", endWeekday: 3 },
		{ spotId: "C1", endWeekday: 3 },
		{ spotId: "C2", endWeekday: 3 },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out, [
		{ weekday: 1, ends: 2 },
		{ weekday: 3, ends: 3 },
	]);
});

test("boundary weekdays 0 and 6 are counted", () => {
	const sessions = [
		{ spotId: "X", endWeekday: 0 },
		{ spotId: "Y", endWeekday: 6 },
		{ spotId: "Z", endWeekday: 6 },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out, [
		{ weekday: 0, ends: 1 },
		{ weekday: 6, ends: 2 },
	]);
});

test("out‑of‑range weekdays are ignored", () => {
	const sessions = [
		{ spotId: "A", endWeekday: -1 },
		{ spotId: "B", endWeekday: 7 },
		{ spotId: "C", endWeekday: 10 },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out, []);
});

test("non‑integer weekdays are ignored", () => {
	const sessions = [
		{ spotId: "A", endWeekday: 2.5 },
		{ spotId: "B", endWeekday: "3" },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out, []);
});

test("missing or empty spotId is ignored", () => {
	const sessions = [
		{ spotId: "", endWeekday: 2 },
		{ spotId: null, endWeekday: 2 },
		{ endWeekday: 2 },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out, []);
});

test("output is sorted by weekday ascending", () => {
	const sessions = [
		{ spotId: "A", endWeekday: 5 },
		{ spotId: "B", endWeekday: 2 },
		{ spotId: "C", endWeekday: 4 },
	];
	const out = weekdaySessionEnds(sessions);
	assert.deepEqual(out.map((o) => o.weekday), [2, 4, 5]);
});

test("empty array returns empty result", () => {
	assert.deepEqual(weekdaySessionEnds([]), []);
});

test("non‑array input returns empty result", () => {
	assert.deepEqual(weekdaySessionEnds(null), []);
	assert.deepEqual(weekdaySessionEnds(undefined), []);
	assert.deepEqual(weekdaySessionEnds({}), []);
});

test("original input array is not mutated", () => {
	const sessions = [
		{ spotId: "A", endWeekday: 1 },
		{ spotId: "B", endWeekday: 2 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	weekdaySessionEnds(sessions);
	assert.deepEqual(sessions, copy);
});
