const test = require("node:test");
const assert = require("node:assert/strict");
const { hourlyFreeEvents } = require("../src/lib/hourly-free-events.js");

function makeExpected(overrides = {}) {
	const expected = new Array(24).fill(0);
	for (const [hour, count] of Object.entries(overrides)) {
		expected[Number(hour)] = count;
	}
	return expected;
}

test("counts free events per UTC hour of day", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 5, 10, 0, 5, 0) },
		{ spotId: "A2", state: "free", at: Date.UTC(2026, 5, 10, 8, 15, 0) },
		{ spotId: "A3", state: "free", at: Date.UTC(2026, 5, 11, 8, 59, 59) },
		{ spotId: "B1", state: "free", at: Date.UTC(2026, 5, 12, 17, 0, 0) },
		{ spotId: "B2", state: "free", at: Date.UTC(2026, 5, 12, 23, 30, 0) },
	];

	const result = hourlyFreeEvents(events);
	assert.equal(result.length, 24);
	assert.deepEqual(result, makeExpected({ 0: 1, 8: 2, 17: 1, 23: 1 }));
});

test("positive offsetMinutes shifts hours forward", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 5, 10, 6, 0, 0) },
		{ spotId: "A2", state: "free", at: Date.UTC(2026, 5, 10, 10, 45, 0) },
	];

	assert.deepEqual(
		hourlyFreeEvents(events, 120),
		makeExpected({ 8: 1, 12: 1 }),
	);
	assert.deepEqual(hourlyFreeEvents(events, 90), makeExpected({ 7: 1, 12: 1 }));
});

test("negative offsetMinutes shifts hours backward", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 5, 10, 14, 10, 0) },
		{ spotId: "A2", state: "free", at: Date.UTC(2026, 5, 10, 14, 50, 0) },
	];

	assert.deepEqual(hourlyFreeEvents(events, -180), makeExpected({ 11: 2 }));
	assert.deepEqual(
		hourlyFreeEvents(events, -30),
		makeExpected({ 13: 1, 14: 1 }),
	);
});

test("ignores occupied and non-free states", () => {
	const events = [
		{ spotId: "A1", state: "occupied", at: Date.UTC(2026, 5, 10, 9, 0, 0) },
		{ spotId: "A2", state: "unknown", at: Date.UTC(2026, 5, 10, 9, 15, 0) },
		{ spotId: "A3", state: "FREE", at: Date.UTC(2026, 5, 10, 9, 30, 0) },
		{ spotId: "A4", state: "", at: Date.UTC(2026, 5, 10, 9, 45, 0) },
		{ spotId: "A5", state: "free", at: Date.UTC(2026, 5, 10, 10, 0, 0) },
	];

	assert.deepEqual(hourlyFreeEvents(events), makeExpected({ 10: 1 }));
});

test("ignores malformed events and invalid timestamps", () => {
	const events = [
		null,
		undefined,
		42,
		"free",
		[],
		{},
		{ spotId: "A1", state: "free" },
		{ spotId: "A2", state: "free", at: Number.NaN },
		{ spotId: "A3", state: "free", at: Number.POSITIVE_INFINITY },
		{ spotId: "A4", state: "free", at: Number.NEGATIVE_INFINITY },
		{ spotId: "A5", state: "free", at: String(Date.UTC(2026, 5, 10, 12, 0)) },
		{ spotId: "A6", at: Date.UTC(2026, 5, 10, 12, 0) },
		{ spotId: "A7", state: "free", at: Date.UTC(2026, 5, 10, 12, 30) },
	];

	assert.deepEqual(hourlyFreeEvents(events), makeExpected({ 12: 1 }));
});

test("wraps hours cleanly across midnight in both directions", () => {
	const lateNight = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 5, 10, 23, 30, 0) },
		{ spotId: "A2", state: "free", at: Date.UTC(2026, 5, 10, 22, 15, 0) },
	];
	assert.deepEqual(
		hourlyFreeEvents(lateNight, 120),
		makeExpected({ 0: 1, 1: 1 }),
	);

	const earlyMorning = [
		{ spotId: "B1", state: "free", at: Date.UTC(2026, 5, 10, 0, 20, 0) },
		{ spotId: "B2", state: "free", at: Date.UTC(2026, 5, 10, 1, 45, 0) },
	];
	assert.deepEqual(
		hourlyFreeEvents(earlyMorning, -120),
		makeExpected({ 22: 1, 23: 1 }),
	);
});

test("returns 24 zeros for non-array input and empty array", () => {
	const zeros = makeExpected();
	for (const input of [null, undefined, 0, 123, "events", {}, true, []]) {
		const result = hourlyFreeEvents(input);
		assert.equal(result.length, 24);
		assert.deepEqual(result, zeros);
	}
});

test("does not mutate input array or event objects", () => {
	const eventA = Object.freeze({
		spotId: "A1",
		state: "free",
		at: Date.UTC(2026, 5, 10, 15, 0, 0),
	});
	const eventB = Object.freeze({
		spotId: "A2",
		state: "occupied",
		at: Date.UTC(2026, 5, 10, 16, 0, 0),
	});
	const events = Object.freeze([eventA, eventB]);

	const snapshot = JSON.stringify(events);
	const result = hourlyFreeEvents(events, 60);

	assert.deepEqual(result, makeExpected({ 16: 1 }));
	assert.equal(JSON.stringify(events), snapshot);
});

test("falls back to zero offset when offsetMinutes is not finite", () => {
	const events = [
		{ spotId: "A1", state: "free", at: Date.UTC(2026, 5, 10, 7, 0, 0) },
	];

	assert.deepEqual(
		hourlyFreeEvents(events, Number.NaN),
		makeExpected({ 7: 1 }),
	);
	assert.deepEqual(
		hourlyFreeEvents(events, Number.POSITIVE_INFINITY),
		makeExpected({ 7: 1 }),
	);
	assert.deepEqual(hourlyFreeEvents(events, "120"), makeExpected({ 7: 1 }));
});

test("events whose shifted time overflows are skipped", () => {
	assert.deepEqual(
		hourlyFreeEvents([{ state: "free", at: Number.MAX_VALUE }], Number.MAX_VALUE / 60000),
		new Array(24).fill(0),
	);
});
