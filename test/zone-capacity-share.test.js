const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneCapacityShare } = require("../src/lib/zone-capacity-share");

test("computes capacity share per zone", () => {
	const spots = [
		{ id: "a1", zone: "A" },
		{ id: "a2", zone: "A" },
		{ id: "b1", zone: "B" },
		{ id: "c1", zone: "C" },
	];

	assert.deepEqual(zoneCapacityShare(spots), [
		{ zone: "A", spots: 2, share: 0.5 },
		{ zone: "B", spots: 1, share: 0.25 },
		{ zone: "C", spots: 1, share: 0.25 },
	]);
});

test("rounds share to 3 decimal places", () => {
	const spots = [
		{ id: "a1", zone: "A" },
		{ id: "a2", zone: "A" },
		{ id: "b1", zone: "B" },
	];

	assert.deepEqual(zoneCapacityShare(spots), [
		{ zone: "A", spots: 2, share: 0.667 },
		{ zone: "B", spots: 1, share: 0.333 },
	]);
});

test("returns share of 1 for a single zone", () => {
	const spots = [
		{ id: "n1", zone: "North" },
		{ id: "n2", zone: "North" },
		{ id: "n3", zone: "North" },
	];

	assert.deepEqual(zoneCapacityShare(spots), [
		{ zone: "North", spots: 3, share: 1 },
	]);
});

test("ignores spots with missing, empty, whitespace, or non-string zone and invalid entries", () => {
	const spots = [
		{ id: "a1", zone: "A" },
		{ id: "bad1" },
		{ id: "bad2", zone: "" },
		{ id: "bad3", zone: "   " },
		{ id: "bad4", zone: 42 },
		{ id: "bad5", zone: null },
		null,
		undefined,
		"not-an-object",
		{ id: "b1", zone: " B " },
	];

	assert.deepEqual(zoneCapacityShare(spots), [
		{ zone: "A", spots: 1, share: 0.5 },
		{ zone: "B", spots: 1, share: 0.5 },
	]);
});

test("orders results by spots descending", () => {
	const spots = [
		{ id: "s1", zone: "Small" },
		{ id: "m1", zone: "Medium" },
		{ id: "m2", zone: "Medium" },
		{ id: "l1", zone: "Large" },
		{ id: "l2", zone: "Large" },
		{ id: "l3", zone: "Large" },
		{ id: "l4", zone: "Large" },
	];

	const result = zoneCapacityShare(spots);
	assert.deepEqual(
		result.map((entry) => entry.zone),
		["Large", "Medium", "Small"],
	);
	assert.deepEqual(
		result.map((entry) => entry.spots),
		[4, 2, 1],
	);
});

test("breaks ties in spot count by zone ascending", () => {
	const spots = [
		{ id: "z1", zone: "Z" },
		{ id: "z2", zone: "Z" },
		{ id: "a1", zone: "A" },
		{ id: "a2", zone: "A" },
		{ id: "m1", zone: "M" },
		{ id: "m2", zone: "M" },
	];

	assert.deepEqual(zoneCapacityShare(spots), [
		{ zone: "A", spots: 2, share: 0.333 },
		{ zone: "M", spots: 2, share: 0.333 },
		{ zone: "Z", spots: 2, share: 0.333 },
	]);
});

test("returns empty array for non-array input and empty or all-invalid arrays", () => {
	for (const input of [
		null,
		undefined,
		"A",
		123,
		{},
		[],
		[{ id: "x1" }, { id: "x2", zone: "" }],
	]) {
		assert.deepEqual(zoneCapacityShare(input), []);
	}
});

test("does not mutate the input array or spot objects", () => {
	const spots = [
		{ id: "b1", zone: "B" },
		{ id: "a1", zone: "A" },
		{ id: "a2", zone: "A" },
	];
	const snapshot = JSON.parse(JSON.stringify(spots));

	zoneCapacityShare(spots);

	assert.deepEqual(spots, snapshot);
});
