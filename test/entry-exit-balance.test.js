"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
	entryExitBalance,
	runningOccupancy,
} = require("../src/lib/entry-exit-balance");

const HOUR_MS = 3_600_000;

test("entryExitBalance counts entries, exits, and net in a single bucket", () => {
	const base = 1_700_000_000_000;
	const bucketStart = Math.floor(base / HOUR_MS) * HOUR_MS;
	const events = [
		{ ts: bucketStart + 1_000, type: "entry" },
		{ ts: bucketStart + 60_000, type: "entry" },
		{ ts: bucketStart + 120_000, type: "exit" },
		{ ts: bucketStart + 300_000, type: "entry" },
	];

	const result = entryExitBalance(events);
	assert.deepEqual(result, {
		buckets: [{ start: bucketStart, entries: 3, exits: 1, net: 2 }],
		invalid: 0,
	});
});

test("entryExitBalance groups several buckets sorted ascending and omits empty gaps", () => {
	const h0 = 10 * HOUR_MS;
	const h1 = 11 * HOUR_MS;
	const h3 = 13 * HOUR_MS;
	const events = [
		{ ts: h3 + 500, type: "exit" },
		{ ts: h0 + 100, type: "entry" },
		{ ts: h1 + 200, type: "entry" },
		{ ts: h0 + 900, type: "exit" },
		{ ts: h1 + 300, type: "entry" },
	];

	const result = entryExitBalance(events);
	assert.deepEqual(result, {
		buckets: [
			{ start: h0, entries: 1, exits: 1, net: 0 },
			{ start: h1, entries: 2, exits: 0, net: 2 },
			{ start: h3, entries: 0, exits: 1, net: -1 },
		],
		invalid: 0,
	});
});

test("entryExitBalance supports custom bucketMs", () => {
	const events = [
		{ ts: 65_000, type: "entry" },
		{ ts: 5_000, type: "entry" },
		{ ts: 119_999, type: "exit" },
		{ ts: 120_000, type: "exit" },
	];

	const result = entryExitBalance(events, { bucketMs: 60_000 });
	assert.deepEqual(result, {
		buckets: [
			{ start: 0, entries: 1, exits: 0, net: 1 },
			{ start: 60_000, entries: 1, exits: 1, net: 0 },
			{ start: 120_000, entries: 0, exits: 1, net: -1 },
		],
		invalid: 0,
	});
});

test("entryExitBalance falls back to default bucketMs on invalid opts.bucketMs", () => {
	const events = [
		{ ts: 100, type: "entry" },
		{ ts: HOUR_MS - 1, type: "entry" },
		{ ts: HOUR_MS, type: "exit" },
	];
	const expected = {
		buckets: [
			{ start: 0, entries: 2, exits: 0, net: 2 },
			{ start: HOUR_MS, entries: 0, exits: 1, net: -1 },
		],
		invalid: 0,
	};

	for (const badOpts of [
		{ bucketMs: 0 },
		{ bucketMs: -1_000 },
		{ bucketMs: Number.NaN },
		{ bucketMs: Number.POSITIVE_INFINITY },
		{ bucketMs: "60000" },
		null,
	]) {
		assert.deepEqual(entryExitBalance(events, badOpts), expected);
	}
});

test("entryExitBalance counts invalid events without adding empty buckets", () => {
	const events = [
		null,
		undefined,
		"entry",
		{ ts: Number.NaN, type: "entry" },
		{ ts: Number.POSITIVE_INFINITY, type: "exit" },
		{ ts: "1000", type: "entry" },
		{ ts: 1_000, type: "unknown" },
		{ ts: 1_000 },
		{ ts: 2_000, type: "entry" },
	];

	const result = entryExitBalance(events, { bucketMs: 10_000 });
	assert.deepEqual(result, {
		buckets: [{ start: 0, entries: 1, exits: 0, net: 1 }],
		invalid: 8,
	});
});

test("entryExitBalance handles empty and non-array inputs", () => {
	assert.deepEqual(entryExitBalance([]), { buckets: [], invalid: 0 });
	assert.deepEqual(entryExitBalance(null), { buckets: [], invalid: 0 });
	assert.deepEqual(entryExitBalance(undefined), { buckets: [], invalid: 0 });
	assert.deepEqual(entryExitBalance({ ts: 1_000, type: "entry" }), {
		buckets: [],
		invalid: 0,
	});
	assert.deepEqual(entryExitBalance("not-an-array"), {
		buckets: [],
		invalid: 0,
	});
});

test("runningOccupancy computes cumulative occupancy aligned with buckets", () => {
	const buckets = [
		{ start: 0, entries: 5, exits: 1, net: 4 },
		{ start: HOUR_MS, entries: 2, exits: 3, net: -1 },
		{ start: 2 * HOUR_MS, entries: 3, exits: 0, net: 3 },
	];

	assert.deepEqual(runningOccupancy(buckets), [4, 3, 6]);
	assert.deepEqual(runningOccupancy([]), []);
	assert.deepEqual(runningOccupancy(null), []);
});

test("runningOccupancy respects initial occupancy and clamps at 0 after each bucket", () => {
	const buckets = [
		{ start: 0, entries: 1, exits: 6, net: -5 },
		{ start: HOUR_MS, entries: 2, exits: 10, net: -8 },
		{ start: 2 * HOUR_MS, entries: 4, exits: 1, net: 3 },
	];

	assert.deepEqual(runningOccupancy(buckets, 10), [5, 0, 3]);
	assert.deepEqual(runningOccupancy(buckets, 2), [0, 0, 3]);
	assert.deepEqual(runningOccupancy(buckets, Number.NaN), [0, 0, 3]);
	assert.deepEqual(runningOccupancy(buckets, "10"), [0, 0, 3]);
});

test("entryExitBalance and runningOccupancy do not mutate inputs", () => {
	const events = [
		{ ts: 2 * HOUR_MS, type: "exit" },
		{ ts: 100, type: "entry" },
		{ ts: HOUR_MS, type: "entry" },
	];
	const opts = { bucketMs: HOUR_MS };
	const eventsSnapshot = structuredClone(events);
	const optsSnapshot = structuredClone(opts);

	const { buckets } = entryExitBalance(events, opts);
	const bucketsSnapshot = structuredClone(buckets);

	const occupancy = runningOccupancy(buckets, 1);

	assert.deepEqual(events, eventsSnapshot);
	assert.deepEqual(opts, optsSnapshot);
	assert.deepEqual(buckets, bucketsSnapshot);
	assert.deepEqual(occupancy, [2, 3, 2]);
});
