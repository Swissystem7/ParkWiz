"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneExitCounts } = require("../src/lib/zone-exit-counts.js");

test("counts exits per zone", () => {
	const events = [
		{ zone: "A", state: "free" },
		{ zone: "B", state: "free" },
		{ zone: "A", state: "free" },
		{ zone: "A", state: "free" },
	];
	assert.deepEqual(zoneExitCounts(events), [
		{ zone: "A", exits: 3 },
		{ zone: "B", exits: 1 },
	]);
});

test("occupied events are ignored", () => {
	const events = [
		{ zone: "A", state: "occupied" },
		{ zone: "A", state: "free" },
		{ zone: "B", state: "occupied" },
		{ zone: "C", state: "unknown" },
		{ zone: "D" },
	];
	assert.deepEqual(zoneExitCounts(events), [{ zone: "A", exits: 1 }]);
});

test("missing or empty zone is ignored", () => {
	const events = [
		{ state: "free" },
		{ zone: "", state: "free" },
		{ zone: "   ", state: "free" },
		{ zone: null, state: "free" },
		{ zone: 42, state: "free" },
		{ zone: "North", state: "free" },
	];
	assert.deepEqual(zoneExitCounts(events), [{ zone: "North", exits: 1 }]);
});

test("orders results by exits descending", () => {
	const events = [
		{ zone: "Z", state: "free" },
		{ zone: "M", state: "free" },
		{ zone: "M", state: "free" },
		{ zone: "M", state: "free" },
		{ zone: "A", state: "free" },
		{ zone: "A", state: "free" },
	];
	assert.deepEqual(zoneExitCounts(events), [
		{ zone: "M", exits: 3 },
		{ zone: "A", exits: 2 },
		{ zone: "Z", exits: 1 },
	]);
});

test("breaks ties by zone ascending", () => {
	const events = [
		{ zone: "C", state: "free" },
		{ zone: "A", state: "free" },
		{ zone: "B", state: "free" },
		{ zone: "C", state: "free" },
		{ zone: "A", state: "free" },
		{ zone: "B", state: "free" },
	];
	assert.deepEqual(zoneExitCounts(events), [
		{ zone: "A", exits: 2 },
		{ zone: "B", exits: 2 },
		{ zone: "C", exits: 2 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepEqual(zoneExitCounts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepEqual(zoneExitCounts(null), []);
	assert.deepEqual(zoneExitCounts(undefined), []);
	assert.deepEqual(zoneExitCounts(123), []);
	assert.deepEqual(zoneExitCounts("A"), []);
	assert.deepEqual(zoneExitCounts({ zone: "A", state: "free" }), []);
});

test("inputs are not mutated", () => {
	const first = Object.freeze({ zone: "B", state: "free" });
	const second = Object.freeze({ zone: "A", state: "occupied" });
	const third = Object.freeze({ zone: "A", state: "free" });
	const events = Object.freeze([first, second, third]);

	const res = zoneExitCounts(events);
	assert.deepEqual(res, [
		{ zone: "A", exits: 1 },
		{ zone: "B", exits: 1 },
	]);
	assert.deepEqual(events, [
		{ zone: "B", state: "free" },
		{ zone: "A", state: "occupied" },
		{ zone: "A", state: "free" },
	]);
});

test("ignores non-object entries and handles whitespace and prototype keys", () => {
	const events = [
		null,
		undefined,
		"free",
		{ zone: "  A  ", state: "  FREE  " },
		{ zone: "constructor", state: "free" },
		{ zone: "toString", state: "free" },
	];
	assert.deepEqual(zoneExitCounts(events), [
		{ zone: "A", exits: 1 },
		{ zone: "constructor", exits: 1 },
		{ zone: "toString", exits: 1 },
	]);
});

test("sort comparator is consistent: self is equal, swapped pairs flip sign", () => {
	const originalSort = Array.prototype.sort;
	const checks = [];
	Array.prototype.sort = function (compare) {
		if (typeof compare === "function") {
			for (const a of this) {
				checks.push([compare(a, a), 0]);
				for (const b of this) {
					if (a !== b) checks.push([Math.sign(compare(a, b)), -Math.sign(compare(b, a))]);
				}
			}
		}
		return originalSort.call(this, compare);
	};
	try {
		zoneExitCounts([{ zone: "B", state: "free" }, { zone: "A", state: "free" }, { zone: "C", state: "free" }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
