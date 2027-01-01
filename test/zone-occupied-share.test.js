"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneOccupiedShare } = require("../src/lib/zone-occupied-share");

test("computes occupied share per zone", () => {
	const spots = [
		{ id: "A1", zone: "A", occupied: true },
		{ id: "A2", zone: "A", occupied: false },
		{ id: "A3", zone: "A", occupied: true },
		{ id: "A4", zone: "A", occupied: false },
		{ id: "B1", zone: "B", occupied: true },
		{ id: "B2", zone: "B", occupied: false },
		{ id: "B3", zone: "B", occupied: false },
		{ id: "B4", zone: "B", occupied: false },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "A", total: 4, occupied: 2, share: 0.5 },
		{ zone: "B", total: 4, occupied: 1, share: 0.25 },
	]);
});

test("rounds share to 3 decimal places", () => {
	const spots = [
		{ id: "A1", zone: "A", occupied: true },
		{ id: "A2", zone: "A", occupied: false },
		{ id: "A3", zone: "A", occupied: false },
		{ id: "B1", zone: "B", occupied: true },
		{ id: "B2", zone: "B", occupied: true },
		{ id: "B3", zone: "B", occupied: false },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "A", total: 3, occupied: 1, share: 0.333 },
		{ zone: "B", total: 3, occupied: 2, share: 0.667 },
	]);
});

test("returns share 0 for a fully free zone", () => {
	const spots = [
		{ id: "F1", zone: "Free", occupied: false },
		{ id: "F2", zone: "Free", occupied: false },
		{ id: "F3", zone: "Free", occupied: false },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "Free", total: 3, occupied: 0, share: 0 },
	]);
});

test("returns share 1 for a fully occupied zone", () => {
	const spots = [
		{ id: "O1", zone: "Full", occupied: true },
		{ id: "O2", zone: "Full", occupied: true },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "Full", total: 2, occupied: 2, share: 1 },
	]);
});

test("ignores spots with missing, empty, or non-string zone", () => {
	const spots = [
		{ id: "X1", occupied: true },
		{ id: "X2", zone: "", occupied: true },
		{ id: "X3", zone: "   ", occupied: false },
		{ id: "X4", zone: null, occupied: true },
		{ id: "X5", zone: 42, occupied: true },
		{ id: "A1", zone: "A", occupied: true },
		{ id: "A2", zone: "A", occupied: false },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "A", total: 2, occupied: 1, share: 0.5 },
	]);
});

test("ignores spots with non-boolean occupied values", () => {
	const spots = [
		{ id: "A1", zone: "A", occupied: 1 },
		{ id: "A2", zone: "A", occupied: 0 },
		{ id: "A3", zone: "A", occupied: "true" },
		{ id: "A4", zone: "A", occupied: null },
		{ id: "A5", zone: "A" },
		{ id: "A6", zone: "A", occupied: true },
		{ id: "B1", zone: "B", occupied: "yes" },
	];

	assert.deepEqual(zoneOccupiedShare(spots), [
		{ zone: "A", total: 1, occupied: 1, share: 1 },
	]);
});

test("sorts output zones ascending", () => {
	const spots = [
		{ id: "C1", zone: "C", occupied: true },
		{ id: "A1", zone: "A", occupied: false },
		{ id: "B1", zone: "B", occupied: true },
		{ id: "B2", zone: "B", occupied: false },
	];

	const result = zoneOccupiedShare(spots);
	assert.deepEqual(
		result.map((entry) => entry.zone),
		["A", "B", "C"],
	);
	assert.deepEqual(result, [
		{ zone: "A", total: 1, occupied: 0, share: 0 },
		{ zone: "B", total: 2, occupied: 1, share: 0.5 },
		{ zone: "C", total: 1, occupied: 1, share: 1 },
	]);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(zoneOccupiedShare(null), []);
	assert.deepEqual(zoneOccupiedShare(undefined), []);
	assert.deepEqual(zoneOccupiedShare("A"), []);
	assert.deepEqual(zoneOccupiedShare(123), []);
	assert.deepEqual(zoneOccupiedShare({ zone: "A", occupied: true }), []);
});

test("ignores non-object items and handles empty array", () => {
	assert.deepEqual(zoneOccupiedShare([]), []);
	assert.deepEqual(
		zoneOccupiedShare([
			null,
			undefined,
			"spot",
			42,
			{ id: "A1", zone: "A", occupied: false },
		]),
		[{ zone: "A", total: 1, occupied: 0, share: 0 }],
	);
});
