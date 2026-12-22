"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { weekdayEntryCounts } = require("../src/lib/weekday-entry-counts");

// 2026-12-13 is a Sunday in UTC.
const SUN = Date.UTC(2026, 11, 13, 12, 0, 0);
const MON = Date.UTC(2026, 11, 14, 12, 0, 0);
const TUE = Date.UTC(2026, 11, 15, 12, 0, 0);
const WED = Date.UTC(2026, 11, 16, 12, 0, 0);
const THU = Date.UTC(2026, 11, 17, 12, 0, 0);
const FRI = Date.UTC(2026, 11, 18, 12, 0, 0);
const SAT = Date.UTC(2026, 11, 19, 12, 0, 0);

test("counts occupied arrivals per weekday across the full week", () => {
	const events = [
		{ state: "occupied", at: SUN },
		{ state: "occupied", at: MON },
		{ state: "occupied", at: MON + 3600000 },
		{ state: "occupied", at: TUE },
		{ state: "occupied", at: WED },
		{ state: "occupied", at: WED + 1000 },
		{ state: "occupied", at: WED + 2000 },
		{ state: "occupied", at: THU },
		{ state: "occupied", at: FRI },
		{ state: "occupied", at: FRI + 60000 },
		{ state: "occupied", at: SAT },
	];

	assert.deepEqual(weekdayEntryCounts(events), [1, 2, 1, 3, 1, 2, 1]);
});

test("maps Sunday UTC timestamps to index 0", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 11, 13, 0, 0, 0) },
		{ state: "occupied", at: Date.UTC(2026, 11, 13, 23, 59, 59, 999) },
	];

	assert.deepEqual(weekdayEntryCounts(events), [2, 0, 0, 0, 0, 0, 0]);
});

test("maps Saturday UTC timestamps to index 6", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 11, 19, 0, 0, 0) },
		{ state: "occupied", at: Date.UTC(2026, 11, 19, 23, 59, 59, 999) },
	];

	assert.deepEqual(weekdayEntryCounts(events), [0, 0, 0, 0, 0, 0, 2]);
});

test("offsetMinutes shifts events across weekday boundaries", () => {
	const satLateUtc = Date.UTC(2026, 11, 19, 23, 0, 0); // Saturday 23:00 UTC
	const sunEarlyUtc = Date.UTC(2026, 11, 13, 1, 0, 0); // Sunday 01:00 UTC

	// +120 minutes (UTC+2) moves Saturday 23:00 UTC -> Sunday 01:00
	assert.deepEqual(
		weekdayEntryCounts([{ state: "occupied", at: satLateUtc }], 120),
		[1, 0, 0, 0, 0, 0, 0],
	);

	// -120 minutes (UTC-2) moves Sunday 01:00 UTC -> Saturday 23:00
	assert.deepEqual(
		weekdayEntryCounts([{ state: "occupied", at: sunEarlyUtc }], -120),
		[0, 0, 0, 0, 0, 0, 1],
	);
});

test("ignores free and non-occupied state events", () => {
	const events = [
		{ state: "free", at: MON },
		{ state: "unknown", at: TUE },
		{ state: "OCCUPIED", at: WED },
		{ state: "", at: THU },
		{ state: "occupied", at: FRI },
	];

	assert.deepEqual(weekdayEntryCounts(events), [0, 0, 0, 0, 0, 1, 0]);
});

test("ignores malformed events and invalid timestamps", () => {
	const events = [
		null,
		undefined,
		"occupied",
		42,
		{},
		{ state: "occupied" },
		{ state: "occupied", at: String(MON) },
		{ state: "occupied", at: Number.NaN },
		{ state: "occupied", at: Number.POSITIVE_INFINITY },
		{ state: "occupied", at: Number.NEGATIVE_INFINITY },
		{ state: "occupied", at: 1e20 },
		{ state: "occupied", at: TUE },
	];

	assert.deepEqual(weekdayEntryCounts(events), [0, 0, 1, 0, 0, 0, 0]);
});

test("returns seven zeros for non-array input", () => {
	const zeros = [0, 0, 0, 0, 0, 0, 0];

	assert.deepEqual(weekdayEntryCounts(null), zeros);
	assert.deepEqual(weekdayEntryCounts(undefined), zeros);
	assert.deepEqual(weekdayEntryCounts({ state: "occupied", at: MON }), zeros);
	assert.deepEqual(weekdayEntryCounts("events"), zeros);
	assert.deepEqual(weekdayEntryCounts(123), zeros);
});

test("does not mutate input array or event objects", () => {
	const first = Object.freeze({ state: "occupied", at: MON });
	const second = Object.freeze({ state: "free", at: TUE });
	const events = Object.freeze([first, second]);

	const result = weekdayEntryCounts(events, 60);

	assert.deepEqual(result, [0, 1, 0, 0, 0, 0, 0]);
	assert.equal(events.length, 2);
	assert.deepEqual(events[0], { state: "occupied", at: MON });
	assert.deepEqual(events[1], { state: "free", at: TUE });
});

test("returns seven zeros for an empty array and falls back on non-finite offset", () => {
	assert.deepEqual(weekdayEntryCounts([]), [0, 0, 0, 0, 0, 0, 0]);
	assert.deepEqual(
		weekdayEntryCounts([{ state: "occupied", at: WED }], Number.NaN),
		[0, 0, 0, 1, 0, 0, 0],
	);
});

test("entries whose shifted time overflows are skipped", () => {
	const counts = weekdayEntryCounts(
		[{ state: "occupied", at: Number.MAX_VALUE }],
		Number.MAX_VALUE / 60000,
	);
	assert.deepEqual(counts, [0, 0, 0, 0, 0, 0, 0]);
});
