"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneAfternoonSessionStarts,
} = require("../src/lib/zone-afternoon-session-starts");

test("counts afternoon starts per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 13, durationMinutes: 30 },
		{ zone: "A", startHour: 14, durationMinutes: 20 },
		{ zone: "B", startHour: 15, durationMinutes: 40 },
		{ zone: "B", startHour: 9, durationMinutes: 40 },
		{ zone: "A", startHour: 18, durationMinutes: 10 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 50 },
		{ zone: "B", starts: 1, totalMinutes: 40 },
	]);
});

test("sums durations per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 12, durationMinutes: 15 },
		{ zone: "A", startHour: 13, durationMinutes: 45 },
		{ zone: "A", startHour: 14, durationMinutes: 0 },
		{ zone: "B", startHour: 16, durationMinutes: 90 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 3, totalMinutes: 60 },
		{ zone: "B", starts: 1, totalMinutes: 90 },
	]);
});

test("includes hour 12 and 16 but excludes 11 and 17", () => {
	const sessions = [
		{ zone: "A", startHour: 11, durationMinutes: 10 },
		{ zone: "A", startHour: 12, durationMinutes: 10 },
		{ zone: "A", startHour: 16, durationMinutes: 10 },
		{ zone: "A", startHour: 17, durationMinutes: 10 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 20 },
	]);
});

test("ignores negative duration", () => {
	const sessions = [
		{ zone: "A", startHour: 13, durationMinutes: -5 },
		{ zone: "A", startHour: 13, durationMinutes: 30 },
		{ zone: "B", startHour: 14, durationMinutes: -1 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("ignores non-integer startHour", () => {
	const sessions = [
		{ zone: "A", startHour: 13.5, durationMinutes: 30 },
		{ zone: "A", startHour: "13", durationMinutes: 30 },
		{ zone: "A", startHour: 13, durationMinutes: 30 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("ignores missing or empty zone", () => {
	const sessions = [
		{ startHour: 13, durationMinutes: 30 },
		{ zone: "", startHour: 13, durationMinutes: 30 },
		{ zone: "   ", startHour: 13, durationMinutes: 30 },
		{ zone: 123, startHour: 13, durationMinutes: 30 },
		{ zone: "A", startHour: 13, durationMinutes: 30 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("sorts results by zone ascending", () => {
	const sessions = [
		{ zone: "C", startHour: 13, durationMinutes: 10 },
		{ zone: "A", startHour: 13, durationMinutes: 10 },
		{ zone: "B", startHour: 13, durationMinutes: 10 },
	];
	assert.deepStrictEqual(
		zoneAfternoonSessionStarts(sessions).map((row) => row.zone),
		["A", "B", "C"],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneAfternoonSessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneAfternoonSessionStarts(null), []);
	assert.deepStrictEqual(zoneAfternoonSessionStarts(undefined), []);
	assert.deepStrictEqual(zoneAfternoonSessionStarts("sessions"), []);
	assert.deepStrictEqual(zoneAfternoonSessionStarts({}), []);
	assert.deepStrictEqual(zoneAfternoonSessionStarts(42), []);
});

test("does not mutate inputs", () => {
	const sessions = [
		{ zone: "B", startHour: 13, durationMinutes: 30 },
		{ zone: "A", startHour: 11, durationMinutes: 20 },
		{ zone: "A", startHour: 15, durationMinutes: 10 },
	];
	const original = JSON.parse(JSON.stringify(sessions));
	zoneAfternoonSessionStarts(sessions);
	assert.deepStrictEqual(sessions, original);
});


test("non-object and array session entries are ignored", () => {
	const sessions = [
		null,
		undefined,
		"A",
		13,
		true,
		[{ zone: "B", startHour: 13, durationMinutes: 10 }],
		{ zone: "A", startHour: 13, durationMinutes: 30 },
	];
	assert.deepStrictEqual(zoneAfternoonSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});
