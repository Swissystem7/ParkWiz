"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	spotAfternoonSessionStarts,
} = require("../src/lib/spot-afternoon-session-starts");

test("counts afternoon and other session starts per spot", () => {
	const sessions = [
		{ spot: "A1", startHour: 14 },
		{ spot: "A1", startHour: 15 },
		{ spot: "A1", startHour: 9 },
		{ spot: "B2", startHour: 18 },
		{ spot: "B2", startHour: 16 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "A1", afternoon: 2, other: 1 },
		{ spot: "B2", afternoon: 1, other: 1 },
	]);
});

test("handles boundary hours 0, 13, 14, 16, 17, and 23", () => {
	const sessions = [
		{ spot: "S1", startHour: 0 },
		{ spot: "S1", startHour: 13 },
		{ spot: "S1", startHour: 14 },
		{ spot: "S1", startHour: 16 },
		{ spot: "S1", startHour: 17 },
		{ spot: "S1", startHour: 23 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "S1", afternoon: 2, other: 4 },
	]);
});

test("ignores out of range hours", () => {
	const sessions = [
		{ spot: "A1", startHour: -1 },
		{ spot: "A1", startHour: 24 },
		{ spot: "A1", startHour: 100 },
		{ spot: "A1", startHour: 15 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "A1", afternoon: 1, other: 0 },
	]);
});

test("ignores non-integer hours", () => {
	const sessions = [
		{ spot: "A1", startHour: 14.5 },
		{ spot: "A1", startHour: Number.NaN },
		{ spot: "A1", startHour: Number.POSITIVE_INFINITY },
		{ spot: "A1", startHour: "15" },
		{ spot: "A1", startHour: null },
		{ spot: "A1", startHour: undefined },
		{ spot: "A1", startHour: 10 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "A1", afternoon: 0, other: 1 },
	]);
});

test("normalises finite numeric spots and ignores non-finite numbers", () => {
	const sessions = [
		{ spot: 12, startHour: 14 },
		{ spot: " 12 ", startHour: 8 },
		{ spot: 0, startHour: 16 },
		{ spot: Number.NaN, startHour: 15 },
		{ spot: Number.POSITIVE_INFINITY, startHour: 15 },
		{ spot: Number.NEGATIVE_INFINITY, startHour: 15 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "0", afternoon: 1, other: 0 },
		{ spot: "12", afternoon: 1, other: 1 },
	]);
});

test("ignores null and non-object records", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		42,
		true,
		{ spot: "A1", startHour: 14 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "A1", afternoon: 1, other: 0 },
	]);
});

test("ignores records whose spot is empty after trim or unsupported type", () => {
	const sessions = [
		{ spot: "", startHour: 14 },
		{ spot: "   ", startHour: 15 },
		{ spot: "\t\n", startHour: 16 },
		{ spot: null, startHour: 14 },
		{ spot: undefined, startHour: 14 },
		{ spot: {}, startHour: 14 },
		{ spot: "  C3  ", startHour: 15 },
	];

	assert.deepEqual(spotAfternoonSessionStarts(sessions), [
		{ spot: "C3", afternoon: 1, other: 0 },
	]);
});

test("sorts results by spot ascending", () => {
	const sessions = [
		{ spot: "Z9", startHour: 15 },
		{ spot: "A1", startHour: 9 },
		{ spot: "M5", startHour: 14 },
		{ spot: "B2", startHour: 20 },
	];

	assert.deepEqual(
		spotAfternoonSessionStarts(sessions).map((entry) => entry.spot),
		["A1", "B2", "M5", "Z9"],
	);
});

test("returns empty array for empty input", () => {
	assert.deepEqual(spotAfternoonSessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(spotAfternoonSessionStarts(null), []);
	assert.deepEqual(spotAfternoonSessionStarts(undefined), []);
	assert.deepEqual(spotAfternoonSessionStarts({}), []);
	assert.deepEqual(spotAfternoonSessionStarts("sessions"), []);
	assert.deepEqual(spotAfternoonSessionStarts(123), []);
});

test("does not mutate input array or records", () => {
	const sessions = [
		{ spot: " B2 ", startHour: 14 },
		{ spot: 7, startHour: 22 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	spotAfternoonSessionStarts(sessions);

	assert.deepEqual(sessions, snapshot);
});
