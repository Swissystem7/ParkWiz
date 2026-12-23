"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { hourlySessionEnds } = require("../src/lib/hourly-session-ends");

test("hourlySessionEnds counts session ends per hour and omits hours without ends", () => {
	const sessions = [
		{ spotId: "A1", endHour: 9 },
		{ spotId: "A2", endHour: 9 },
		{ spotId: "B1", endHour: 14 },
		{ spotId: "A1", endHour: 14 },
		{ spotId: "C3", endHour: 14 },
		{ spotId: "D4", endHour: 18 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [
		{ hour: 9, ends: 2 },
		{ hour: 14, ends: 3 },
		{ hour: 18, ends: 1 },
	]);
});

test("hourlySessionEnds includes boundary hours 0 and 23", () => {
	const sessions = [
		{ spotId: "A1", endHour: 23 },
		{ spotId: "A2", endHour: 0 },
		{ spotId: "B1", endHour: 23 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [
		{ hour: 0, ends: 1 },
		{ hour: 23, ends: 2 },
	]);
});

test("hourlySessionEnds ignores out-of-range hours", () => {
	const sessions = [
		{ spotId: "A1", endHour: -1 },
		{ spotId: "A2", endHour: -24 },
		{ spotId: "B1", endHour: 24 },
		{ spotId: "B2", endHour: 100 },
		{ spotId: "C1", endHour: 12 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [{ hour: 12, ends: 1 }]);
});

test("hourlySessionEnds ignores non-integer hours", () => {
	const sessions = [
		{ spotId: "A1", endHour: 8.5 },
		{ spotId: "A2", endHour: 0.1 },
		{ spotId: "A3", endHour: Number.NaN },
		{ spotId: "A4", endHour: Number.POSITIVE_INFINITY },
		{ spotId: "A5", endHour: Number.NEGATIVE_INFINITY },
		{ spotId: "A6", endHour: "8" },
		{ spotId: "A7", endHour: null },
		{ spotId: "A8", endHour: undefined },
		{ spotId: "A9", endHour: true },
		{ spotId: "B1", endHour: 8 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [{ hour: 8, ends: 1 }]);
});

test("hourlySessionEnds ignores missing, blank, or non-string spotId and non-object entries", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		42,
		{ endHour: 10 },
		{ spotId: "", endHour: 10 },
		{ spotId: "   ", endHour: 10 },
		{ spotId: null, endHour: 10 },
		{ spotId: 101, endHour: 10 },
		{ spotId: "S1", endHour: 10 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [{ hour: 10, ends: 1 }]);
});

test("hourlySessionEnds returns hours sorted ascending regardless of input order", () => {
	const sessions = [
		{ spotId: "S1", endHour: 22 },
		{ spotId: "S2", endHour: 3 },
		{ spotId: "S3", endHour: 15 },
		{ spotId: "S4", endHour: 7 },
		{ spotId: "S5", endHour: 3 },
	];

	assert.deepEqual(hourlySessionEnds(sessions), [
		{ hour: 3, ends: 2 },
		{ hour: 7, ends: 1 },
		{ hour: 15, ends: 1 },
		{ hour: 22, ends: 1 },
	]);
});

test("hourlySessionEnds returns empty array for empty input", () => {
	assert.deepEqual(hourlySessionEnds([]), []);
});

test("hourlySessionEnds returns empty array for non-array input", () => {
	assert.deepEqual(hourlySessionEnds(null), []);
	assert.deepEqual(hourlySessionEnds(undefined), []);
	assert.deepEqual(hourlySessionEnds({ spotId: "A1", endHour: 5 }), []);
	assert.deepEqual(hourlySessionEnds("sessions"), []);
	assert.deepEqual(hourlySessionEnds(123), []);
});

test("hourlySessionEnds does not mutate input array or session objects", () => {
	const sessions = [
		{ spotId: "Z1", endHour: 20 },
		{ spotId: "A1", endHour: 5 },
		{ spotId: "B1", endHour: 5 },
	];
	const snapshot = structuredClone(sessions);

	const result = hourlySessionEnds(sessions);

	assert.deepEqual(sessions, snapshot);
	assert.deepEqual(result, [
		{ hour: 5, ends: 2 },
		{ hour: 20, ends: 1 },
	]);
});
