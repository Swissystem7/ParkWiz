const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneWeekendExits } = require("../src/lib/zone-weekend-exits");

test("counts weekend and weekday exits per zone", () => {
	const sessions = [
		{ zone: "A", endWeekday: 1 },
		{ zone: "A", endWeekday: 5 },
		{ zone: "A", endWeekday: 6 },
		{ zone: "B", endWeekday: 2 },
		{ zone: "B", endWeekday: 3 },
		{ zone: "C", endWeekday: 6 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "A", weekend: 2, weekday: 1 },
		{ zone: "B", weekend: 0, weekday: 2 },
		{ zone: "C", weekend: 1, weekday: 0 },
	]);
});

test("counts Friday (5) and Saturday (6) as weekend", () => {
	const sessions = [
		{ zone: "Beach", endWeekday: 5 },
		{ zone: "Beach", endWeekday: 6 },
		{ zone: "Beach", endWeekday: 5 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "Beach", weekend: 3, weekday: 0 },
	]);
});

test("counts Sunday (0) through Thursday (4) as weekday", () => {
	const sessions = [
		{ zone: "Center", endWeekday: 0 },
		{ zone: "Center", endWeekday: 1 },
		{ zone: "Center", endWeekday: 2 },
		{ zone: "Center", endWeekday: 3 },
		{ zone: "Center", endWeekday: 4 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "Center", weekend: 0, weekday: 5 },
	]);
});

test("ignores out of range endWeekday values", () => {
	const sessions = [
		{ zone: "A", endWeekday: -1 },
		{ zone: "A", endWeekday: 7 },
		{ zone: "A", endWeekday: 100 },
		{ zone: "A", endWeekday: -5 },
		{ zone: "A", endWeekday: 5 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "A", weekend: 1, weekday: 0 },
	]);
});

test("ignores non-integer endWeekday values", () => {
	const sessions = [
		{ zone: "A", endWeekday: 1.5 },
		{ zone: "A", endWeekday: 5.1 },
		{ zone: "A", endWeekday: Number.NaN },
		{ zone: "A", endWeekday: Number.POSITIVE_INFINITY },
		{ zone: "A", endWeekday: "5" },
		{ zone: "A", endWeekday: null },
		{ zone: "A", endWeekday: undefined },
		{ zone: "A", endWeekday: true },
		{ zone: "A" },
		{ zone: "A", endWeekday: 0 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "A", weekend: 0, weekday: 1 },
	]);
});

test("ignores sessions with missing, empty, or non-string zone and invalid items", () => {
	const sessions = [
		{ endWeekday: 5 },
		{ zone: "", endWeekday: 5 },
		{ zone: "   ", endWeekday: 6 },
		{ zone: null, endWeekday: 1 },
		{ zone: 42, endWeekday: 2 },
		null,
		undefined,
		"invalid",
		{ zone: " North ", endWeekday: 6 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "North", weekend: 1, weekday: 0 },
	]);
});

test("sorts output by zone ascending", () => {
	const sessions = [
		{ zone: "Z", endWeekday: 1 },
		{ zone: "M", endWeekday: 5 },
		{ zone: "A", endWeekday: 6 },
		{ zone: "B", endWeekday: 0 },
	];

	assert.deepStrictEqual(zoneWeekendExits(sessions), [
		{ zone: "A", weekend: 1, weekday: 0 },
		{ zone: "B", weekend: 0, weekday: 1 },
		{ zone: "M", weekend: 1, weekday: 0 },
		{ zone: "Z", weekend: 0, weekday: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekendExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekendExits(null), []);
	assert.deepStrictEqual(zoneWeekendExits(undefined), []);
	assert.deepStrictEqual(zoneWeekendExits("A"), []);
	assert.deepStrictEqual(zoneWeekendExits(123), []);
	assert.deepStrictEqual(zoneWeekendExits({ zone: "A", endWeekday: 5 }), []);
	assert.deepStrictEqual(zoneWeekendExits(true), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", endWeekday: 5 }),
		Object.freeze({ zone: "A", endWeekday: 0 }),
		Object.freeze({ zone: "B", endWeekday: 7 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = zoneWeekendExits(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", weekend: 0, weekday: 1 },
		{ zone: "B", weekend: 1, weekday: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
