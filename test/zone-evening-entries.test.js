const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneEveningEntries } = require("../src/lib/zone-evening-entries");

test("counts evening and other entries per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 18 },
		{ zone: "A", startHour: 20 },
		{ zone: "A", startHour: 9 },
		{ zone: "B", startHour: 8 },
		{ zone: "B", startHour: 14 },
		{ zone: "C", startHour: 19 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "A", evening: 2, other: 1 },
		{ zone: "B", evening: 0, other: 2 },
		{ zone: "C", evening: 1, other: 0 },
	]);
});

test("handles evening boundary hours 16, 17, 21, and 22 accurately", () => {
	const sessions = [
		{ zone: "Z", startHour: 0 },
		{ zone: "Z", startHour: 16 },
		{ zone: "Z", startHour: 17 },
		{ zone: "Z", startHour: 21 },
		{ zone: "Z", startHour: 22 },
		{ zone: "Z", startHour: 23 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "Z", evening: 2, other: 4 },
	]);
});

test("ignores sessions with out-of-range startHour", () => {
	const sessions = [
		{ zone: "A", startHour: -1 },
		{ zone: "A", startHour: 24 },
		{ zone: "A", startHour: 100 },
		{ zone: "A", startHour: -20 },
		{ zone: "A", startHour: 18 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("ignores sessions with non-integer startHour", () => {
	const sessions = [
		{ zone: "A", startHour: 17.5 },
		{ zone: "A", startHour: 10.1 },
		{ zone: "A", startHour: Number.NaN },
		{ zone: "A", startHour: Number.POSITIVE_INFINITY },
		{ zone: "A", startHour: "18" },
		{ zone: "A", startHour: null },
		{ zone: "A", startHour: undefined },
		{ zone: "A" },
		{ zone: "A", startHour: 17 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("ignores sessions with missing, empty, or non-string zone and invalid items", () => {
	const sessions = [
		{ startHour: 18 },
		{ zone: "", startHour: 18 },
		{ zone: "   ", startHour: 19 },
		{ zone: null, startHour: 20 },
		{ zone: 123, startHour: 21 },
		null,
		undefined,
		"A",
		42,
		{ zone: "North", startHour: 19 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "North", evening: 1, other: 0 },
	]);
});

test("sorts results by zone ascending", () => {
	const sessions = [
		{ zone: "West", startHour: 18 },
		{ zone: "East", startHour: 10 },
		{ zone: "North", startHour: 21 },
		{ zone: "Central", startHour: 17 },
	];

	assert.deepStrictEqual(zoneEveningEntries(sessions), [
		{ zone: "Central", evening: 1, other: 0 },
		{ zone: "East", evening: 0, other: 1 },
		{ zone: "North", evening: 1, other: 0 },
		{ zone: "West", evening: 1, other: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneEveningEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneEveningEntries(null), []);
	assert.deepStrictEqual(zoneEveningEntries(undefined), []);
	assert.deepStrictEqual(zoneEveningEntries("A"), []);
	assert.deepStrictEqual(zoneEveningEntries(123), []);
	assert.deepStrictEqual(zoneEveningEntries({ zone: "A", startHour: 18 }), []);
	assert.deepStrictEqual(zoneEveningEntries(true), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", startHour: 19 }),
		Object.freeze({ zone: "A", startHour: 10 }),
		Object.freeze({ zone: "B", startHour: 22 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = zoneEveningEntries(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", evening: 0, other: 1 },
		{ zone: "B", evening: 1, other: 1 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
