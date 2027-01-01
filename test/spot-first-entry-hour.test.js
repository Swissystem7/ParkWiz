"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotFirstEntryHour } = require("../src/lib/spot-first-entry-hour");

test("finds earliest hour per spot across multiple occupancy events", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 14, 30, 0) },
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 0, 1, 16, 0, 0) },
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 8, 15, 0) }, // earlier
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ spotId: "B2", state: "occupied", at: Date.UTC(2026, 0, 1, 11, 0, 0) },
		{ spotId: "B2", state: "occupied", at: Date.UTC(2026, 0, 1, 9, 0, 0) },
	];
	const result = spotFirstEntryHour(events);
	assert.deepEqual(result, [
		{ spotId: "A1", earliestHour: 8 },
		{ spotId: "B2", earliestHour: 9 },
	]);
});

test("offsetMinutes shifts the hour correctly (positive offset)", () => {
	// Event at 22:00 UTC, offset +120 min (+2h) becomes 00:00 next day
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 22, 0, 0) },
	];
	const result = spotFirstEntryHour(events, 120);
	assert.deepEqual(result, [
		{ spotId: "A1", earliestHour: 0 },
	]);
});

test("offsetMinutes shifts the hour correctly (negative offset)", () => {
	// Event at 01:00 UTC, offset -180 min (-3h) becomes 22:00 previous day (hour 22)
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 1, 0, 0) },
	];
	const result = spotFirstEntryHour(events, -180);
	assert.deepEqual(result, [
		{ spotId: "A1", earliestHour: 22 },
	]);
});

test("free events and other states are ignored", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 0, 1, 6, 0, 0) },
		{ spotId: "A1", state: "unknown", at: Date.UTC(2026, 0, 1, 7, 0, 0) },
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 12, 0, 0) },
	];
	const result = spotFirstEntryHour(events);
	assert.deepEqual(result, [
		{ spotId: "A1", earliestHour: 12 },
	]);
});

test("malformed events are ignored", () => {
	const events = [
		null,
		undefined,
		"not-an-object",
		{ spotId: "", state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ spotId: "A1", state: "occupied", at: "not-a-number" },
		{ spotId: "A1", state: "occupied", at: NaN },
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
	];
	const result = spotFirstEntryHour(events);
	assert.deepEqual(result, [
		{ spotId: "A1", earliestHour: 10 },
	]);
});

test("ordering and ties: sorted by earliestHour ascending then spotId ascending", () => {
	const events = [
		{ spotId: "Z9", state: "occupied", at: Date.UTC(2026, 0, 1, 14, 0, 0) },
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ spotId: "B2", state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ spotId: "M5", state: "occupied", at: Date.UTC(2026, 0, 1, 8, 0, 0) },
	];
	const result = spotFirstEntryHour(events);
	assert.deepEqual(result, [
		{ spotId: "M5", earliestHour: 8 },
		{ spotId: "A1", earliestHour: 10 },
		{ spotId: "B2", earliestHour: 10 },
		{ spotId: "Z9", earliestHour: 14 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(spotFirstEntryHour(null), []);
	assert.deepEqual(spotFirstEntryHour(undefined), []);
	assert.deepEqual(spotFirstEntryHour({}), []);
	assert.deepEqual(spotFirstEntryHour("events"), []);
	assert.deepEqual(spotFirstEntryHour(123), []);
});

test("inputs are not mutated", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 10, 0, 0) },
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 0, 1, 8, 0, 0) },
	];
	const eventsClone = JSON.parse(JSON.stringify(events));
	spotFirstEntryHour(events, 60);
	assert.deepEqual(events, eventsClone);
});
