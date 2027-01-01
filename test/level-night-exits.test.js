const test = require("node:test");
const assert = require("node:assert/strict");
const { levelNightExits } = require("../src/lib/level-night-exits");

test("counts night and day exits per level", () => {
	const sessions = [
		{ level: "B1", endHour: 23 },
		{ level: "B1", endHour: 14 },
		{ level: "B1", endHour: 2 },
		{ level: "B2", endHour: 10 },
		{ level: "B2", endHour: 18 },
		{ level: "G", endHour: 0 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "B1", night: 2, day: 1 },
		{ level: "B2", night: 0, day: 2 },
		{ level: "G", night: 1, day: 0 },
	]);
});

test("classifies boundary hours 22, 21, 6, and 5 correctly", () => {
	const sessions = [
		{ level: "L1", endHour: 22 },
		{ level: "L1", endHour: 23 },
		{ level: "L1", endHour: 0 },
		{ level: "L1", endHour: 5 },
		{ level: "L1", endHour: 6 },
		{ level: "L1", endHour: 21 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "L1", night: 4, day: 2 },
	]);
});

test("ignores out of range hours", () => {
	const sessions = [
		{ level: "L1", endHour: -1 },
		{ level: "L1", endHour: 24 },
		{ level: "L1", endHour: 100 },
		{ level: "L1", endHour: -24 },
		{ level: "L1", endHour: 12 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "L1", night: 0, day: 1 },
	]);
});

test("ignores non-integer and non-numeric hours", () => {
	const sessions = [
		{ level: "L1", endHour: 5.5 },
		{ level: "L1", endHour: 22.1 },
		{ level: "L1", endHour: Number.NaN },
		{ level: "L1", endHour: Number.POSITIVE_INFINITY },
		{ level: "L1", endHour: "22" },
		{ level: "L1", endHour: null },
		{ level: "L1", endHour: undefined },
		{ level: "L1" },
		{ level: "L1", endHour: 22 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "L1", night: 1, day: 0 },
	]);
});

test("ignores missing, empty, or invalid levels and non-object sessions", () => {
	const sessions = [
		{ endHour: 23 },
		{ level: "", endHour: 23 },
		{ level: "   ", endHour: 23 },
		{ level: null, endHour: 23 },
		{ level: undefined, endHour: 23 },
		{ level: Number.NaN, endHour: 23 },
		{ level: Number.POSITIVE_INFINITY, endHour: 23 },
		{ level: Number.NEGATIVE_INFINITY, endHour: 23 },
		{ level: true, endHour: 23 },
		{ level: {}, endHour: 23 },
		null,
		undefined,
		"L1",
		42,
		{ level: "P1", endHour: 23 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "P1", night: 1, day: 0 },
	]);
});

test("normalises finite numeric levels with String and merges matching levels", () => {
	const sessions = [
		{ level: 0, endHour: 22 },
		{ level: -1, endHour: 10 },
		{ level: 2, endHour: 3 },
		{ level: "2", endHour: 15 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "-1", night: 0, day: 1 },
		{ level: "0", night: 1, day: 0 },
		{ level: "2", night: 1, day: 1 },
	]);
});

test("sorts results by level ascending", () => {
	const sessions = [
		{ level: "C", endHour: 12 },
		{ level: "A", endHour: 23 },
		{ level: "B", endHour: 4 },
		{ level: "1", endHour: 8 },
	];

	assert.deepStrictEqual(levelNightExits(sessions), [
		{ level: "1", night: 0, day: 1 },
		{ level: "A", night: 1, day: 0 },
		{ level: "B", night: 1, day: 0 },
		{ level: "C", night: 0, day: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(levelNightExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(levelNightExits(null), []);
	assert.deepStrictEqual(levelNightExits(undefined), []);
	assert.deepStrictEqual(levelNightExits("L1"), []);
	assert.deepStrictEqual(levelNightExits(123), []);
	assert.deepStrictEqual(levelNightExits({ level: "L1", endHour: 22 }), []);
	assert.deepStrictEqual(levelNightExits(false), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ level: "B", endHour: 23 }),
		Object.freeze({ level: "A", endHour: 10 }),
		Object.freeze({ level: 1, endHour: 5 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = levelNightExits(sessions);

	assert.deepStrictEqual(result, [
		{ level: "1", night: 1, day: 0 },
		{ level: "A", night: 0, day: 1 },
		{ level: "B", night: 1, day: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
