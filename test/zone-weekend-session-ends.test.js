const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneWeekendSessionEnds,
} = require("../src/lib/zone-weekend-session-ends");

test("counts weekend and weekday session ends per zone", () => {
	const sessions = [
		{ zone: "A", endDay: 0 },
		{ zone: "A", endDay: 6 },
		{ zone: "A", endDay: 3 },
		{ zone: "B", endDay: 2 },
		{ zone: "B", endDay: 6 },
		{ zone: "B", endDay: 4 },
		{ zone: "B", endDay: 5 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 2, weekday: 1 },
		{ zone: "B", weekend: 1, weekday: 3 },
	]);
});

test("classifies boundary days 0, 1, 5 and 6", () => {
	const sessions = [
		{ zone: "A", endDay: 0 },
		{ zone: "A", endDay: 1 },
		{ zone: "A", endDay: 5 },
		{ zone: "A", endDay: 6 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 2, weekday: 2 },
	]);
});

test("ignores out of range endDay values", () => {
	const sessions = [
		{ zone: "A", endDay: -1 },
		{ zone: "A", endDay: 7 },
		{ zone: "A", endDay: 100 },
		{ zone: "A", endDay: 6 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 1, weekday: 0 },
	]);
});

test("ignores non-integer endDay values", () => {
	const sessions = [
		{ zone: "A", endDay: 1.5 },
		{ zone: "A", endDay: "6" },
		{ zone: "A", endDay: null },
		{ zone: "A", endDay: NaN },
		{ zone: "A" },
		{ zone: "A", endDay: 2 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 0, weekday: 1 },
	]);
});

test("normalises numeric zone to a trimmed string", () => {
	const sessions = [
		{ zone: 42, endDay: 0 },
		{ zone: " 42 ", endDay: 1 },
		{ zone: 7, endDay: 6 },
		{ zone: 0, endDay: 3 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "0", weekend: 0, weekday: 1 },
		{ zone: "42", weekend: 1, weekday: 1 },
		{ zone: "7", weekend: 1, weekday: 0 },
	]);
});

test("ignores null and non-object records", () => {
	const sessions = [
		null,
		undefined,
		"session",
		42,
		true,
		{ zone: "A", endDay: 0 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 1, weekday: 0 },
	]);
});

test("ignores records whose zone is empty after trim", () => {
	const sessions = [
		{ zone: "", endDay: 0 },
		{ zone: "   ", endDay: 6 },
		{ zone: null, endDay: 0 },
		{ zone: NaN, endDay: 0 },
		{ zone: Infinity, endDay: 0 },
		{ endDay: 0 },
		{ zone: "B", endDay: 1 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "B", weekend: 0, weekday: 1 },
	]);
});

test("sorts results by zone ascending", () => {
	const sessions = [
		{ zone: "C", endDay: 6 },
		{ zone: "A", endDay: 1 },
		{ zone: "B", endDay: 0 },
		{ zone: "A", endDay: 6 },
	];

	assert.deepStrictEqual(zoneWeekendSessionEnds(sessions), [
		{ zone: "A", weekend: 1, weekday: 1 },
		{ zone: "B", weekend: 1, weekday: 0 },
		{ zone: "C", weekend: 1, weekday: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekendSessionEnds([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekendSessionEnds(null), []);
	assert.deepStrictEqual(zoneWeekendSessionEnds(undefined), []);
	assert.deepStrictEqual(zoneWeekendSessionEnds("A"), []);
	assert.deepStrictEqual(zoneWeekendSessionEnds(123), []);
	assert.deepStrictEqual(
		zoneWeekendSessionEnds({ zone: "A", endDay: 0 }),
		[],
	);
	assert.deepStrictEqual(zoneWeekendSessionEnds(true), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", endDay: 6 }),
		Object.freeze({ zone: "A", endDay: 1 }),
		Object.freeze({ zone: "B", endDay: 2 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((session) => ({ ...session }));

	const result = zoneWeekendSessionEnds(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", weekend: 0, weekday: 1 },
		{ zone: "B", weekend: 1, weekday: 1 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
