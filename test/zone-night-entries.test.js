const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneNightEntries } = require("../src/lib/zone-night-entries.js");

test("counts night and day parking entries per zone", () => {
	const sessions = [
		{ zone: "B", startHour: 23 }, // night
		{ zone: "B", startHour: 2 },  // night
		{ zone: "B", startHour: 10 }, // day
		{ zone: "A", startHour: 5 },  // night
		{ zone: "A", startHour: 12 }, // day
		{ zone: "A", startHour: 14 }, // day
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", night: 1, day: 2 },
		{ zone: "B", night: 2, day: 1 },
	]);
});

test("handles boundary hours 22, 21, 6, and 5 correctly", () => {
	const sessions = [
		{ zone: "ZoneX", startHour: 22 }, // night (>= 22)
		{ zone: "ZoneX", startHour: 21 }, // day
		{ zone: "ZoneX", startHour: 6 },  // day
		{ zone: "ZoneX", startHour: 5 },  // night (< 6)
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "ZoneX", night: 2, day: 2 },
	]);
});

test("ignores out of range startHour values (< 0 or > 23)", () => {
	const sessions = [
		{ zone: "ZoneA", startHour: -1 },
		{ zone: "ZoneA", startHour: 24 },
		{ zone: "ZoneA", startHour: 100 },
		{ zone: "ZoneA", startHour: 12 },
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "ZoneA", night: 0, day: 1 },
	]);
});

test("ignores non-integer startHour values (floats, strings, booleans, null)", () => {
	const sessions = [
		{ zone: "ZoneA", startHour: 22.5 },
		{ zone: "ZoneA", startHour: "12" },
		{ zone: "ZoneA", startHour: true },
		{ zone: "ZoneA", startHour: null },
		{ zone: "ZoneA", startHour: undefined },
		{ zone: "ZoneA", startHour: NaN },
		{ zone: "ZoneA", startHour: 10 },
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "ZoneA", night: 0, day: 1 },
	]);
});

test("ignores sessions with missing, empty, whitespace, or non-string zone", () => {
	const sessions = [
		{ startHour: 10 },
		{ zone: "", startHour: 10 },
		{ zone: "   ", startHour: 10 },
		{ zone: null, startHour: 10 },
		{ zone: undefined, startHour: 10 },
		{ zone: 123, startHour: 10 },
		{ zone: "North", startHour: 10 },
		null,
		undefined,
		123,
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "North", night: 0, day: 1 },
	]);
});

test("returns results sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Z-Zone", startHour: 12 },
		{ zone: "A-Zone", startHour: 12 },
		{ zone: "M-Zone", startHour: 12 },
		{ zone: "B-Zone", startHour: 12 },
	];

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A-Zone", night: 0, day: 1 },
		{ zone: "B-Zone", night: 0, day: 1 },
		{ zone: "M-Zone", night: 0, day: 1 },
		{ zone: "Z-Zone", night: 0, day: 1 },
	]);
});

test("returns empty array for empty input array", () => {
	assert.deepStrictEqual(zoneNightEntries([]), []);
});

test("returns empty array for non-array inputs", () => {
	assert.deepStrictEqual(zoneNightEntries(null), []);
	assert.deepStrictEqual(zoneNightEntries(undefined), []);
	assert.deepStrictEqual(zoneNightEntries("not-an-array"), []);
	assert.deepStrictEqual(zoneNightEntries(123), []);
	assert.deepStrictEqual(zoneNightEntries({ zone: "A", startHour: 10 }), []);
	assert.deepStrictEqual(zoneNightEntries(true), []);
});

test("does not mutate input sessions array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", startHour: 23 }),
		Object.freeze({ zone: "A", startHour: 10 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = zoneNightEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", night: 0, day: 1 },
		{ zone: "B", night: 1, day: 0 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
