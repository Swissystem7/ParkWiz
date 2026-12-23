"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { weekendEntryShare } = require("../src/lib/weekend-entry-share");

test("default weekend days (Friday/Saturday)", () => {
	// 2026-06-05 is Friday (getDay() === 5)
	// 2026-06-06 is Saturday (getDay() === 6)
	// 2026-06-07 is Sunday (getDay() === 0)
	const fridayMs = Date.UTC(2026, 5, 5, 10, 0, 0);
	const saturdayMs = Date.UTC(2026, 5, 6, 12, 0, 0);
	const sundayMs = Date.UTC(2026, 5, 7, 14, 0, 0);

	const events = [
		{ state: "occupied", at: fridayMs },
		{ state: "occupied", at: saturdayMs },
		{ state: "occupied", at: sundayMs },
		{ state: "occupied", at: sundayMs },
	];

	const res = weekendEntryShare(events);
	assert.deepEqual(res, { total: 4, weekend: 2, share: 0.5 });
});

test("custom weekend days", () => {
	// Friday = 5, Saturday = 6, Sunday = 0
	// Let's make weekendDays [0, 6] (Sunday and Saturday)
	const saturdayMs = Date.UTC(2026, 5, 6, 12, 0, 0); // Sat
	const sundayMs = Date.UTC(2026, 5, 7, 14, 0, 0);   // Sun
	const mondayMs = Date.UTC(2026, 5, 8, 14, 0, 0);   // Mon

	const events = [
		{ state: "occupied", at: saturdayMs },
		{ state: "occupied", at: sundayMs },
		{ state: "occupied", at: mondayMs },
	];

	const res = weekendEntryShare(events, 0, [0, 6]);
	assert.deepEqual(res, { total: 3, weekend: 2, share: 0.667 });
});

test("offset shifts the day", () => {
	// Event at Thursday 23:00 UTC (2026-06-04 23:00)
	// With +120 minutes (2 hours), it becomes Friday 01:00 UTC (2026-06-05 01:00), which is Friday (weekend).
	const thursdayLateMs = Date.UTC(2026, 5, 4, 23, 0, 0);

	const events = [
		{ state: "occupied", at: thursdayLateMs },
	];

	// Without offset: Thursday (day 4), not weekend (5, 6)
	const resWithout = weekendEntryShare(events, 0, [5, 6]);
	assert.strictEqual(resWithout.weekend, 0);

	// With offset +120 mins: Friday (day 5), weekend
	const resWith = weekendEntryShare(events, 120, [5, 6]);
	assert.strictEqual(resWith.weekend, 1);
	assert.strictEqual(resWith.share, 1);
});

test("free and non-occupied events ignored", () => {
	const fridayMs = Date.UTC(2026, 5, 5, 10, 0, 0);
	const events = [
		{ state: "free", at: fridayMs },
		{ state: "unknown", at: fridayMs },
		{ state: "occupied", at: fridayMs },
		{ state: "exited", at: fridayMs },
		{ state: "invalid", at: fridayMs }, // missing state handled as non-occupied
	];

	const res = weekendEntryShare(events);
	assert.deepEqual(res, { total: 1, weekend: 1, share: 1 });
});

test("malformed events ignored", () => {
	const fridayMs = Date.UTC(2026, 5, 5, 10, 0, 0);
	const events = [
		null,
		undefined,
		"not an object",
		{ state: "occupied", at: "not a number" },
		{ state: "occupied", at: Number.NaN },
		{ state: "occupied", at: Number.POSITIVE_INFINITY },
		{ state: "occupied", at: fridayMs },
	];

	const res = weekendEntryShare(events);
	assert.deepEqual(res, { total: 1, weekend: 1, share: 1 });
});

test("empty input share 0", () => {
	const res = weekendEntryShare([]);
	assert.deepEqual(res, { total: 0, weekend: 0, share: 0 });
});

test("non-array input returns zeros", () => {
	assert.deepEqual(weekendEntryShare(null), { total: 0, weekend: 0, share: 0 });
	assert.deepEqual(weekendEntryShare(undefined), { total: 0, weekend: 0, share: 0 });
	assert.deepEqual(weekendEntryShare({}), { total: 0, weekend: 0, share: 0 });
	assert.deepEqual(weekendEntryShare("string"), { total: 0, weekend: 0, share: 0 });
});

test("inputs not mutated", () => {
	const fridayMs = Date.UTC(2026, 5, 5, 10, 0, 0);
	const events = [
		{ state: "occupied", at: fridayMs },
	];
	const eventsCopy = JSON.parse(JSON.stringify(events));
	const weekendDays = [5, 6];
	const weekendDaysCopy = [...weekendDays];

	weekendEntryShare(events, 60, weekendDays);

	assert.deepEqual(events, eventsCopy);
	assert.deepEqual(weekendDays, weekendDaysCopy);
});

test("entries with overflowing or out-of-range times are skipped", () => {
	const overflow = weekendEntryShare(
		[{ state: "occupied", at: Number.MAX_VALUE }],
		Number.MAX_VALUE / 60000,
	);
	assert.deepEqual(overflow, { total: 0, weekend: 0, share: 0 });
	const outOfRange = weekendEntryShare([{ state: "occupied", at: 9e15 }]);
	assert.deepEqual(outOfRange, { total: 0, weekend: 0, share: 0 });
});
