"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneWeekendSessionStarts,
} = require("../src/lib/zone-weekend-session-starts");

test("counts weekend and weekday session starts per zone", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "A", startDay: 0 },
			{ zone: "A", startDay: 6 },
			{ zone: "A", startDay: 3 },
			{ zone: "B", startDay: 6 },
			{ zone: "B", startDay: 2 },
			{ zone: "B", startDay: 4 },
		]),
		[
			{ zone: "A", weekend: 2, weekday: 1 },
			{ zone: "B", weekend: 1, weekday: 2 },
		],
	);
});

test("treats boundary days 0 and 6 as weekend and 1 and 5 as weekday", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "A", startDay: 0 },
			{ zone: "A", startDay: 1 },
			{ zone: "A", startDay: 5 },
			{ zone: "A", startDay: 6 },
		]),
		[{ zone: "A", weekend: 2, weekday: 2 }],
	);
});

test("ignores out of range start days", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "A", startDay: -1 },
			{ zone: "A", startDay: 7 },
			{ zone: "A", startDay: 100 },
			{ zone: "A", startDay: 0 },
		]),
		[{ zone: "A", weekend: 1, weekday: 0 }],
	);
});

test("ignores non-integer start days", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "A", startDay: 1.5 },
			{ zone: "A", startDay: "0" },
			{ zone: "A", startDay: null },
			{ zone: "A", startDay: undefined },
			{ zone: "A", startDay: NaN },
			{ zone: "A" },
			{ zone: "A", startDay: 2 },
		]),
		[{ zone: "A", weekend: 0, weekday: 1 }],
	);
});

test("normalises numeric zones and trims string zones", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: 7, startDay: 0 },
			{ zone: " 7 ", startDay: 1 },
			{ zone: " A ", startDay: 6 },
		]),
		[
			{ zone: "7", weekend: 1, weekday: 1 },
			{ zone: "A", weekend: 1, weekday: 0 },
		],
	);
});

test("ignores non-finite numeric zones and other zone types", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: NaN, startDay: 0 },
			{ zone: Infinity, startDay: 0 },
			{ zone: true, startDay: 0 },
			{ zone: {}, startDay: 0 },
			{ zone: "A", startDay: 0 },
		]),
		[{ zone: "A", weekend: 1, weekday: 0 }],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			null,
			undefined,
			1,
			"session",
			true,
			{ zone: "A", startDay: 6 },
		]),
		[{ zone: "A", weekend: 1, weekday: 0 }],
	);
});

test("ignores zones that are empty after trim", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "", startDay: 0 },
			{ zone: "   ", startDay: 6 },
			{ zone: "B", startDay: 6 },
		]),
		[{ zone: "B", weekend: 1, weekday: 0 }],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneWeekendSessionStarts([
			{ zone: "C", startDay: 1 },
			{ zone: "A", startDay: 0 },
			{ zone: "B", startDay: 6 },
		]),
		[
			{ zone: "A", weekend: 1, weekday: 0 },
			{ zone: "B", weekend: 1, weekday: 0 },
			{ zone: "C", weekend: 0, weekday: 1 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneWeekendSessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneWeekendSessionStarts(null), []);
	assert.deepStrictEqual(zoneWeekendSessionStarts(undefined), []);
	assert.deepStrictEqual(zoneWeekendSessionStarts("sessions"), []);
	assert.deepStrictEqual(zoneWeekendSessionStarts({}), []);
	assert.deepStrictEqual(zoneWeekendSessionStarts(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ zone: " A ", startDay: 0 },
		{ zone: 7, startDay: 3 },
		{ zone: "B", startDay: 9 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneWeekendSessionStarts(sessions);

	assert.deepStrictEqual(sessions, original);
});
