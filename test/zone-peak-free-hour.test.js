const test = require("node:test");
const assert = require("node:assert/strict");
const { zonePeakFreeHour } = require("../src/lib/zone-peak-free-hour");

test("finds the peak free hour per zone", () => {
	const events = [
		{ zone: "A", hour: 14, state: "free" },
		{ zone: "A", hour: 14, state: "free" },
		{ zone: "A", hour: 15, state: "free" },
		{ zone: "B", hour: 16, state: "free" },
		{ zone: "B", hour: 17, state: "free" },
		{ zone: "B", hour: 17, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 2 },
		{ zone: "B", hour: 17, freeEvents: 2 },
	]);
});

test("breaks ties by using the smallest hour", () => {
	const events = [
		{ zone: "A", hour: 18, state: "free" },
		{ zone: "A", hour: 13, state: "free" },
		{ zone: "A", hour: 18, state: "free" },
		{ zone: "A", hour: 13, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 13, freeEvents: 2 },
	]);
});

test("ignores non-free states", () => {
	const events = [
		{ zone: "A", hour: 14, state: "occupied" },
		{ zone: "A", hour: 14, state: "occupied" },
		{ zone: "A", hour: 15, state: "unknown" },
		{ zone: "A", hour: 16, state: "free" },
		{ zone: "B", hour: 10, state: "occupied" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 16, freeEvents: 1 },
	]);
});

test("matches free case-insensitively", () => {
	const events = [
		{ zone: "A", hour: 14, state: "FREE" },
		{ zone: "A", hour: 14, state: "Free" },
		{ zone: "A", hour: 15, state: "fReE" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 2 },
	]);
});

test("ignores hours out of range or not integers", () => {
	const events = [
		{ zone: "A", hour: -1, state: "free" },
		{ zone: "A", hour: 24, state: "free" },
		{ zone: "A", hour: 14.5, state: "free" },
		{ zone: "A", hour: "14", state: "free" },
		{ zone: "A", hour: Number.NaN, state: "free" },
		{ zone: "A", hour: 15, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 15, freeEvents: 1 },
	]);
});

test("ignores null and non-object records", () => {
	const events = [
		null,
		undefined,
		"free",
		42,
		true,
		{ zone: "A", hour: 14, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 1 },
	]);
});

test("ignores zones that are empty after trim", () => {
	const events = [
		{ zone: "", hour: 14, state: "free" },
		{ zone: "   ", hour: 14, state: "free" },
		{ zone: " A ", hour: 14, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 1 },
	]);
});

test("normalises numeric zones", () => {
	const events = [
		{ zone: 2, hour: 14, state: "free" },
		{ zone: 2, hour: 14, state: "free" },
		{ zone: 10, hour: 9, state: "free" },
		{ zone: 0, hour: 8, state: "free" },
		{ zone: Number.NaN, hour: 8, state: "free" },
		{ zone: Number.POSITIVE_INFINITY, hour: 8, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "0", hour: 8, freeEvents: 1 },
		{ zone: "10", hour: 9, freeEvents: 1 },
		{ zone: "2", hour: 14, freeEvents: 2 },
	]);
});

test("returns results sorted by zone ascending", () => {
	const events = [
		{ zone: "C", hour: 10, state: "free" },
		{ zone: "A", hour: 11, state: "free" },
		{ zone: "B", hour: 12, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 11, freeEvents: 1 },
		{ zone: "B", hour: 12, freeEvents: 1 },
		{ zone: "C", hour: 10, freeEvents: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zonePeakFreeHour([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zonePeakFreeHour(null), []);
	assert.deepStrictEqual(zonePeakFreeHour(undefined), []);
	assert.deepStrictEqual(zonePeakFreeHour({}), []);
	assert.deepStrictEqual(zonePeakFreeHour("events"), []);
	assert.deepStrictEqual(zonePeakFreeHour(42), []);
});

test("ignores records with invalid zone or state types", () => {
	const events = [
		{ zone: true, hour: 14, state: "free" },
		{ zone: {}, hour: 14, state: "free" },
		{ hour: 14, state: "free" },
		{ zone: "A", hour: 14, state: 1 },
		{ zone: "A", hour: 14 },
		{ zone: "A", hour: 14, state: "free" },
	];

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 1 },
	]);
});

test("does not mutate the input", () => {
	const events = [
		{ zone: "B", hour: 17, state: "free" },
		{ zone: "A", hour: 14, state: "occupied" },
		{ zone: "A", hour: 14, state: "free" },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	assert.deepStrictEqual(zonePeakFreeHour(events), [
		{ zone: "A", hour: 14, freeEvents: 1 },
		{ zone: "B", hour: 17, freeEvents: 1 },
	]);
	assert.deepStrictEqual(events, snapshot);
});
