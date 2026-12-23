const test = require("node:test");
const assert = require("node:assert/strict");
const { spotNightEntries } = require("../src/lib/spot-night-entries");

test("counts night and day entries per spot", () => {
	const sessions = [
		{ spotId: "A1", startHour: 23 },
		{ spotId: "A1", startHour: 10 },
		{ spotId: "A1", startHour: 2 },
		{ spotId: "B2", startHour: 14 },
		{ spotId: "B2", startHour: 18 },
		{ spotId: "C3", startHour: 0 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "A1", night: 2, day: 1 },
		{ spotId: "B2", night: 0, day: 2 },
		{ spotId: "C3", night: 1, day: 0 },
	]);
});

test("classifies boundary hours 22, 21, 6, and 5 correctly", () => {
	const sessions = [
		{ spotId: "H22", startHour: 22 },
		{ spotId: "H21", startHour: 21 },
		{ spotId: "H06", startHour: 6 },
		{ spotId: "H05", startHour: 5 },
		{ spotId: "H00", startHour: 0 },
		{ spotId: "H23", startHour: 23 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "H00", night: 1, day: 0 },
		{ spotId: "H05", night: 1, day: 0 },
		{ spotId: "H06", night: 0, day: 1 },
		{ spotId: "H21", night: 0, day: 1 },
		{ spotId: "H22", night: 1, day: 0 },
		{ spotId: "H23", night: 1, day: 0 },
	]);
});

test("ignores sessions with out-of-range startHour", () => {
	const sessions = [
		{ spotId: "A1", startHour: -1 },
		{ spotId: "A1", startHour: 24 },
		{ spotId: "A1", startHour: 100 },
		{ spotId: "A1", startHour: -10 },
		{ spotId: "A1", startHour: 12 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "A1", night: 0, day: 1 },
	]);
});

test("ignores sessions with non-integer startHour", () => {
	const sessions = [
		{ spotId: "A1", startHour: 22.5 },
		{ spotId: "A1", startHour: 5.9 },
		{ spotId: "A1", startHour: Number.NaN },
		{ spotId: "A1", startHour: Number.POSITIVE_INFINITY },
		{ spotId: "A1", startHour: "22" },
		{ spotId: "A1", startHour: null },
		{ spotId: "A1", startHour: undefined },
		{ spotId: "A1", startHour: true },
		{ spotId: "A1", startHour: 22 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "A1", night: 1, day: 0 },
	]);
});

test("ignores sessions with missing, empty, or non-string spotId", () => {
	const sessions = [
		{ startHour: 23 },
		{ spotId: "", startHour: 23 },
		{ spotId: "   ", startHour: 23 },
		{ spotId: null, startHour: 23 },
		{ spotId: 101, startHour: 23 },
		null,
		undefined,
		"S1",
		{ spotId: "S1", startHour: 4 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "S1", night: 1, day: 0 },
	]);
});

test("sorts results by spotId ascending", () => {
	const sessions = [
		{ spotId: "P3", startHour: 9 },
		{ spotId: "P1", startHour: 23 },
		{ spotId: "P2", startHour: 15 },
	];

	assert.deepStrictEqual(spotNightEntries(sessions), [
		{ spotId: "P1", night: 1, day: 0 },
		{ spotId: "P2", night: 0, day: 1 },
		{ spotId: "P3", night: 0, day: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotNightEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotNightEntries(null), []);
	assert.deepStrictEqual(spotNightEntries(undefined), []);
	assert.deepStrictEqual(spotNightEntries("S1"), []);
	assert.deepStrictEqual(spotNightEntries(42), []);
	assert.deepStrictEqual(spotNightEntries({ spotId: "S1", startHour: 23 }), []);
	assert.deepStrictEqual(spotNightEntries(false), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ spotId: "B1", startHour: 22 }),
		Object.freeze({ spotId: "A1", startHour: 8 }),
		Object.freeze({ spotId: "B1", startHour: 3 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = spotNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ spotId: "A1", night: 0, day: 1 },
		{ spotId: "B1", night: 2, day: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
