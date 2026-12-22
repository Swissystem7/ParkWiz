"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { freeSpotsByZone } = require("../src/lib/free-spots-by-zone");

test("grouping free spots by parking zone", () => {
	const spots = [
		{ id: "B-2", zone: "B", occupied: false },
		{ id: "A-1", zone: "A", occupied: false },
		{ id: "B-1", zone: "B", occupied: false },
		{ id: "A-2", zone: "A", occupied: false },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "A", spotIds: ["A-1", "A-2"] },
		{ zone: "B", spotIds: ["B-1", "B-2"] },
	]);
});

test("ids are sorted ascending within each zone", () => {
	const spots = [
		{ id: "A-10", zone: "A", occupied: false },
		{ id: "A-2", zone: "A", occupied: false },
		{ id: "A-1", zone: "A", occupied: false },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "A", spotIds: ["A-1", "A-10", "A-2"] },
	]);
});

test("duplicate spot IDs are removed", () => {
	const spots = [
		{ id: "A-1", zone: "A", occupied: false },
		{ id: "A-1", zone: "A", occupied: false },
		{ id: "A-2", zone: "A", occupied: false },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "A", spotIds: ["A-1", "A-2"] },
	]);
});

test("occupied spots or spots with occupied !== false are ignored", () => {
	const spots = [
		{ id: "A-1", zone: "A", occupied: true },
		{ id: "A-2", zone: "A", occupied: false },
		{ id: "A-3", zone: "A" },
		{ id: "A-4", zone: "A", occupied: null },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "A", spotIds: ["A-2"] },
	]);
});

test("missing or invalid zone is ignored", () => {
	const spots = [
		{ id: "A-1", occupied: false },
		{ id: "A-2", zone: "", occupied: false },
		{ id: "A-3", zone: "   ", occupied: false },
		{ id: "A-4", zone: null, occupied: false },
		{ id: "A-5", zone: 123, occupied: false },
		{ id: "B-1", zone: "B", occupied: false },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "B", spotIds: ["B-1"] },
	]);
});

test("zones are sorted ascending", () => {
	const spots = [
		{ id: "C-1", zone: "C", occupied: false },
		{ id: "A-1", zone: "A", occupied: false },
		{ id: "B-1", zone: "B", occupied: false },
	];

	const result = freeSpotsByZone(spots);

	assert.deepStrictEqual(result, [
		{ zone: "A", spotIds: ["A-1"] },
		{ zone: "B", spotIds: ["B-1"] },
		{ zone: "C", spotIds: ["C-1"] },
	]);
});

test("non-array inputs return empty array", () => {
	assert.deepStrictEqual(freeSpotsByZone(null), []);
	assert.deepStrictEqual(freeSpotsByZone(undefined), []);
	assert.deepStrictEqual(freeSpotsByZone({}), []);
	assert.deepStrictEqual(freeSpotsByZone("spots"), []);
	assert.deepStrictEqual(freeSpotsByZone(123), []);
});

test("inputs are not mutated", () => {
	const spots = [
		{ id: "A-2", zone: "A", occupied: false },
		{ id: "A-1", zone: "A", occupied: false },
		{ id: "B-1", zone: "B", occupied: true },
	];
	const originalSpots = JSON.parse(JSON.stringify(spots));

	freeSpotsByZone(spots);

	assert.deepStrictEqual(spots, originalSpots);
});

test("non-object spots and free spots without an id are skipped", () => {
	assert.deepEqual(
		freeSpotsByZone([null, "A1", { id: "  ", zone: "A", occupied: false }, { zone: "A", occupied: false }]),
		[],
	);
});
