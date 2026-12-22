"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { levelExitCounts } = require("../src/lib/level-exit-counts.js");

test("counts free events per level", () => {
	const events = [
		{ level: "B1", state: "free" },
		{ level: "B2", state: "free" },
		{ level: "B1", state: "free" },
		{ level: "B1", state: "free" },
	];

	assert.deepEqual(levelExitCounts(events), [
		{ level: "B1", exits: 3 },
		{ level: "B2", exits: 1 },
	]);
});

test("normalises finite numeric levels with String and merges with matching strings", () => {
	const events = [
		{ level: 0, state: "free" },
		{ level: "0", state: "free" },
		{ level: -1, state: "free" },
		{ level: 2, state: "free" },
		{ level: Number.NaN, state: "free" },
		{ level: Number.POSITIVE_INFINITY, state: "free" },
		{ level: Number.NEGATIVE_INFINITY, state: "free" },
	];

	assert.deepEqual(levelExitCounts(events), [
		{ level: "0", exits: 2 },
		{ level: "-1", exits: 1 },
		{ level: "2", exits: 1 },
	]);
});

test("ignores occupied and non-free events", () => {
	const events = [
		{ level: "P1", state: "occupied" },
		{ level: "P1", state: "unknown" },
		{ level: "P1", state: "FREE" },
		{ level: "P1" },
		{ level: "P2", state: "free" },
		{ level: "P2", state: "occupied" },
	];

	assert.deepEqual(levelExitCounts(events), [{ level: "P2", exits: 1 }]);
});

test("ignores events with missing, empty, or invalid levels", () => {
	const events = [
		{ state: "free" },
		{ level: "", state: "free" },
		{ level: "   ", state: "free" },
		{ level: null, state: "free" },
		{ level: undefined, state: "free" },
		{ level: true, state: "free" },
		{ level: {}, state: "free" },
		null,
		undefined,
		"invalid",
		{ level: "L1", state: "free" },
	];

	assert.deepEqual(levelExitCounts(events), [{ level: "L1", exits: 1 }]);
});

test("orders results by exits descending", () => {
	const events = [
		{ level: "A", state: "free" },
		{ level: "C", state: "free" },
		{ level: "C", state: "free" },
		{ level: "C", state: "free" },
		{ level: "B", state: "free" },
		{ level: "B", state: "free" },
	];

	assert.deepEqual(levelExitCounts(events), [
		{ level: "C", exits: 3 },
		{ level: "B", exits: 2 },
		{ level: "A", exits: 1 },
	]);
});

test("breaks ties in exits by level ascending", () => {
	const events = [
		{ level: "L3", state: "free" },
		{ level: "L1", state: "free" },
		{ level: "L2", state: "free" },
		{ level: "L2", state: "free" },
		{ level: "L1", state: "free" },
		{ level: "L3", state: "free" },
	];

	assert.deepEqual(levelExitCounts(events), [
		{ level: "L1", exits: 2 },
		{ level: "L2", exits: 2 },
		{ level: "L3", exits: 2 },
	]);
});

test("returns empty array for non-array or empty inputs", () => {
	assert.deepEqual(levelExitCounts([]), []);
	assert.deepEqual(levelExitCounts(null), []);
	assert.deepEqual(levelExitCounts(undefined), []);
	assert.deepEqual(levelExitCounts("B1"), []);
	assert.deepEqual(levelExitCounts(42), []);
	assert.deepEqual(levelExitCounts({ level: "B1", state: "free" }), []);
});

test("does not mutate input array or event objects", () => {
	const first = Object.freeze({ level: 1, state: "free" });
	const second = Object.freeze({ level: "B2", state: "occupied" });
	const third = Object.freeze({ level: "B2", state: "free" });
	const events = Object.freeze([first, second, third]);

	const snapshot = events.map((item) => ({ ...item }));
	const result = levelExitCounts(events);

	assert.deepEqual(events, snapshot);
	assert.deepEqual(result, [
		{ level: "1", exits: 1 },
		{ level: "B2", exits: 1 },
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
		levelExitCounts([{ level: "2", state: "free" }, { level: "1", state: "free" }, { level: "3", state: "free" }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
