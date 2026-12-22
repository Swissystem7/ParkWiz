const test = require("node:test");
const assert = require("node:assert/strict");
const { nightEntryShare } = require("../src/lib/night-entry-share");

function utc(hour, minute = 0, second = 0, ms = 0) {
	return Date.UTC(2026, 0, 15, hour, minute, second, ms);
}

test("counts night hours (22..23 and 0..5) against all occupied arrivals", () => {
	const events = [
		{ state: "occupied", at: utc(22, 15) },
		{ state: "occupied", at: utc(23, 45) },
		{ state: "occupied", at: utc(0, 10) },
		{ state: "occupied", at: utc(3, 30) },
		{ state: "occupied", at: utc(5, 50) },
		{ state: "occupied", at: utc(9, 0) },
		{ state: "occupied", at: utc(14, 20) },
		{ state: "occupied", at: utc(19, 40) },
	];

	assert.deepStrictEqual(nightEntryShare(events), {
		total: 8,
		night: 5,
		share: 0.625,
	});
});

test("treats 22:00 as night and 21:59:59.999 as day", () => {
	const events = [
		{ state: "occupied", at: utc(21, 59, 59, 999) },
		{ state: "occupied", at: utc(22, 0, 0, 0) },
	];

	assert.deepStrictEqual(nightEntryShare(events), {
		total: 2,
		night: 1,
		share: 0.5,
	});
});

test("treats 05:59:59.999 as night and 06:00 as day", () => {
	const events = [
		{ state: "occupied", at: utc(5, 59, 59, 999) },
		{ state: "occupied", at: utc(6, 0, 0, 0) },
	];

	assert.deepStrictEqual(nightEntryShare(events), {
		total: 2,
		night: 1,
		share: 0.5,
	});
});

test("shifts local hours using positive and negative offsetMinutes", () => {
	const events = [
		{ state: "occupied", at: utc(20, 30) },
		{ state: "occupied", at: utc(4, 30) },
	];

	// UTC+120 (+2h): 20:30 -> 22:30 (night), 04:30 -> 06:30 (day)
	assert.deepStrictEqual(nightEntryShare(events, 120), {
		total: 2,
		night: 1,
		share: 0.5,
	});

	// UTC-120 (-2h): 20:30 -> 18:30 (day), 04:30 -> 02:30 (night)
	assert.deepStrictEqual(nightEntryShare(events, -120), {
		total: 2,
		night: 1,
		share: 0.5,
	});

	// UTC+180 (+3h): 20:30 -> 23:30 (night), 04:30 -> 07:30 (day)
	// UTC-180 (-3h): 01:00 -> 22:00 prev day (night)
	assert.deepStrictEqual(
		nightEntryShare([{ state: "occupied", at: utc(1, 0) }], -180),
		{ total: 1, night: 1, share: 1 },
	);
});

test("ignores free events, other states, and malformed entries", () => {
	const events = [
		{ state: "occupied", at: utc(23, 0) },
		{ state: "occupied", at: utc(12, 0) },
		{ state: "free", at: utc(23, 30) },
		{ state: "unknown", at: utc(1, 0) },
		{ state: "OCCUPIED", at: utc(2, 0) },
		{ state: "occupied", at: Number.NaN },
		{ state: "occupied", at: Number.POSITIVE_INFINITY },
		{ state: "occupied", at: "1700000000000" },
		{ state: "occupied" },
		null,
		undefined,
		"occupied",
		42,
	];

	assert.deepStrictEqual(nightEntryShare(events), {
		total: 2,
		night: 1,
		share: 0.5,
	});
});

test("rounds share to 3 decimal places", () => {
	const oneOfThree = [
		{ state: "occupied", at: utc(23, 0) },
		{ state: "occupied", at: utc(10, 0) },
		{ state: "occupied", at: utc(15, 0) },
	];
	const twoOfThree = [
		{ state: "occupied", at: utc(23, 0) },
		{ state: "occupied", at: utc(2, 0) },
		{ state: "occupied", at: utc(15, 0) },
	];

	assert.deepStrictEqual(nightEntryShare(oneOfThree), {
		total: 3,
		night: 1,
		share: 0.333,
	});
	assert.deepStrictEqual(nightEntryShare(twoOfThree), {
		total: 3,
		night: 2,
		share: 0.667,
	});
});

test("returns zeros for empty input", () => {
	assert.deepStrictEqual(nightEntryShare([]), {
		total: 0,
		night: 0,
		share: 0,
	});
});

test("returns zeros for non-array inputs", () => {
	const zero = { total: 0, night: 0, share: 0 };

	assert.deepStrictEqual(nightEntryShare(null), zero);
	assert.deepStrictEqual(nightEntryShare(undefined), zero);
	assert.deepStrictEqual(nightEntryShare("events"), zero);
	assert.deepStrictEqual(nightEntryShare(123), zero);
	assert.deepStrictEqual(nightEntryShare({}), zero);
});

test("does not mutate the input array or event objects", () => {
	const events = [
		{ state: "occupied", at: utc(22, 30) },
		{ state: "free", at: utc(1, 0) },
		{ state: "occupied", at: utc(11, 15) },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	nightEntryShare(events, 120);

	assert.deepStrictEqual(events, snapshot);
});

test("entries whose shifted time overflows are skipped", () => {
	const result = nightEntryShare(
		[{ state: "occupied", at: Number.MAX_VALUE }],
		Number.MAX_VALUE / 60000,
	);
	assert.equal(result.total, 0);
	assert.equal(result.night, 0);
});
