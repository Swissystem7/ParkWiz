"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotAfternoonEntries } = require("../src/lib/spot-afternoon-entries");

test("counts afternoon and other entries per spot", () => {
	const sessions = [
		{ spotId: "A1", startHour: 9 },
		{ spotId: "A1", startHour: 13 },
		{ spotId: "A1", startHour: 15 },
		{ spotId: "B2", startHour: 8 },
		{ spotId: "B2", startHour: 20 },
	];

	assert.deepEqual(spotAfternoonEntries(sessions), [
		{ spotId: "A1", afternoon: 2, other: 1 },
		{ spotId: "B2", afternoon: 0, other: 2 },
	]);
});

test("handles boundary hours 11, 12, 16, and 17", () => {
	const sessions = [
		{ spotId: "S1", startHour: 11 },
		{ spotId: "S1", startHour: 12 },
		{ spotId: "S1", startHour: 16 },
		{ spotId: "S1", startHour: 17 },
		{ spotId: "S2", startHour: 0 },
		{ spotId: "S2", startHour: 23 },
	];

	assert.deepEqual(spotAfternoonEntries(sessions), [
		{ spotId: "S1", afternoon: 2, other: 2 },
		{ spotId: "S2", afternoon: 0, other: 2 },
	]);
});

test("ignores out of range hours", () => {
	const sessions = [
		{ spotId: "A1", startHour: -1 },
		{ spotId: "A1", startHour: 24 },
		{ spotId: "A1", startHour: 100 },
		{ spotId: "A1", startHour: 14 },
		{ spotId: "B1", startHour: -5 },
	];

	assert.deepEqual(spotAfternoonEntries(sessions), [
		{ spotId: "A1", afternoon: 1, other: 0 },
	]);
});

test("ignores non-integer hours", () => {
	const sessions = [
		{ spotId: "A1", startHour: 12.5 },
		{ spotId: "A1", startHour: Number.NaN },
		{ spotId: "A1", startHour: Number.POSITIVE_INFINITY },
		{ spotId: "A1", startHour: "13" },
		{ spotId: "A1", startHour: null },
		{ spotId: "A1", startHour: undefined },
		{ spotId: "A1", startHour: 15 },
	];

	assert.deepEqual(spotAfternoonEntries(sessions), [
		{ spotId: "A1", afternoon: 1, other: 0 },
	]);
});

test("ignores missing or invalid spotId and non-object sessions", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		42,
		{ startHour: 13 },
		{ spotId: "", startHour: 13 },
		{ spotId: "   ", startHour: 14 },
		{ spotId: 123, startHour: 14 },
		{ spotId: "C3", startHour: 12 },
	];

	assert.deepEqual(spotAfternoonEntries(sessions), [
		{ spotId: "C3", afternoon: 1, other: 0 },
	]);
});

test("sorts results by spotId ascending", () => {
	const sessions = [
		{ spotId: "Z9", startHour: 13 },
		{ spotId: "A1", startHour: 10 },
		{ spotId: "M5", startHour: 16 },
	];

	assert.deepEqual(
		spotAfternoonEntries(sessions).map((item) => item.spotId),
		["A1", "M5", "Z9"],
	);
});

test("returns empty array for empty input", () => {
	assert.deepEqual(spotAfternoonEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(spotAfternoonEntries(null), []);
	assert.deepEqual(spotAfternoonEntries(undefined), []);
	assert.deepEqual(spotAfternoonEntries({}), []);
	assert.deepEqual(spotAfternoonEntries("sessions"), []);
	assert.deepEqual(spotAfternoonEntries(123), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		{ spotId: "B1", startHour: 12 },
		{ spotId: "A1", startHour: 18 },
	];
	const snapshot = structuredClone(sessions);

	spotAfternoonEntries(sessions);

	assert.deepEqual(sessions, snapshot);
});
