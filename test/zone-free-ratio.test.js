const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneFreeRatio, leastFreeZone } = require("../src/lib/zone-free-ratio");

test("counts a single zone", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", zone: "A", occupied: false },
			{ id: "2", zone: "A", occupied: true },
			{ id: "3", zone: "A", occupied: false },
			{ id: "4", zone: "A", occupied: true },
		]),
		[{ zone: "A", total: 4, free: 2, ratio: 0.5 }],
	);
});

test("groups several zones and sorts by zone ascending", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", zone: "B", occupied: true },
			{ id: "2", zone: "A", occupied: false },
			{ id: "3", zone: "B", occupied: false },
			{ id: "4", zone: "A", occupied: true },
			{ id: "5", zone: "C", occupied: false },
		]),
		[
			{ zone: "A", total: 2, free: 1, ratio: 0.5 },
			{ zone: "B", total: 2, free: 1, ratio: 0.5 },
			{ zone: "C", total: 1, free: 1, ratio: 1 },
		],
	);
});

test("trims zone names before grouping", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", zone: " A ", occupied: false },
			{ id: "2", zone: "A", occupied: true },
			{ id: "3", zone: "  B", occupied: false },
		]),
		[
			{ zone: "A", total: 2, free: 1, ratio: 0.5 },
			{ zone: "B", total: 1, free: 1, ratio: 1 },
		],
	);
});

test("rounds ratio to 3 decimals", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", zone: "A", occupied: false },
			{ id: "2", zone: "A", occupied: true },
			{ id: "3", zone: "A", occupied: true },
			{ id: "4", zone: "B", occupied: false },
			{ id: "5", zone: "B", occupied: false },
			{ id: "6", zone: "B", occupied: true },
		]),
		[
			{ zone: "A", total: 3, free: 1, ratio: 0.333 },
			{ zone: "B", total: 3, free: 2, ratio: 0.667 },
		],
	);
});

test("counts missing or empty zone as unknown", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", occupied: false },
			{ id: "2", zone: "", occupied: true },
			{ id: "3", zone: "   ", occupied: false },
			{ id: "4", zone: "A", occupied: false },
		]),
		[
			{ zone: "A", total: 1, free: 1, ratio: 1 },
			{ zone: "unknown", total: 3, free: 2, ratio: 0.667 },
		],
	);
});

test("ignores spots whose occupied is not boolean", () => {
	assert.deepStrictEqual(
		zoneFreeRatio([
			{ id: "1", zone: "A", occupied: false },
			{ id: "2", zone: "A", occupied: "false" },
			{ id: "3", zone: "A", occupied: 0 },
			{ id: "4", zone: "A", occupied: null },
			{ id: "5", zone: "A" },
			{ id: "6", zone: "B", occupied: 1 },
			{ id: "7", zone: "A", occupied: true },
		]),
		[{ zone: "A", total: 2, free: 1, ratio: 0.5 }],
	);
});

test("returns [] for empty and non-array input", () => {
	assert.deepStrictEqual(zoneFreeRatio([]), []);
	assert.deepStrictEqual(zoneFreeRatio(null), []);
	assert.deepStrictEqual(zoneFreeRatio(undefined), []);
	assert.deepStrictEqual(zoneFreeRatio("spots"), []);
	assert.deepStrictEqual(zoneFreeRatio({}), []);
	assert.deepStrictEqual(zoneFreeRatio(42), []);
});

test("leastFreeZone picks the zone with the lowest ratio", () => {
	const rows = zoneFreeRatio([
		{ id: "1", zone: "A", occupied: false },
		{ id: "2", zone: "B", occupied: true },
		{ id: "3", zone: "B", occupied: true },
		{ id: "4", zone: "C", occupied: false },
		{ id: "5", zone: "C", occupied: true },
	]);

	assert.deepStrictEqual(leastFreeZone(rows), {
		zone: "B",
		total: 2,
		free: 0,
		ratio: 0,
	});
});

test("leastFreeZone breaks ties by zone ascending and handles empty input", () => {
	assert.deepStrictEqual(
		leastFreeZone([
			{ zone: "B", total: 2, free: 1, ratio: 0.5 },
			{ zone: "A", total: 4, free: 2, ratio: 0.5 },
			{ zone: "C", total: 1, free: 1, ratio: 1 },
		]),
		{ zone: "A", total: 4, free: 2, ratio: 0.5 },
	);
	assert.strictEqual(leastFreeZone([]), null);
	assert.strictEqual(leastFreeZone(null), null);
	assert.strictEqual(leastFreeZone(undefined), null);
	assert.strictEqual(leastFreeZone("rows"), null);
});

test("does not mutate inputs", () => {
	const spots = [
		{ id: "1", zone: " B ", occupied: false },
		{ id: "2", zone: "A", occupied: true },
		{ id: "3", zone: "A", occupied: "yes" },
	];
	const spotsCopy = JSON.parse(JSON.stringify(spots));

	const rows = zoneFreeRatio(spots);
	assert.deepStrictEqual(spots, spotsCopy);

	const rowsCopy = JSON.parse(JSON.stringify(rows));
	leastFreeZone(rows);
	assert.deepStrictEqual(rows, rowsCopy);
	assert.deepStrictEqual(spots, spotsCopy);
});

test("malformed spots and rows are skipped", () => {
	assert.deepEqual(zoneFreeRatio([null, 7, "A"]), []);
	const best = leastFreeZone([
		null,
		"row",
		{ zone: "A", ratio: Number.NaN },
		{ zone: "B", ratio: "0.1" },
		{ zone: 3, ratio: 0.1 },
		{ zone: "C", ratio: 0.5 },
	]);
	assert.equal(best.zone, "C");
});
