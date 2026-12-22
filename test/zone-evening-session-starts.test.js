const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneEveningSessionStarts,
} = require("../src/lib/zone-evening-session-starts");

test("counts evening and other session starts per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 17 },
		{ zone: "A", startHour: 19 },
		{ zone: "A", startHour: 8 },
		{ zone: "B", startHour: 10 },
		{ zone: "B", startHour: 22 },
		{ zone: "C", startHour: 18 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "A", evening: 2, other: 1 },
		{ zone: "B", evening: 0, other: 2 },
		{ zone: "C", evening: 1, other: 0 },
	]);
});

test("classifies boundary hours 0, 16, 17, 20, 21, and 23 accurately", () => {
	const sessions = [
		{ zone: "Z", startHour: 0 },
		{ zone: "Z", startHour: 16 },
		{ zone: "Z", startHour: 17 },
		{ zone: "Z", startHour: 20 },
		{ zone: "Z", startHour: 21 },
		{ zone: "Z", startHour: 23 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "Z", evening: 2, other: 4 },
	]);
});

test("ignores out-of-range startHour values", () => {
	const sessions = [
		{ zone: "A", startHour: -1 },
		{ zone: "A", startHour: 24 },
		{ zone: "A", startHour: 100 },
		{ zone: "A", startHour: 18 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("ignores non-integer startHour values", () => {
	const sessions = [
		{ zone: "A", startHour: 17.5 },
		{ zone: "A", startHour: Number.NaN },
		{ zone: "A", startHour: Number.POSITIVE_INFINITY },
		{ zone: "A", startHour: Number.NEGATIVE_INFINITY },
		{ zone: "A", startHour: "18" },
		{ zone: "A", startHour: null },
		{ zone: "A", startHour: undefined },
		{ zone: "A", startHour: 20 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("normalises finite numeric zones and ignores non-finite or invalid zone types", () => {
	const sessions = [
		{ zone: 1, startHour: 17 },
		{ zone: " 1 ", startHour: 9 },
		{ zone: 0, startHour: 20 },
		{ zone: Number.NaN, startHour: 18 },
		{ zone: Number.POSITIVE_INFINITY, startHour: 18 },
		{ zone: Number.NEGATIVE_INFINITY, startHour: 18 },
		{ zone: null, startHour: 18 },
		{ zone: undefined, startHour: 18 },
		{ zone: true, startHour: 18 },
		{ zone: {}, startHour: 18 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "0", evening: 1, other: 0 },
		{ zone: "1", evening: 1, other: 1 },
	]);
});

test("ignores null and non-object records", () => {
	const sessions = [
		null,
		undefined,
		"A",
		42,
		true,
		{ zone: "A", startHour: 19 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "A", evening: 1, other: 0 },
	]);
});

test("ignores records whose zone is empty after trim", () => {
	const sessions = [
		{ zone: "", startHour: 18 },
		{ zone: "   ", startHour: 19 },
		{ zone: "\t\n ", startHour: 10 },
		{ zone: "  North  ", startHour: 18 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "North", evening: 1, other: 0 },
	]);
});

test("returns results sorted by zone ascending", () => {
	const sessions = [
		{ zone: "Zone-C", startHour: 18 },
		{ zone: "Zone-A", startHour: 10 },
		{ zone: "Zone-B", startHour: 19 },
	];

	assert.deepEqual(zoneEveningSessionStarts(sessions), [
		{ zone: "Zone-A", evening: 0, other: 1 },
		{ zone: "Zone-B", evening: 1, other: 0 },
		{ zone: "Zone-C", evening: 1, other: 0 },
	]);
});

test("returns an empty array for empty input", () => {
	assert.deepEqual(zoneEveningSessionStarts([]), []);
});

test("returns an empty array for non-array input", () => {
	for (const input of [null, undefined, "sessions", 123, {}, true]) {
		assert.deepEqual(zoneEveningSessionStarts(input), []);
	}
});

test("does not mutate the input array or session objects", () => {
	const sessions = [
		{ zone: "B", startHour: 18 },
		{ zone: "A", startHour: 9 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	zoneEveningSessionStarts(sessions);

	assert.deepEqual(sessions, snapshot);
});
