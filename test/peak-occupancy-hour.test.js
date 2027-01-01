const test = require("node:test");
const assert = require("node:assert/strict");
const { peakOccupancyHour } = require("../src/lib/peak-occupancy-hour");

test("finds the hour with the most occupied readings", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 8, 5) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 10, 15) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 10, 45) },
		{ state: "occupied", at: Date.UTC(2026, 0, 2, 10, 0) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 11, 0) },
	];

	assert.deepStrictEqual(peakOccupancyHour(events), { hour: 10, count: 3 });
});

test("breaks ties by picking the earlier hour", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 14, 10) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 14, 50) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 9, 10) },
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 9, 30) },
	];

	assert.deepStrictEqual(peakOccupancyHour(events), { hour: 9, count: 2 });
});

test("shifts hours using positive and negative offsetMinutes", () => {
	const t2330 = Date.UTC(2026, 0, 1, 23, 30);
	const t0030 = Date.UTC(2026, 0, 2, 0, 30);

	assert.deepStrictEqual(
		peakOccupancyHour(
			[
				{ state: "occupied", at: t2330 },
				{ state: "occupied", at: t2330 + 60_000 },
			],
			60,
		),
		{ hour: 0, count: 2 },
	);

	assert.deepStrictEqual(
		peakOccupancyHour([{ state: "occupied", at: t0030 }], -60),
		{ hour: 23, count: 1 },
	);

	assert.deepStrictEqual(
		peakOccupancyHour(
			[{ state: "occupied", at: Date.UTC(2026, 0, 1, 9, 45) }],
			30,
		),
		{ hour: 10, count: 1 },
	);
});

test("ignores free events", () => {
	const t10 = Date.UTC(2026, 0, 1, 10, 0);
	const t12 = Date.UTC(2026, 0, 1, 12, 0);
	const events = [
		{ state: "free", at: t10 },
		{ state: "free", at: t10 + 1000 },
		{ state: "free", at: t10 + 2000 },
		{ state: "occupied", at: t12 },
	];

	assert.deepStrictEqual(peakOccupancyHour(events), { hour: 12, count: 1 });
});

test("ignores malformed items and non-finite or non-numeric timestamps", () => {
	const t15 = Date.UTC(2026, 0, 1, 15, 20);
	const events = [
		null,
		undefined,
		"occupied",
		42,
		{},
		{ state: "occupied" },
		{ state: "occupied", at: null },
		{ state: "occupied", at: "" },
		{ state: "occupied", at: false },
		{ state: "occupied", at: "1700000000000" },
		{ state: "occupied", at: Number.NaN },
		{ state: "occupied", at: Number.POSITIVE_INFINITY },
		{ state: "occupied", at: 1e20 },
		{ state: "unknown", at: t15 },
		{ state: "occupied", at: t15 },
	];

	assert.deepStrictEqual(peakOccupancyHour(events), { hour: 15, count: 1 });
});

test("returns null when there are no occupied events", () => {
	assert.strictEqual(peakOccupancyHour([]), null);
	assert.strictEqual(
		peakOccupancyHour([
			{ state: "free", at: Date.UTC(2026, 0, 1, 8, 0) },
			{ state: "unknown", at: Date.UTC(2026, 0, 1, 9, 0) },
		]),
		null,
	);
	assert.strictEqual(
		peakOccupancyHour([{ state: "occupied", at: Number.NaN }]),
		null,
	);
});

test("returns null for non-array input", () => {
	assert.strictEqual(peakOccupancyHour(null), null);
	assert.strictEqual(peakOccupancyHour(undefined), null);
	assert.strictEqual(peakOccupancyHour({}), null);
	assert.strictEqual(peakOccupancyHour("events"), null);
	assert.strictEqual(peakOccupancyHour(123), null);
});

test("does not mutate input array or event objects", () => {
	const events = [
		{ state: "occupied", at: Date.UTC(2026, 0, 1, 16, 0) },
		{ state: "free", at: Date.UTC(2026, 0, 1, 16, 5) },
		{ state: " OCCUPIED ", at: Date.UTC(2026, 0, 1, 16, 10) },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	const result = peakOccupancyHour(events, 120);

	assert.deepStrictEqual(result, { hour: 18, count: 2 });
	assert.deepStrictEqual(events, snapshot);
});

test("defaults invalid offsetMinutes to 0", () => {
	const events = [{ state: "occupied", at: Date.UTC(2026, 0, 1, 7, 15) }];

	assert.deepStrictEqual(peakOccupancyHour(events, Number.NaN), {
		hour: 7,
		count: 1,
	});
	assert.deepStrictEqual(peakOccupancyHour(events, Number.POSITIVE_INFINITY), {
		hour: 7,
		count: 1,
	});
	assert.deepStrictEqual(peakOccupancyHour(events, null), {
		hour: 7,
		count: 1,
	});
});
