const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneNightExits } = require("../src/lib/zone-night-exits");

test("counts night and day exits per zone", () => {
	const sessions = [
		{ zone: "A", endHour: 23 },
		{ zone: "A", endHour: 2 },
		{ zone: "A", endHour: 14 },
		{ zone: "B", endHour: 9 },
		{ zone: "B", endHour: 18 },
		{ zone: "C", endHour: 0 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "A", night: 2, day: 1 },
		{ zone: "B", night: 0, day: 2 },
		{ zone: "C", night: 1, day: 0 },
	]);
});

test("classifies boundary hours 22, 21, 6, and 5 correctly", () => {
	const sessions = [
		{ zone: "H22", endHour: 22 },
		{ zone: "H21", endHour: 21 },
		{ zone: "H06", endHour: 6 },
		{ zone: "H05", endHour: 5 },
		{ zone: "H00", endHour: 0 },
		{ zone: "H23", endHour: 23 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "H00", night: 1, day: 0 },
		{ zone: "H05", night: 1, day: 0 },
		{ zone: "H06", night: 0, day: 1 },
		{ zone: "H21", night: 0, day: 1 },
		{ zone: "H22", night: 1, day: 0 },
		{ zone: "H23", night: 1, day: 0 },
	]);
});

test("ignores sessions with out of range endHour", () => {
	const sessions = [
		{ zone: "A", endHour: -1 },
		{ zone: "A", endHour: 24 },
		{ zone: "B", endHour: 100 },
		{ zone: "B", endHour: -24 },
		{ zone: "C", endHour: 22 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "C", night: 1, day: 0 },
	]);
});

test("ignores sessions with non-integer endHour", () => {
	const sessions = [
		{ zone: "A", endHour: 22.5 },
		{ zone: "A", endHour: 5.1 },
		{ zone: "A", endHour: Number.NaN },
		{ zone: "A", endHour: Number.POSITIVE_INFINITY },
		{ zone: "A", endHour: "22" },
		{ zone: "A", endHour: null },
		{ zone: "A", endHour: undefined },
		{ zone: "A", endHour: true },
		{ zone: "B", endHour: 12 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "B", night: 0, day: 1 },
	]);
});

test("ignores sessions with missing, empty, or non-string zone", () => {
	const sessions = [
		{ endHour: 23 },
		{ zone: "", endHour: 23 },
		{ zone: "   ", endHour: 23 },
		{ zone: null, endHour: 23 },
		{ zone: 101, endHour: 23 },
		null,
		undefined,
		"North",
		{ zone: " North ", endHour: 23 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "North", night: 1, day: 0 },
	]);
});

test("sorts results by zone ascending", () => {
	const sessions = [
		{ zone: "West", endHour: 10 },
		{ zone: "East", endHour: 23 },
		{ zone: "North", endHour: 4 },
		{ zone: "South", endHour: 15 },
	];

	assert.deepStrictEqual(zoneNightExits(sessions), [
		{ zone: "East", night: 1, day: 0 },
		{ zone: "North", night: 1, day: 0 },
		{ zone: "South", night: 0, day: 1 },
		{ zone: "West", night: 0, day: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneNightExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneNightExits(null), []);
	assert.deepStrictEqual(zoneNightExits(undefined), []);
	assert.deepStrictEqual(zoneNightExits("A"), []);
	assert.deepStrictEqual(zoneNightExits(42), []);
	assert.deepStrictEqual(zoneNightExits({ zone: "A", endHour: 23 }), []);
	assert.deepStrictEqual(zoneNightExits(false), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", endHour: 23 }),
		Object.freeze({ zone: "A", endHour: 10 }),
		Object.freeze({ zone: "B", endHour: 5 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = zoneNightExits(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", night: 0, day: 1 },
		{ zone: "B", night: 2, day: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
