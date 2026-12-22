const test = require("node:test");
const assert = require("node:assert/strict");
const { levelEveningEntries } = require("../src/lib/level-evening-entries");

test("counts evening and other entries per level", () => {
	const sessions = [
		{ level: "A", startHour: 18 },
		{ level: "A", startHour: 20 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 17 },
		{ level: "B", startHour: 12 },
		{ level: "B", startHour: 13 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "A", evening: 2, other: 1 },
		{ level: "B", evening: 1, other: 2 },
	]);
});

test("treats 17 and 21 as evening and 16 and 22 as other", () => {
	const sessions = [
		{ level: "L1", startHour: 17 },
		{ level: "L1", startHour: 21 },
		{ level: "L1", startHour: 16 },
		{ level: "L1", startHour: 22 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "L1", evening: 2, other: 2 },
	]);
});

test("ignores out of range hours", () => {
	const sessions = [
		{ level: "A", startHour: -1 },
		{ level: "A", startHour: 24 },
		{ level: "A", startHour: 100 },
		{ level: "A", startHour: 18 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("ignores non-integer hours", () => {
	const sessions = [
		{ level: "A", startHour: 17.5 },
		{ level: "A", startHour: 18.2 },
		{ level: "A", startHour: "18" },
		{ level: "A", startHour: NaN },
		{ level: "A", startHour: null },
		{ level: "A", startHour: 19 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("ignores sessions with missing or invalid level", () => {
	const sessions = [
		{ startHour: 18 },
		{ level: "", startHour: 18 },
		{ level: "   ", startHour: 18 },
		{ level: null, startHour: 18 },
		{ level: undefined, startHour: 18 },
		{ level: NaN, startHour: 18 },
		{ level: Infinity, startHour: 18 },
		{ level: true, startHour: 18 },
		{ level: "B", startHour: 18 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "B", evening: 1, other: 0 },
	]);
});

test("normalises numeric levels with String and merges with string levels", () => {
	const sessions = [
		{ level: 1, startHour: 18 },
		{ level: "1", startHour: 10 },
		{ level: 2, startHour: 21 },
		{ level: 2, startHour: 8 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "1", evening: 1, other: 1 },
		{ level: "2", evening: 1, other: 1 },
	]);
});

test("sorts results by level ascending", () => {
	const sessions = [
		{ level: "C", startHour: 18 },
		{ level: "A", startHour: 9 },
		{ level: "B", startHour: 20 },
		{ level: "A", startHour: 19 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "A", evening: 1, other: 1 },
		{ level: "B", evening: 1, other: 0 },
		{ level: "C", evening: 1, other: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(levelEveningEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(levelEveningEntries(null), []);
	assert.deepStrictEqual(levelEveningEntries(undefined), []);
	assert.deepStrictEqual(levelEveningEntries("A"), []);
	assert.deepStrictEqual(levelEveningEntries(42), []);
	assert.deepStrictEqual(
		levelEveningEntries({ level: "A", startHour: 18 }),
		[],
	);
	assert.deepStrictEqual(levelEveningEntries(true), []);
});

test("ignores invalid sessions", () => {
	const sessions = [
		null,
		undefined,
		"session",
		42,
		{ level: "A" },
		{ startHour: 18 },
		{ level: "A", startHour: 18 },
	];

	assert.deepStrictEqual(levelEveningEntries(sessions), [
		{ level: "A", evening: 1, other: 0 },
	]);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ level: "B", startHour: 18 }),
		Object.freeze({ level: "A", startHour: 9 }),
		Object.freeze({ level: "B", startHour: 10 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = levelEveningEntries(sessions);

	assert.deepStrictEqual(result, [
		{ level: "A", evening: 0, other: 1 },
		{ level: "B", evening: 1, other: 1 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
