"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotLastExitHour } = require("../src/lib/spot-last-exit-hour");

test("latest hour per spot (takes max hour)", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 9, 0, 0) },
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 17, 30, 0) },
		{ spotId: "B1", state: "free", at: Date.UTC(2026, 11, 19, 12, 0, 0) },
	];
	const result = spotLastExitHour(events);
	assert.deepEqual(result, [
		{ spotId: "A1", latestHour: 17 },
		{ spotId: "B1", latestHour: 12 },
	]);
});

test("offset shifts hour", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 22, 0, 0) },
	];
	const result = spotLastExitHour(events, 120);
	assert.deepEqual(result, [{ spotId: "A1", latestHour: 0 }]);
});

test("negative offset shifts hour", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 1, 0, 0) },
	];
	const result = spotLastExitHour(events, -120);
	assert.deepEqual(result, [{ spotId: "A1", latestHour: 23 }]);
});

test("occupied and other states are ignored", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 11, 19, 15, 0, 0) },
		{ spotId: "A1", state: "unknown", at: Date.UTC(2026, 11, 19, 16, 0, 0) },
		{ spotId: "B1", state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
	];
	const result = spotLastExitHour(events);
	assert.deepEqual(result, [{ spotId: "B1", latestHour: 10 }]);
});

test("malformed events are ignored", () => {
	const events = [
		null,
		undefined,
		"not-an-object",
		{ state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
		{ spotId: "", state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
		{ spotId: 123, state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "free", at: "not-a-number" },
		{ spotId: "A1", state: "free", at: Number.NaN },
		{ spotId: "C1", state: "free", at: Date.UTC(2026, 11, 19, 14, 0, 0) },
	];
	const result = spotLastExitHour(events);
	assert.deepEqual(result, [{ spotId: "C1", latestHour: 14 }]);
});

test("ordering and ties (latestHour desc, spotId asc)", () => {
	const events = [
		{ spotId: "Z9", state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 15, 0, 0) },
		{ spotId: "B2", state: "free", at: Date.UTC(2026, 11, 19, 15, 0, 0) },
		{ spotId: "M5", state: "free", at: Date.UTC(2026, 11, 19, 8, 0, 0) },
	];
	const result = spotLastExitHour(events);
	assert.deepEqual(result, [
		{ spotId: "A1", latestHour: 15 },
		{ spotId: "B2", latestHour: 15 },
		{ spotId: "Z9", latestHour: 10 },
		{ spotId: "M5", latestHour: 8 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(spotLastExitHour(null), []);
	assert.deepEqual(spotLastExitHour(undefined), []);
	assert.deepEqual(spotLastExitHour({}), []);
	assert.deepEqual(spotLastExitHour("events"), []);
	assert.deepEqual(spotLastExitHour(123), []);
});

test("inputs are not mutated", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 11, 19, 10, 0, 0) },
	];
	const eventsCopy = JSON.parse(JSON.stringify(events));
	spotLastExitHour(events, 60);
	assert.deepEqual(events, eventsCopy);
});

test("exits outside the representable date range are skipped", () => {
	assert.deepEqual(spotLastExitHour([{ spotId: "A", state: "free", at: 9e15 }]), spotLastExitHour([]));
});
