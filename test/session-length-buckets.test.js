const test = require("node:test");
const assert = require("node:assert/strict");
const {
	sessionLengthBuckets,
} = require("../src/lib/session-length-buckets.js");

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

test("buckets sessions under 30 minutes as short", () => {
	const sessions = [
		{ startMs: 1_000, endMs: 1_000 },
		{ startMs: 0, endMs: 10 * MINUTE_MS },
		{ startMs: 5_000, endMs: 5_000 + 29 * MINUTE_MS + 59_999 },
	];

	assert.deepStrictEqual(sessionLengthBuckets(sessions), {
		short: 3,
		medium: 0,
		long: 0,
		total: 3,
	});
});

test("places exact 30-minute boundary in medium and 1ms below in short", () => {
	const base = 1_700_000_000_000;
	const sessions = [
		{ startMs: base, endMs: base + 30 * MINUTE_MS - 1 },
		{ startMs: base, endMs: base + 30 * MINUTE_MS },
		{ startMs: base, endMs: base + 30 * MINUTE_MS + 1 },
	];

	assert.deepStrictEqual(sessionLengthBuckets(sessions), {
		short: 1,
		medium: 2,
		long: 0,
		total: 3,
	});
});

test("places exact 2-hour boundary in long and 1ms below in medium", () => {
	const base = 1_700_000_000_000;
	const sessions = [
		{ startMs: base, endMs: base + 2 * HOUR_MS - 1 },
		{ startMs: base, endMs: base + 2 * HOUR_MS },
		{ startMs: base, endMs: base + 2 * HOUR_MS + 1 },
	];

	assert.deepStrictEqual(sessionLengthBuckets(sessions), {
		short: 0,
		medium: 1,
		long: 2,
		total: 3,
	});
});

test("buckets sessions of 2 hours or more as long", () => {
	const sessions = [
		{ startMs: 0, endMs: 2 * HOUR_MS },
		{ startMs: 10_000, endMs: 10_000 + 5 * HOUR_MS },
		{ startMs: 100_000, endMs: 100_000 + 24 * HOUR_MS },
	];

	assert.deepStrictEqual(sessionLengthBuckets(sessions), {
		short: 0,
		medium: 0,
		long: 3,
		total: 3,
	});
});

test("computes total across short, medium, and long buckets", () => {
	const sessions = [
		{ startMs: 0, endMs: 5 * MINUTE_MS },
		{ startMs: 0, endMs: 20 * MINUTE_MS },
		{ startMs: 0, endMs: 45 * MINUTE_MS },
		{ startMs: 0, endMs: 90 * MINUTE_MS },
		{ startMs: 0, endMs: 119 * MINUTE_MS },
		{ startMs: 0, endMs: 3 * HOUR_MS },
	];

	const result = sessionLengthBuckets(sessions);

	assert.deepStrictEqual(result, {
		short: 2,
		medium: 3,
		long: 1,
		total: 6,
	});
	assert.strictEqual(result.total, result.short + result.medium + result.long);
});

test("ignores invalid sessions and excludes them from total", () => {
	const sessions = [
		null,
		undefined,
		"invalid",
		42,
		[],
		{},
		{ startMs: 0 },
		{ endMs: 1000 },
		{ startMs: "0", endMs: "60000" },
		{ startMs: Number.NaN, endMs: 60_000 },
		{ startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ startMs: Number.NEGATIVE_INFINITY, endMs: 0 },
		{ startMs: 10_000, endMs: 9_999 },
		{ startMs: 0, endMs: 15 * MINUTE_MS },
		{ startMs: 0, endMs: 60 * MINUTE_MS },
	];

	assert.deepStrictEqual(sessionLengthBuckets(sessions), {
		short: 1,
		medium: 1,
		long: 0,
		total: 2,
	});
});

test("returns all zeros for non-array and empty inputs", () => {
	const zero = { short: 0, medium: 0, long: 0, total: 0 };

	assert.deepStrictEqual(sessionLengthBuckets([]), zero);
	assert.deepStrictEqual(sessionLengthBuckets(null), zero);
	assert.deepStrictEqual(sessionLengthBuckets(undefined), zero);
	assert.deepStrictEqual(sessionLengthBuckets("sessions"), zero);
	assert.deepStrictEqual(sessionLengthBuckets(123), zero);
	assert.deepStrictEqual(sessionLengthBuckets({}), zero);
	assert.deepStrictEqual(sessionLengthBuckets(true), zero);
});

test("does not mutate input array or session objects", () => {
	const session1 = Object.freeze({ startMs: 0, endMs: 10 * MINUTE_MS });
	const session2 = Object.freeze({ startMs: 0, endMs: 45 * MINUTE_MS });
	const session3 = Object.freeze({ startMs: 0, endMs: 3 * HOUR_MS });
	const sessions = Object.freeze([session1, session2, session3]);
	const snapshot = JSON.parse(JSON.stringify(sessions));

	const result = sessionLengthBuckets(sessions);

	assert.deepStrictEqual(result, { short: 1, medium: 1, long: 1, total: 3 });
	assert.deepStrictEqual([...sessions], snapshot);
});
