const test = require("node:test");
const assert = require("node:assert/strict");
const { hourlyNetFlow } = require("../src/lib/hourly-net-flow");

function utc(hour, minute = 0) {
	return Date.UTC(2026, 11, 18, hour, minute, 0, 0);
}

test("computes net positive and negative hours across the day", () => {
	const events = [
		{ state: "occupied", at: utc(8, 5) },
		{ state: "occupied", at: utc(8, 20) },
		{ state: "occupied", at: utc(8, 55) },
		{ state: "free", at: utc(8, 40) },
		{ state: "free", at: utc(17, 10) },
		{ state: "free", at: utc(17, 45) },
		{ state: "occupied", at: utc(17, 50) },
		{ state: "free", at: utc(17, 59) },
	];

	const result = hourlyNetFlow(events);
	assert.strictEqual(result.length, 24);
	assert.strictEqual(result[8], 2);
	assert.strictEqual(result[17], -2);
	for (let h = 0; h < 24; h += 1) {
		if (h !== 8 && h !== 17) {
			assert.strictEqual(result[h], 0);
		}
	}
});

test("arrivals cancel exits in the same hour", () => {
	const events = [
		{ state: "occupied", at: utc(10, 0) },
		{ state: "free", at: utc(10, 15) },
		{ state: "occupied", at: utc(10, 30) },
		{ state: "free", at: utc(10, 59) },
	];

	const result = hourlyNetFlow(events);
	assert.deepStrictEqual(result, new Array(24).fill(0));
});

test("positive offset shifts events into later local hours", () => {
	const events = [
		{ state: "occupied", at: utc(9, 45) },
		{ state: "free", at: utc(12, 10) },
	];

	const result = hourlyNetFlow(events, 120);
	assert.strictEqual(result[11], 1);
	assert.strictEqual(result[14], -1);
	assert.strictEqual(result[9], 0);
	assert.strictEqual(result[12], 0);
});

test("negative offset shifts events into earlier local hours", () => {
	const events = [
		{ state: "occupied", at: utc(10, 30) },
		{ state: "free", at: utc(15, 0) },
	];

	const result = hourlyNetFlow(events, -180);
	assert.strictEqual(result[7], 1);
	assert.strictEqual(result[12], -1);
	assert.strictEqual(result[10], 0);
	assert.strictEqual(result[15], 0);
});

test("wraps hours cleanly across midnight for both positive and negative offsets", () => {
	const forward = hourlyNetFlow(
		[
			{ state: "occupied", at: utc(23, 30) },
			{ state: "free", at: utc(23, 10) },
		],
		90,
	);
	assert.strictEqual(forward[0], -1);
	assert.strictEqual(forward[1], 1);
	assert.strictEqual(forward[23], 0);

	const backward = hourlyNetFlow(
		[
			{ state: "occupied", at: utc(0, 20) },
			{ state: "free", at: utc(1, 10) },
		],
		-120,
	);
	assert.strictEqual(backward[22], 1);
	assert.strictEqual(backward[23], -1);
	assert.strictEqual(backward[0], 0);
	assert.strictEqual(backward[1], 0);
});

test("ignores malformed events and unrecognized states", () => {
	const events = [
		null,
		undefined,
		42,
		"occupied",
		{},
		{ state: "occupied" },
		{ state: "occupied", at: Number.NaN },
		{ state: "occupied", at: Number.POSITIVE_INFINITY },
		{ state: "free", at: Number.NEGATIVE_INFINITY },
		{ state: "occupied", at: String(utc(6, 0)) },
		{ state: "occupied", at: null },
		{ state: "unknown", at: utc(6, 0) },
		{ state: "OCCUPIED", at: utc(6, 0) },
		{ state: "", at: utc(6, 0) },
		{ state: "occupied", at: utc(6, 15) },
		{ state: "free", at: utc(7, 45) },
	];

	const result = hourlyNetFlow(events);
	assert.strictEqual(result[6], 1);
	assert.strictEqual(result[7], -1);
	const totalNonZero = result.filter((v) => v !== 0).length;
	assert.strictEqual(totalNonZero, 2);
});

test("returns 24 zeros for non-array input", () => {
	const zeros = new Array(24).fill(0);
	assert.deepStrictEqual(hourlyNetFlow(null), zeros);
	assert.deepStrictEqual(hourlyNetFlow(undefined), zeros);
	assert.deepStrictEqual(hourlyNetFlow(123), zeros);
	assert.deepStrictEqual(hourlyNetFlow("events"), zeros);
	assert.deepStrictEqual(
		hourlyNetFlow({ state: "occupied", at: utc(5) }),
		zeros,
	);
});

test("does not mutate input array or event objects", () => {
	const first = Object.freeze({ state: "occupied", at: utc(14, 10) });
	const second = Object.freeze({ state: "free", at: utc(14, 50) });
	const events = Object.freeze([first, second]);

	const snapshot = events.map((e) => ({ ...e }));
	const result = hourlyNetFlow(events, 60);

	assert.deepStrictEqual(result, new Array(24).fill(0));
	assert.deepStrictEqual(events, snapshot);
});

test("handles non-finite offsetMinutes by defaulting to 0 and supports empty array", () => {
	const events = [{ state: "occupied", at: utc(4, 30) }];
	assert.strictEqual(hourlyNetFlow(events, Number.NaN)[4], 1);
	assert.strictEqual(hourlyNetFlow(events, Number.POSITIVE_INFINITY)[4], 1);
	assert.strictEqual(hourlyNetFlow(events, "120")[4], 1);
	assert.deepStrictEqual(hourlyNetFlow([]), new Array(24).fill(0));
});

test("events whose shifted time overflows are skipped", () => {
	assert.deepEqual(
		hourlyNetFlow([{ state: "occupied", at: Number.MAX_VALUE }], Number.MAX_VALUE / 60000),
		hourlyNetFlow([]),
	);
});
