"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneBusyRank } = require("../src/lib/zone-busy-rank");

test("counts occupied spots per zone", () => {
	const spots = [
		{ id: "A-1", zone: "A", occupied: true },
		{ id: "A-2", zone: "A", occupied: true },
		{ id: "A-3", zone: "A", occupied: false },
		{ id: "B-1", zone: "B", occupied: true },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "A", occupied: 2, rank: 1 },
		{ zone: "B", occupied: 1, rank: 2 },
	]);
});

test("orders by occupied descending then zone ascending", () => {
	const spots = [
		{ id: "1", zone: "C", occupied: true },
		{ id: "2", zone: "A", occupied: true },
		{ id: "3", zone: "B", occupied: true },
		{ id: "4", zone: "B", occupied: true },
		{ id: "5", zone: "B", occupied: true },
		{ id: "6", zone: "D", occupied: true },
		{ id: "7", zone: "D", occupied: true },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "B", occupied: 3, rank: 1 },
		{ zone: "D", occupied: 2, rank: 2 },
		{ zone: "A", occupied: 1, rank: 3 },
		{ zone: "C", occupied: 1, rank: 3 },
	]);
});

test("assigns competition ranking (1, 2, 2, 4) for ties", () => {
	const spots = [
		{ id: "1", zone: "North", occupied: true },
		{ id: "2", zone: "North", occupied: true },
		{ id: "3", zone: "North", occupied: true },
		{ id: "4", zone: "East", occupied: true },
		{ id: "5", zone: "East", occupied: true },
		{ id: "6", zone: "West", occupied: true },
		{ id: "7", zone: "West", occupied: true },
		{ id: "8", zone: "South", occupied: true },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "North", occupied: 3, rank: 1 },
		{ zone: "East", occupied: 2, rank: 2 },
		{ zone: "West", occupied: 2, rank: 2 },
		{ zone: "South", occupied: 1, rank: 4 },
	]);
});

test("includes zones with zero occupied spots when boolean occupied is present", () => {
	const spots = [
		{ id: "A-1", zone: "A", occupied: true },
		{ id: "B-1", zone: "B", occupied: false },
		{ id: "C-1", zone: "C", occupied: false },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "A", occupied: 1, rank: 1 },
		{ zone: "B", occupied: 0, rank: 2 },
		{ zone: "C", occupied: 0, rank: 2 },
	]);
});

test("ignores spots with missing, empty, or non-string zone and invalid items", () => {
	const spots = [
		null,
		undefined,
		"spot",
		42,
		{ id: "1", occupied: true },
		{ id: "2", zone: "", occupied: true },
		{ id: "3", zone: "   ", occupied: true },
		{ id: "4", zone: 123, occupied: true },
		{ id: "5", zone: null, occupied: false },
		{ id: "6", zone: " Valid ", occupied: true },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "Valid", occupied: 1, rank: 1 },
	]);
});

test("ignores spots with non-boolean occupied values", () => {
	const spots = [
		{ id: "1", zone: "A", occupied: "true" },
		{ id: "2", zone: "A", occupied: 1 },
		{ id: "3", zone: "A", occupied: 0 },
		{ id: "4", zone: "A", occupied: null },
		{ id: "5", zone: "A" },
		{ id: "6", zone: "B", occupied: true },
		{ id: "7", zone: "B", occupied: "yes" },
		{ id: "8", zone: "C", occupied: false },
	];

	assert.deepStrictEqual(zoneBusyRank(spots), [
		{ zone: "B", occupied: 1, rank: 1 },
		{ zone: "C", occupied: 0, rank: 2 },
	]);
});

test("returns empty array for non-array or empty inputs", () => {
	assert.deepStrictEqual(zoneBusyRank([]), []);
	assert.deepStrictEqual(zoneBusyRank(null), []);
	assert.deepStrictEqual(zoneBusyRank(undefined), []);
	assert.deepStrictEqual(zoneBusyRank("A"), []);
	assert.deepStrictEqual(zoneBusyRank(123), []);
	assert.deepStrictEqual(zoneBusyRank({ zone: "A", occupied: true }), []);
});

test("does not mutate the input array or spot objects", () => {
	const spots = [
		{ id: "1", zone: " B ", occupied: true },
		{ id: "2", zone: "A", occupied: false },
		{ id: "3", zone: "A", occupied: true },
	];
	const snapshot = JSON.parse(JSON.stringify(spots));

	const result = zoneBusyRank(spots);

	assert.deepStrictEqual(spots, snapshot);
	assert.deepStrictEqual(result, [
		{ zone: "A", occupied: 1, rank: 1 },
		{ zone: "B", occupied: 1, rank: 1 },
	]);
});

test("sort comparator treats an entry as equal to itself", () => {
	const originalSort = Array.prototype.sort;
	const selfCompare = [];
	Array.prototype.sort = function (compare) {
		if (typeof compare === "function" && this.length > 0) {
			selfCompare.push(compare(this[0], this[0]));
		}
		return originalSort.call(this, compare);
	};
	try {
		zoneBusyRank([{ zone: "A", occupied: true }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(selfCompare.length > 0);
	assert.ok(selfCompare.every((v) => v === 0));
});
