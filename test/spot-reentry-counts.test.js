"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotReentryCounts } = require("../src/lib/spot-reentry-counts");

test("derives reentries from entries per spot", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: "A1", type: "entry" },
			{ spot: "A1", type: "entry" },
			{ spot: "A1", type: "entry" },
			{ spot: "B2", type: "entry" },
			{ spot: "B2", type: "entry" },
		]),
		[
			{ spot: "A1", entries: 3, reentries: 2 },
			{ spot: "B2", entries: 2, reentries: 1 },
		],
	);
});

test("gives reentries 0 for a single entry", () => {
	assert.deepStrictEqual(
		spotReentryCounts([{ spot: "A1", type: "entry" }]),
		[{ spot: "A1", entries: 1, reentries: 0 }],
	);
});

test("ignores non-entry types", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: "A1", type: "entry" },
			{ spot: "A1", type: "exit" },
			{ spot: "A1", type: "entry" },
			{ spot: "B2", type: "exit" },
			{ spot: "B2" },
			{ spot: "B2", type: 42 },
		]),
		[{ spot: "A1", entries: 2, reentries: 1 }],
	);
});

test("matches entry type case-insensitively", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: "A1", type: "ENTRY" },
			{ spot: "A1", type: "Entry" },
			{ spot: "A1", type: " entry " },
		]),
		[{ spot: "A1", entries: 3, reentries: 2 }],
	);
});

test("normalises numeric spots to strings", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: 7, type: "entry" },
			{ spot: "7", type: "entry" },
			{ spot: 12, type: "entry" },
		]),
		[
			{ spot: "7", entries: 2, reentries: 1 },
			{ spot: "12", entries: 1, reentries: 0 },
		],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			null,
			undefined,
			42,
			"entry",
			true,
			{ spot: "A1", type: "entry" },
			{ spot: "A1", type: "entry" },
		]),
		[{ spot: "A1", entries: 2, reentries: 1 }],
	);
});

test("ignores spots that are empty after trim and invalid spot values", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: "", type: "entry" },
			{ spot: "   ", type: "entry" },
			{ type: "entry" },
			{ spot: null, type: "entry" },
			{ spot: Number.NaN, type: "entry" },
			{ spot: Number.POSITIVE_INFINITY, type: "entry" },
			{ spot: true, type: "entry" },
			{ spot: " A1 ", type: "entry" },
			{ spot: "A1", type: "entry" },
		]),
		[{ spot: "A1", entries: 2, reentries: 1 }],
	);
});

test("sorts by reentries descending then spot ascending on ties", () => {
	assert.deepStrictEqual(
		spotReentryCounts([
			{ spot: "C3", type: "entry" },
			{ spot: "B2", type: "entry" },
			{ spot: "B2", type: "entry" },
			{ spot: "A1", type: "entry" },
			{ spot: "A1", type: "entry" },
			{ spot: "D4", type: "entry" },
			{ spot: "D4", type: "entry" },
			{ spot: "D4", type: "entry" },
		]),
		[
			{ spot: "D4", entries: 3, reentries: 2 },
			{ spot: "A1", entries: 2, reentries: 1 },
			{ spot: "B2", entries: 2, reentries: 1 },
			{ spot: "C3", entries: 1, reentries: 0 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotReentryCounts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotReentryCounts(null), []);
	assert.deepStrictEqual(spotReentryCounts(undefined), []);
	assert.deepStrictEqual(spotReentryCounts("events"), []);
	assert.deepStrictEqual(spotReentryCounts({}), []);
	assert.deepStrictEqual(spotReentryCounts(42), []);
});

test("does not mutate the input", () => {
	const events = [
		{ spot: " A1 ", type: "ENTRY" },
		{ spot: 7, type: "exit" },
		null,
		{ spot: "A1", type: "entry" },
	];
	const original = JSON.parse(JSON.stringify(events));

	spotReentryCounts(events);

	assert.deepStrictEqual(events, original);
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
		spotReentryCounts([{ spot: "B", type: "entry" }, { spot: "A", type: "entry" }, { spot: "C", type: "entry" }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
