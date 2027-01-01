const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneArrivalCounts } = require("../src/lib/zone-arrival-counts");

test("counts occupied arrivals per zone", () => {
	const events = [
		{ zone: "A", state: "occupied" },
		{ zone: "B", state: "occupied" },
		{ zone: "A", state: "occupied" },
		{ zone: "A", state: "occupied" },
		{ zone: "C", state: "occupied" },
		{ zone: "B", state: "occupied" },
	];

	assert.deepStrictEqual(zoneArrivalCounts(events), [
		{ zone: "A", arrivals: 3 },
		{ zone: "B", arrivals: 2 },
		{ zone: "C", arrivals: 1 },
	]);
});

test("ignores free and non-occupied events", () => {
	const events = [
		{ zone: "A", state: "occupied" },
		{ zone: "A", state: "free" },
		{ zone: "B", state: "free" },
		{ zone: "C", state: "unknown" },
		{ zone: "D" },
		{ zone: "E", state: null },
	];

	assert.deepStrictEqual(zoneArrivalCounts(events), [
		{ zone: "A", arrivals: 1 },
	]);
});

test("ignores events with missing, empty, or non-string zone", () => {
	const events = [
		{ state: "occupied" },
		{ zone: "", state: "occupied" },
		{ zone: "   ", state: "occupied" },
		{ zone: null, state: "occupied" },
		{ zone: 42, state: "occupied" },
		null,
		undefined,
		"occupied",
		{ zone: "North", state: "occupied" },
	];

	assert.deepStrictEqual(zoneArrivalCounts(events), [
		{ zone: "North", arrivals: 1 },
	]);
});

test("orders zones by arrivals descending", () => {
	const events = [
		{ zone: "Z1", state: "occupied" },
		{ zone: "Z2", state: "occupied" },
		{ zone: "Z2", state: "occupied" },
		{ zone: "Z3", state: "occupied" },
		{ zone: "Z3", state: "occupied" },
		{ zone: "Z3", state: "occupied" },
	];

	assert.deepStrictEqual(zoneArrivalCounts(events), [
		{ zone: "Z3", arrivals: 3 },
		{ zone: "Z2", arrivals: 2 },
		{ zone: "Z1", arrivals: 1 },
	]);
});

test("breaks ties by zone ascending", () => {
	const events = [
		{ zone: "C", state: "occupied" },
		{ zone: "A", state: "occupied" },
		{ zone: "B", state: "occupied" },
		{ zone: "C", state: "occupied" },
		{ zone: "A", state: "occupied" },
		{ zone: "B", state: "occupied" },
		{ zone: "D", state: "occupied" },
	];

	assert.deepStrictEqual(zoneArrivalCounts(events), [
		{ zone: "A", arrivals: 2 },
		{ zone: "B", arrivals: 2 },
		{ zone: "C", arrivals: 2 },
		{ zone: "D", arrivals: 1 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneArrivalCounts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneArrivalCounts(null), []);
	assert.deepStrictEqual(zoneArrivalCounts(undefined), []);
	assert.deepStrictEqual(zoneArrivalCounts("A"), []);
	assert.deepStrictEqual(zoneArrivalCounts(123), []);
	assert.deepStrictEqual(
		zoneArrivalCounts({ zone: "A", state: "occupied" }),
		[],
	);
	assert.deepStrictEqual(zoneArrivalCounts(true), []);
});

test("does not mutate input array or event objects", () => {
	const events = [
		Object.freeze({ zone: "B", state: "occupied" }),
		Object.freeze({ zone: "A", state: "occupied" }),
		Object.freeze({ zone: "B", state: "free" }),
	];
	Object.freeze(events);
	const snapshot = events.map((e) => ({ ...e }));

	const result = zoneArrivalCounts(events);

	assert.deepStrictEqual(result, [
		{ zone: "A", arrivals: 1 },
		{ zone: "B", arrivals: 1 },
	]);
	assert.deepStrictEqual(events, snapshot);
});
