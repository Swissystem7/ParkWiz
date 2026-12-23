"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneWeekdayEntries } = require("../src/lib/zone-weekday-entries.js");

test("counts entries per weekday per zone correctly", () => {
	const sessions = [
		{ zone: "A", startWeekday: 0 },
		{ zone: "A", startWeekday: 0 },
		{ zone: "A", startWeekday: 1 },
		{ zone: "B", startWeekday: 6 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "A", weekdays: [2, 1, 0, 0, 0, 0, 0] },
		{ zone: "B", weekdays: [0, 0, 0, 0, 0, 0, 1] },
	]);
});

test("handles boundary weekdays 0 and 6", () => {
	const sessions = [
		{ zone: "North", startWeekday: 0 },
		{ zone: "North", startWeekday: 6 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "North", weekdays: [1, 0, 0, 0, 0, 0, 1] },
	]);
});

test("ignores out of range weekday", () => {
	const sessions = [
		{ zone: "A", startWeekday: -1 },
		{ zone: "A", startWeekday: 7 },
		{ zone: "A", startWeekday: 3 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "A", weekdays: [0, 0, 0, 1, 0, 0, 0] },
	]);
});

test("ignores non-integer weekday", () => {
	const sessions = [
		{ zone: "A", startWeekday: 1.5 },
		{ zone: "A", startWeekday: "2" },
		{ zone: "A", startWeekday: null },
		{ zone: "A", startWeekday: 2 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "A", weekdays: [0, 0, 1, 0, 0, 0, 0] },
	]);
});

test("ignores missing zone or non-string zone", () => {
	const sessions = [
		{ startWeekday: 1 },
		{ zone: "", startWeekday: 1 },
		{ zone: 123, startWeekday: 1 },
		{ zone: "Valid", startWeekday: 1 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "Valid", weekdays: [0, 1, 0, 0, 0, 0, 0] },
	]);
});

test("sorts zones by zone ascending", () => {
	const sessions = [
		{ zone: "Zeta", startWeekday: 0 },
		{ zone: "Alpha", startWeekday: 0 },
		{ zone: "Gamma", startWeekday: 0 },
	];

	const res = zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(res, [
		{ zone: "Alpha", weekdays: [1, 0, 0, 0, 0, 0, 0] },
		{ zone: "Gamma", weekdays: [1, 0, 0, 0, 0, 0, 0] },
		{ zone: "Zeta", weekdays: [1, 0, 0, 0, 0, 0, 0] },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekdayEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekdayEntries(null), []);
	assert.deepStrictEqual(zoneWeekdayEntries(undefined), []);
	assert.deepStrictEqual(zoneWeekdayEntries("sessions"), []);
	assert.deepStrictEqual(zoneWeekdayEntries({}), []);
});

test("does not mutate inputs", () => {
	const sessions = [
		{ zone: "A", startWeekday: 2 },
		{ zone: "B", startWeekday: 4 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneWeekdayEntries(sessions);
	assert.deepStrictEqual(sessions, original);
});

test("non-object sessions are skipped", () => {
	assert.deepEqual(zoneWeekdayEntries([null, 0, "A"]), []);
});
