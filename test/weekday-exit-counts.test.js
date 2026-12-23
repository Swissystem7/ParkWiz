const test = require("node:test");
const assert = require("node:assert/strict");
const { weekdayExitCounts } = require("../src/lib/weekday-exit-counts");

test("counts free exit events per weekday across a full week", () => {
	const events = [
		{ state: "free", at: Date.UTC(2026, 0, 4, 8, 0) }, // Sunday
		{ state: "free", at: Date.UTC(2026, 0, 5, 9, 0) }, // Monday
		{ state: "free", at: Date.UTC(2026, 0, 5, 17, 30) }, // Monday
		{ state: "free", at: Date.UTC(2026, 0, 6, 10, 0) }, // Tuesday
		{ state: "free", at: Date.UTC(2026, 0, 7, 11, 0) }, // Wednesday
		{ state: "free", at: Date.UTC(2026, 0, 7, 12, 0) }, // Wednesday
		{ state: "free", at: Date.UTC(2026, 0, 7, 13, 0) }, // Wednesday
		{ state: "free", at: Date.UTC(2026, 0, 8, 14, 0) }, // Thursday
		{ state: "free", at: Date.UTC(2026, 0, 9, 15, 0) }, // Friday
		{ state: "free", at: Date.UTC(2026, 0, 10, 16, 0) }, // Saturday
	];

	assert.deepStrictEqual(weekdayExitCounts(events), [1, 2, 1, 3, 1, 1, 1]);
});

test("maps Sunday exits to index 0", () => {
	const events = [
		{ state: "free", at: Date.UTC(2026, 0, 4, 0, 0, 0) },
		{ state: "free", at: Date.UTC(2026, 0, 4, 23, 59, 59) },
	];

	assert.deepStrictEqual(weekdayExitCounts(events), [2, 0, 0, 0, 0, 0, 0]);
});

test("maps Saturday exits to index 6", () => {
	const events = [
		{ state: "free", at: Date.UTC(2026, 0, 10, 0, 0, 0) },
		{ state: "free", at: Date.UTC(2026, 0, 10, 23, 59, 59) },
	];

	assert.deepStrictEqual(weekdayExitCounts(events), [0, 0, 0, 0, 0, 0, 2]);
});

test("offsetMinutes shifts events across weekday boundaries", () => {
	const lateSaturdayUtc = Date.UTC(2026, 0, 10, 23, 30);
	const earlySundayUtc = Date.UTC(2026, 0, 4, 0, 30);

	assert.deepStrictEqual(
		weekdayExitCounts([{ state: "free", at: lateSaturdayUtc }], 60),
		[1, 0, 0, 0, 0, 0, 0],
	);
	assert.deepStrictEqual(
		weekdayExitCounts([{ state: "free", at: earlySundayUtc }], -60),
		[0, 0, 0, 0, 0, 0, 1],
	);
	assert.deepStrictEqual(
		weekdayExitCounts([{ state: "free", at: lateSaturdayUtc }], 120),
		[1, 0, 0, 0, 0, 0, 0],
	);
});

test("ignores occupied and other non-free states", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 0, 5, 10, 0) },
		{ state: "unknown", at: Date.UTC(2026, 0, 5, 11, 0) },
		{ state: "reserved", at: Date.UTC(2026, 0, 5, 12, 0) },
		{ state: "FREE", at: Date.UTC(2026, 0, 5, 13, 0) },
		{ state: "free", at: Date.UTC(2026, 0, 5, 14, 0) },
	];

	assert.deepStrictEqual(weekdayExitCounts(events), [0, 1, 0, 0, 0, 0, 0]);
});

test("ignores malformed events and invalid timestamps", () => {
	const events = [
		null,
		undefined,
		"free",
		42,
		{},
		{ state: "free" },
		{ state: "free", at: null },
		{ state: "free", at: String(Date.UTC(2026, 0, 6, 10, 0)) },
		{ state: "free", at: Number.NaN },
		{ state: "free", at: Number.POSITIVE_INFINITY },
		{ state: "free", at: Number.NEGATIVE_INFINITY },
		{ state: "free", at: 1e20 },
		{ at: Date.UTC(2026, 0, 6, 10, 0) },
		{ state: "free", at: Date.UTC(2026, 0, 6, 10, 0) },
	];

	assert.deepStrictEqual(weekdayExitCounts(events), [0, 0, 1, 0, 0, 0, 0]);
});

test("returns seven zeros for empty and non-array inputs", () => {
	const zeros = [0, 0, 0, 0, 0, 0, 0];

	assert.deepStrictEqual(weekdayExitCounts([]), zeros);
	assert.deepStrictEqual(weekdayExitCounts(null), zeros);
	assert.deepStrictEqual(weekdayExitCounts(undefined), zeros);
	assert.deepStrictEqual(weekdayExitCounts("events"), zeros);
	assert.deepStrictEqual(weekdayExitCounts(123), zeros);
	assert.deepStrictEqual(weekdayExitCounts({ state: "free", at: 0 }), zeros);
});

test("does not mutate the input array or event objects", () => {
	const events = [
		{ state: "free", at: Date.UTC(2026, 0, 4, 12, 0) },
		{ state: "occupied", at: Date.UTC(2026, 0, 5, 12, 0) },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	weekdayExitCounts(events, 180);

	assert.deepStrictEqual(events, snapshot);
});

test("defaults non-finite offsetMinutes to 0", () => {
	const events = [{ state: "free", at: Date.UTC(2026, 0, 10, 23, 30) }];

	assert.deepStrictEqual(
		weekdayExitCounts(events, Number.NaN),
		[0, 0, 0, 0, 0, 0, 1],
	);
	assert.deepStrictEqual(
		weekdayExitCounts(events, Number.POSITIVE_INFINITY),
		[0, 0, 0, 0, 0, 0, 1],
	);
});

test("exits whose shifted time overflows are skipped", () => {
	assert.deepEqual(
		weekdayExitCounts([{ state: "free", at: Number.MAX_VALUE }], Number.MAX_VALUE / 60000),
		[0, 0, 0, 0, 0, 0, 0],
	);
});
