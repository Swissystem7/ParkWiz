const test = require("node:test");
const assert = require("node:assert/strict");
const { spotNightExits } = require("../src/lib/spot-night-exits");

test("counts night and day exits per spot", () => {
	const sessions = [
		{ spotId: "S1", endHour: 23 },
		{ spotId: "S1", endHour: 2 },
		{ spotId: "S1", endHour: 14 },
		{ spotId: "S2", endHour: 9 },
		{ spotId: "S2", endHour: 18 },
		{ spotId: "S3", endHour: 0 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "S1", night: 2, day: 1 },
		{ spotId: "S2", night: 0, day: 2 },
		{ spotId: "S3", night: 1, day: 0 },
	]);
});

test("handles boundary hours 22, 21, 6, and 5 correctly", () => {
	const sessions = [
		{ spotId: "H22", endHour: 22 },
		{ spotId: "H21", endHour: 21 },
		{ spotId: "H06", endHour: 6 },
		{ spotId: "H05", endHour: 5 },
		{ spotId: "H00", endHour: 0 },
		{ spotId: "H23", endHour: 23 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "H00", night: 1, day: 0 },
		{ spotId: "H05", night: 1, day: 0 },
		{ spotId: "H06", night: 0, day: 1 },
		{ spotId: "H21", night: 0, day: 1 },
		{ spotId: "H22", night: 1, day: 0 },
		{ spotId: "H23", night: 1, day: 0 },
	]);
});

test("ignores sessions with out-of-range endHour", () => {
	const sessions = [
		{ spotId: "A1", endHour: -1 },
		{ spotId: "A1", endHour: 24 },
		{ spotId: "A1", endHour: 100 },
		{ spotId: "A1", endHour: -24 },
		{ spotId: "A2", endHour: 12 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "A2", night: 0, day: 1 },
	]);
});

test("ignores sessions with non-integer endHour", () => {
	const sessions = [
		{ spotId: "B1", endHour: 5.5 },
		{ spotId: "B1", endHour: 22.1 },
		{ spotId: "B1", endHour: Number.NaN },
		{ spotId: "B1", endHour: Number.POSITIVE_INFINITY },
		{ spotId: "B1", endHour: Number.NEGATIVE_INFINITY },
		{ spotId: "B1", endHour: "22" },
		{ spotId: "B1", endHour: null },
		{ spotId: "B1", endHour: undefined },
		{ spotId: "B1", endHour: true },
		{ spotId: "B2", endHour: 22 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "B2", night: 1, day: 0 },
	]);
});

test("ignores sessions with missing, empty, or invalid spotId", () => {
	const sessions = [
		{ endHour: 22 },
		{ spotId: "", endHour: 22 },
		{ spotId: "   ", endHour: 23 },
		{ spotId: null, endHour: 10 },
		{ spotId: 101, endHour: 10 },
		null,
		undefined,
		"S1",
		{ spotId: "C1", endHour: 4 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "C1", night: 1, day: 0 },
	]);
});

test("sorts results by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z9", endHour: 23 },
		{ spotId: "A1", endHour: 10 },
		{ spotId: "M5", endHour: 3 },
		{ spotId: "B2", endHour: 15 },
	];

	assert.deepStrictEqual(spotNightExits(sessions), [
		{ spotId: "A1", night: 0, day: 1 },
		{ spotId: "B2", night: 0, day: 1 },
		{ spotId: "M5", night: 1, day: 0 },
		{ spotId: "Z9", night: 1, day: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotNightExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotNightExits(null), []);
	assert.deepStrictEqual(spotNightExits(undefined), []);
	assert.deepStrictEqual(spotNightExits("S1"), []);
	assert.deepStrictEqual(spotNightExits(42), []);
	assert.deepStrictEqual(spotNightExits({ spotId: "S1", endHour: 22 }), []);
	assert.deepStrictEqual(spotNightExits(true), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ spotId: "B1", endHour: 23 }),
		Object.freeze({ spotId: "A1", endHour: 12 }),
		Object.freeze({ spotId: "B1", endHour: 7 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = spotNightExits(sessions);

	assert.deepStrictEqual(result, [
		{ spotId: "A1", night: 0, day: 1 },
		{ spotId: "B1", night: 1, day: 1 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
