const test = require("node:test");
const assert = require("node:assert/strict");
const { summarizeSpotsByFilter } = require("../src/lib/summarizeSpotsByFilter");

test("applies the four filters (all, free, accessible, ev) on a mixed list", () => {
	const spots = [
		{ id: "a1", zone: "A", kind: "regular", status: "free" },
		{ id: "a2", zone: "A", kind: "accessible", status: "occupied" },
		{ id: "b1", zone: "B", kind: "ev", status: "free" },
		{ id: "b2", zone: "B", kind: "reserved", status: "unknown" },
	];

	// Filter: all
	const resAll = summarizeSpotsByFilter(spots, "all");
	assert.equal(resAll.filter, "all");
	assert.equal(resAll.spots.length, 4);
	assert.deepEqual(resAll.total, {
		total: 4,
		free: 2,
		occupied: 1,
		unknown: 1,
		occupancyPercent: 33, // 1 occupied / (2 free + 1 occupied) = 1/3 = 33%
	});

	// Filter: free
	const resFree = summarizeSpotsByFilter(spots, "free");
	assert.equal(resFree.filter, "free");
	assert.equal(resFree.spots.length, 2);
	assert.deepEqual(resFree.total, {
		total: 2,
		free: 2,
		occupied: 0,
		unknown: 0,
		occupancyPercent: 0,
	});

	// Filter: accessible
	const resAcc = summarizeSpotsByFilter(spots, "accessible");
	assert.equal(resAcc.filter, "accessible");
	assert.equal(resAcc.spots.length, 1);
	assert.equal(resAcc.spots[0].id, "a2");

	// Filter: ev
	const resEv = summarizeSpotsByFilter(spots, "ev");
	assert.equal(resEv.filter, "ev");
	assert.equal(resEv.spots.length, 1);
	assert.equal(resEv.spots[0].id, "b1");
});

test("normalizes filter strings and handles unknown or missing filters", () => {
	const spots = [{ id: "a1", zone: "A", status: "free" }];

	assert.equal(summarizeSpotsByFilter(spots, " EV ").filter, "ev");
	assert.equal(summarizeSpotsByFilter(spots, "Free").filter, "free");
	assert.equal(summarizeSpotsByFilter(spots, "UNKNOWN").filter, "all");
	assert.equal(summarizeSpotsByFilter(spots, undefined).filter, "all");
	assert.equal(summarizeSpotsByFilter(spots, null).filter, "all");
	assert.equal(summarizeSpotsByFilter(spots, 123).filter, "all");
});

test("computes per-zone counters and occupancy percent for two zones", () => {
	const spots = [
		{ id: "a1", zone: "ZONE-A", status: "free" },
		{ id: "a2", zone: "ZONE-A", status: "occupied" },
		{ id: "b1", zone: "ZONE-B", status: "free" },
		{ id: "b2", zone: "ZONE-B", status: "free" },
		{ id: "b3", zone: "ZONE-B", status: "occupied" },
	];

	const res = summarizeSpotsByFilter(spots, "all");
	assert.deepEqual(res.zones, {
		"ZONE-A": {
			total: 2,
			free: 1,
			occupied: 1,
			unknown: 0,
			occupancyPercent: 50, // 1 / (1 + 1) = 50%
		},
		"ZONE-B": {
			total: 3,
			free: 2,
			occupied: 1,
			unknown: 0,
			occupancyPercent: 33, // 1 / (2 + 1) = 1/3 = 33%
		},
	});
});

test("handles empty array input", () => {
	const res = summarizeSpotsByFilter([], "free");
	assert.equal(res.filter, "free");
	assert.deepEqual(res.spots, []);
	assert.deepEqual(res.total, {
		total: 0,
		free: 0,
		occupied: 0,
		unknown: 0,
		occupancyPercent: 0,
	});
	assert.deepEqual(res.zones, {});
});

test("handles zone with 0 free (100% occupancy)", () => {
	const spots = [
		{ id: "c1", zone: "C", status: "occupied" },
		{ id: "c2", zone: "C", status: "occupied" },
	];

	const res = summarizeSpotsByFilter(spots, "all");
	assert.equal(res.zones.C.occupancyPercent, 100);
	assert.equal(res.total.occupancyPercent, 100);
});

test("handles zone where every status is unknown (0 occupancy, never NaN)", () => {
	const spots = [
		{ id: "d1", zone: "D", status: "unknown" },
		{ id: "d2", zone: "D" }, // missing status counts as unknown
	];

	const res = summarizeSpotsByFilter(spots, "all");
	assert.equal(res.zones.D.occupancyPercent, 0);
	assert.equal(res.total.occupancyPercent, 0);
	assert.notEqual(res.zones.D.occupancyPercent, NaN);
	assert.notEqual(res.total.occupancyPercent, NaN);
});

test("handles non-array input gracefully", () => {
	for (const input of [null, undefined, "not-an-array", 42, {}]) {
		const res = summarizeSpotsByFilter(input, "free");
		assert.equal(res.filter, "free");
		assert.deepEqual(res.spots, []);
		assert.deepEqual(res.total, {
			total: 0,
			free: 0,
			occupied: 0,
			unknown: 0,
			occupancyPercent: 0,
		});
		assert.deepEqual(res.zones, {});
	}
});

test("ignores null and non-object items in spots array", () => {
	const spots = [
		null,
		undefined,
		42,
		"string-item",
		{ id: "valid-1", zone: "A", status: "free" },
	];

	const res = summarizeSpotsByFilter(spots, "all");
	assert.equal(res.spots.length, 1);
	assert.equal(res.spots[0].id, "valid-1");
	assert.equal(res.total.total, 1);
});

test("handles missing kind and missing status correctly", () => {
	const spots = [
		{ id: "e1", zone: "E" }, // missing kind -> regular, missing status -> unknown
		{ id: "e2", zone: "E", kind: "ev", status: "free" },
	];

	const res = summarizeSpotsByFilter(spots, "ev");
	assert.equal(res.spots.length, 1);
	assert.equal(res.spots[0].id, "e2");
});

test("falls back zone from id and to DEFAULT", () => {
	const spots = [
		{ id: "a-1", status: "free" }, // zone from id 'a' -> 'A'
		{ status: "occupied" }, // fallback to DEFAULT
	];

	const res = summarizeSpotsByFilter(spots, "all");
	assert.deepEqual(Object.keys(res.zones).sort(), ["A", "DEFAULT"]);
	assert.equal(res.zones.A.total, 1);
	assert.equal(res.zones.DEFAULT.total, 1);
});

test("does not mutate the input array or spot objects", () => {
	const spots = [
		{ id: "a1", zone: "A", kind: "ev", status: "free" },
		{ id: "b1", zone: "B", kind: "regular", status: "occupied" },
	];
	const original = JSON.parse(JSON.stringify(spots));

	summarizeSpotsByFilter(spots, "ev");

	assert.deepEqual(spots, original);
});
