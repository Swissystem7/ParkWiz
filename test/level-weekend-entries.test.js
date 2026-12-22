const assert = require("node:assert/strict");
const test = require("node:test");
const { levelWeekendEntries } = require("../src/lib/level-weekend-entries");

test("basic counting per level", () => {
	const sessions = [
		{ level: "A", startWeekday: 1 }, // weekday
		{ level: "A", startWeekday: 5 }, // weekend
		{ level: "B", startWeekday: 2 }, // weekday
		{ level: "B", startWeekday: 6 }, // weekend
		{ level: "B", startWeekday: 6 }, // weekend
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [
		{ level: "A", weekend: 1, weekday: 1 },
		{ level: "B", weekend: 2, weekday: 1 },
	]);
});

test("Friday and Saturday are weekend, Sunday is weekday", () => {
	const sessions = [
		{ level: "1", startWeekday: 0 }, // Sunday -> weekday
		{ level: "1", startWeekday: 5 }, // Friday -> weekend
		{ level: "1", startWeekday: 6 }, // Saturday -> weekend
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [{ level: "1", weekend: 2, weekday: 1 }]);
});

test("ignore out‑of‑range weekdays", () => {
	const sessions = [
		{ level: "X", startWeekday: -1 },
		{ level: "X", startWeekday: 7 },
		{ level: "X", startWeekday: 3 },
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [{ level: "X", weekend: 0, weekday: 1 }]);
});

test("ignore non‑integer weekdays", () => {
	const sessions = [
		{ level: "Y", startWeekday: 2.5 },
		{ level: "Y", startWeekday: "3" },
		{ level: "Y", startWeekday: 4 },
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [{ level: "Y", weekend: 0, weekday: 1 }]);
});

test("ignore entries with missing or empty level", () => {
	const sessions = [
		{ startWeekday: 1 },
		{ level: "", startWeekday: 2 },
		{ level: "   ", startWeekday: 3 },
		{ level: "Z", startWeekday: 1 },
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [{ level: "Z", weekend: 0, weekday: 1 }]);
});

test("numeric levels are stringified and sorted", () => {
	const sessions = [
		{ level: 10, startWeekday: 1 },
		{ level: 2, startWeekday: 5 },
		{ level: 2, startWeekday: 0 },
	];
	const res = levelWeekendEntries(sessions);
	assert.deepStrictEqual(res, [
		{ level: "10", weekend: 0, weekday: 1 },
		{ level: "2", weekend: 1, weekday: 1 },
	]);
});

test("empty array returns empty result", () => {
	assert.deepStrictEqual(levelWeekendEntries([]), []);
});

test("non‑array input returns empty result", () => {
	assert.deepStrictEqual(levelWeekendEntries(null), []);
	assert.deepStrictEqual(levelWeekendEntries(undefined), []);
	assert.deepStrictEqual(levelWeekendEntries({}), []);
});

test("input array is not mutated", () => {
	const original = [
		{ level: "A", startWeekday: 1 },
		{ level: "A", startWeekday: 5 },
	];
	const copy = JSON.parse(JSON.stringify(original));
	levelWeekendEntries(original);
	assert.deepStrictEqual(original, copy);
});
