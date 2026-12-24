const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneWeekendEntries } = require("../src/lib/zone-weekend-entries");

test("weekend and weekday counts per zone", () => {
	const sessions = [
		{ zone: "A", startWeekday: 0 }, // Sunday -> weekday
		{ zone: "A", startWeekday: 5 }, // Friday -> weekend
		{ zone: "A", startWeekday: 1 }, // Monday -> weekday
		{ zone: "B", startWeekday: 6 }, // Saturday -> weekend
		{ zone: "B", startWeekday: 6 }, // Saturday -> weekend
		{ zone: "B", startWeekday: 2 }, // Tuesday -> weekday
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "A", weekend: 1, weekday: 2 },
		{ zone: "B", weekend: 2, weekday: 1 },
	]);
});

test("Friday and Saturday counted as weekend", () => {
	const sessions = [
		{ zone: "X", startWeekday: 5 },
		{ zone: "X", startWeekday: 6 },
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "X", weekend: 2, weekday: 0 },
	]);
});

test("Sunday counted as weekday", () => {
	const sessions = [
		{ zone: "Y", startWeekday: 0 },
		{ zone: "Y", startWeekday: 1 },
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "Y", weekend: 0, weekday: 2 },
	]);
});

test("out of range weekday ignored", () => {
	const sessions = [
		{ zone: "Z", startWeekday: -1 },
		{ zone: "Z", startWeekday: 7 },
		{ zone: "Z", startWeekday: 10 },
		{ zone: "Z", startWeekday: 3 }, // valid weekday
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "Z", weekend: 0, weekday: 1 },
	]);
});

test("non-integer weekday ignored", () => {
	const sessions = [
		{ zone: "W", startWeekday: 1.5 },
		{ zone: "W", startWeekday: "5" },
		{ zone: "W", startWeekday: null },
		{ zone: "W", startWeekday: undefined },
		{ zone: "W", startWeekday: true },
		{ zone: "W", startWeekday: 4 }, // valid weekday
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "W", weekend: 0, weekday: 1 },
	]);
});

test("missing zone ignored", () => {
	const sessions = [
		{ startWeekday: 5 },
		{ zone: "", startWeekday: 5 },
		{ zone: "   ", startWeekday: 5 },
		{ zone: null, startWeekday: 5 },
		{ zone: 123, startWeekday: 5 },
		null,
		undefined,
		"session",
		{ zone: "Valid", startWeekday: 5 },
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "Valid", weekend: 1, weekday: 0 },
	]);
});

test("sorted by zone ascending", () => {
	const sessions = [
		{ zone: "C", startWeekday: 0 },
		{ zone: "A", startWeekday: 0 },
		{ zone: "B", startWeekday: 0 },
	];

	assert.deepStrictEqual(zoneWeekendEntries(sessions), [
		{ zone: "A", weekend: 0, weekday: 1 },
		{ zone: "B", weekend: 0, weekday: 1 },
		{ zone: "C", weekend: 0, weekday: 1 },
	]);
});

test("empty input", () => {
	assert.deepStrictEqual(zoneWeekendEntries([]), []);
});

test("non-array input", () => {
	assert.deepStrictEqual(zoneWeekendEntries(null), []);
	assert.deepStrictEqual(zoneWeekendEntries(undefined), []);
	assert.deepStrictEqual(zoneWeekendEntries("sessions"), []);
	assert.deepStrictEqual(zoneWeekendEntries(123), []);
	assert.deepStrictEqual(zoneWeekendEntries({ zone: "A", startWeekday: 0 }), []);
	assert.deepStrictEqual(zoneWeekendEntries(true), []);
});

test("inputs not mutated", () => {
	const sessions = [
		Object.freeze({ zone: "B", startWeekday: 5 }),
		Object.freeze({ zone: "A", startWeekday: 0 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = zoneWeekendEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", weekend: 0, weekday: 1 },
		{ zone: "B", weekend: 1, weekday: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
