"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotSessionCounts } = require("../src/lib/spot-session-counts.js");

test("counts sessions per spot correctly", () => {
	const input = [
		{ spotId: "A1", startMs: 1000, endMs: 2000 },
		{ spotId: "A1", startMs: 3000, endMs: 4000 },
		{ spotId: "B2", startMs: 1500, endMs: 2500 },
	];
	const out = spotSessionCounts(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A1", sessions: 2 },
		{ spotId: "B2", sessions: 1 },
	]);
});

test("single valid session", () => {
	const out = spotSessionCounts([{ spotId: "X9", startMs: 0, endMs: 0 }]);
	assert.deepStrictEqual(out, [{ spotId: "X9", sessions: 1 }]);
});

test("zero-length session is counted", () => {
	const out = spotSessionCounts([{ spotId: "Z0", startMs: 123, endMs: 123 }]);
	assert.deepStrictEqual(out, [{ spotId: "Z0", sessions: 1 }]);
});

test("session with end before start is ignored", () => {
	const out = spotSessionCounts([{ spotId: "Y1", startMs: 200, endMs: 100 }]);
	assert.deepStrictEqual(out, []);
});

test("missing or empty spotId is ignored", () => {
	const out = spotSessionCounts([
		{ spotId: "", startMs: 0, endMs: 10 },
		{ startMs: 0, endMs: 10 },
		{ spotId: "   ", startMs: 0, endMs: 10 },
	]);
	assert.deepStrictEqual(out, []);
});

test("ordering: descending count then ascending spotId", () => {
	const input = [
		{ spotId: "B", startMs: 0, endMs: 1 },
		{ spotId: "A", startMs: 0, endMs: 1 },
		{ spotId: "A", startMs: 2, endMs: 3 },
		{ spotId: "C", startMs: 0, endMs: 1 },
		{ spotId: "C", startMs: 2, endMs: 3 },
	];
	const out = spotSessionCounts(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", sessions: 2 },
		{ spotId: "C", sessions: 2 },
		{ spotId: "B", sessions: 1 },
	]);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotSessionCounts(null), []);
	assert.deepStrictEqual(spotSessionCounts(undefined), []);
	assert.deepStrictEqual(spotSessionCounts({}), []);
});

test("input array is not mutated", () => {
	const input = [
		{ spotId: "M1", startMs: 0, endMs: 5 },
		{ spotId: "M1", startMs: 10, endMs: 15 },
	];
	const copy = JSON.parse(JSON.stringify(input));
	spotSessionCounts(input);
	assert.deepStrictEqual(input, copy);
});

test("non-object sessions are skipped", () => {
	assert.deepEqual(spotSessionCounts([null, 0, "A"]), []);
});

test("counts one completed session when a spot goes from occupied to free", () => {
	const events = [
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: "free" },
	];

	assert.deepEqual(spotSessionCounts(events), [{ spotId: "A1", sessions: 1 }]);
});

test("counts several completed sessions across multiple spots", () => {
	const events = [
		{ spotId: "A1", state: "occupied" },
		{ spotId: "B1", state: "occupied" },
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "occupied" },
		{ spotId: "B1", state: "free" },
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: "free" },
	];

	assert.deepEqual(spotSessionCounts(events), [
		{ spotId: "A1", sessions: 3 },
		{ spotId: "B1", sessions: 1 },
	]);
});

test("ignores repeated states for the same spot", () => {
	const events = [
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: "free" },
		{ spotId: "A1", state: "free" },
	];

	assert.deepEqual(spotSessionCounts(events), [{ spotId: "A1", sessions: 1 }]);
});

test("does not count a spot that is still occupied or only seen free", () => {
	const events = [
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A2", state: "free" },
		{ spotId: "A3", state: "occupied" },
		{ spotId: "A3", state: "free" },
		{ spotId: "A3", state: "occupied" },
	];

	assert.deepEqual(spotSessionCounts(events), [
		{ spotId: "A3", sessions: 1 },
		{ spotId: "A1", sessions: 0 },
		{ spotId: "A2", sessions: 0 },
	]);
});

test("ignores malformed events without disrupting valid transitions", () => {
	const events = [
		null,
		undefined,
		"A1",
		42,
		{},
		{ spotId: "", state: "occupied" },
		{ spotId: "   ", state: "free" },
		{ spotId: 123, state: "occupied" },
		{ spotId: "A1", state: "unknown" },
		{ spotId: "A1", state: "OCCUPIED" },
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: null },
		{ spotId: "A1", state: "free" },
	];

	assert.deepEqual(spotSessionCounts(events), [{ spotId: "A1", sessions: 1 }]);
});

test("sorts by sessions descending and breaks ties by spotId ascending", () => {
	const events = [
		{ spotId: "C2", state: "occupied" },
		{ spotId: "C2", state: "free" },
		{ spotId: "A9", state: "occupied" },
		{ spotId: "A9", state: "free" },
		{ spotId: "B1", state: "occupied" },
		{ spotId: "B1", state: "free" },
		{ spotId: "B1", state: "occupied" },
		{ spotId: "B1", state: "free" },
		{ spotId: "D4", state: "occupied" },
		{ spotId: "A1", state: "free" },
	];

	assert.deepEqual(spotSessionCounts(events), [
		{ spotId: "B1", sessions: 2 },
		{ spotId: "A9", sessions: 1 },
		{ spotId: "C2", sessions: 1 },
		{ spotId: "A1", sessions: 0 },
		{ spotId: "D4", sessions: 0 },
	]);
});

test("returns an empty array for non-array and empty inputs", () => {
	assert.deepEqual(spotSessionCounts(null), []);
	assert.deepEqual(spotSessionCounts(undefined), []);
	assert.deepEqual(spotSessionCounts({}), []);
	assert.deepEqual(spotSessionCounts("occupied"), []);
	assert.deepEqual(spotSessionCounts(123), []);
	assert.deepEqual(spotSessionCounts([]), []);
});

test("does not mutate the input array or event objects", () => {
	const e1 = Object.freeze({ spotId: "A1", state: "occupied" });
	const e2 = Object.freeze({ spotId: "A1", state: "free" });
	const events = Object.freeze([e1, e2]);

	const result = spotSessionCounts(events);

	assert.deepEqual(result, [{ spotId: "A1", sessions: 1 }]);
	assert.deepEqual(events, [
		{ spotId: "A1", state: "occupied" },
		{ spotId: "A1", state: "free" },
	]);
});

test("handles prototype property names as spotId safely", () => {
	const events = [
		{ spotId: "constructor", state: "occupied" },
		{ spotId: "constructor", state: "free" },
		{ spotId: "toString", state: "occupied" },
	];

	assert.deepEqual(spotSessionCounts(events), [
		{ spotId: "constructor", sessions: 1 },
		{ spotId: "toString", sessions: 0 },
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
		spotSessionCounts([{ spotId: "A", state: "occupied" }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(selfCompare.length > 0);
	assert.ok(selfCompare.every((v) => v === 0));
});
