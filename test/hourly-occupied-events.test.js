"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { hourlyOccupiedEvents } = require("../src/lib/hourly-occupied-events.js");

test("counts per hour", () => {
	const events = [
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 8, 15, 0) },
		{ spotId: "A-02", state: "occupied", at: Date.UTC(2026, 5, 1, 8, 45, 0) },
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 14, 30, 0) },
	];
	const result = hourlyOccupiedEvents(events);
	assert.equal(result.length, 24);
	assert.equal(result[8], 2);
	assert.equal(result[14], 1);
	assert.equal(result[0], 0);
});

test("offset shifts hours", () => {
	const events = [
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 7, 30, 0) },
	];
	const resultNoOffset = hourlyOccupiedEvents(events, 0);
	assert.equal(resultNoOffset[7], 1);

	const resultWithOffset = hourlyOccupiedEvents(events, 60);
	assert.equal(resultWithOffset[8], 1);
	assert.equal(resultWithOffset[7], 0);
});

test("negative offset", () => {
	const events = [
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 9, 30, 0) },
	];
	const result = hourlyOccupiedEvents(events, -120);
	assert.equal(result[7], 1);
	assert.equal(result[9], 0);
});

test("free events ignored", () => {
	const events = [
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 10, 0, 0) },
		{ spotId: "A-01", state: "free", at: Date.UTC(2026, 5, 1, 11, 0, 0) },
		{ spotId: "A-02", state: "unknown", at: Date.UTC(2026, 5, 1, 10, 30, 0) },
	];
	const result = hourlyOccupiedEvents(events);
	assert.equal(result[10], 1);
	assert.equal(result[11], 0);
});

test("malformed ignored", () => {
	const events = [
		null,
		undefined,
		"not an object",
		{ spotId: "A-01", state: "occupied" },
		{ spotId: "A-01", state: "occupied", at: "not a number" },
		{ spotId: "A-01", state: "occupied", at: Number.NaN },
		{ spotId: "A-01", state: 123, at: Date.UTC(2026, 5, 1, 10, 0, 0) },
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 10, 0, 0) },
	];
	const result = hourlyOccupiedEvents(events);
	assert.equal(result[10], 1);
});

test("hour wrap across midnight", () => {
	const events = [
		{ spotId: "A-01", state: "occupied", at: Date.UTC(2026, 5, 1, 23, 30, 0) },
	];
	const result = hourlyOccupiedEvents(events, 120);
	assert.equal(result[1], 1);
	assert.equal(result[23], 0);
});

test("non-array input", () => {
	assert.deepEqual(hourlyOccupiedEvents(null), new Array(24).fill(0));
	assert.deepEqual(hourlyOccupiedEvents(undefined), new Array(24).fill(0));
	assert.deepEqual(hourlyOccupiedEvents({}), new Array(24).fill(0));
	assert.deepEqual(hourlyOccupiedEvents("events"), new Array(24).fill(0));
});

test("inputs not mutated", () => {
	const at = Date.UTC(2026, 5, 1, 10, 0, 0);
	const events = [
		{ spotId: "A-01", state: "occupied", at },
		{ spotId: "A-02", state: "free", at },
	];
	const eventsCopy = JSON.parse(JSON.stringify(events));
	hourlyOccupiedEvents(events, 60);
	assert.deepEqual(events, eventsCopy);
});
