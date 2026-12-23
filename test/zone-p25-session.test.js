"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneP25Session } = require("../src/lib/zone-p25-session");

test("p25 per zone", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "A", startMs: 0, endMs: 200 },
		{ zone: "A", startMs: 0, endMs: 300 },
		{ zone: "A", startMs: 0, endMs: 400 },
	];
	const res = zoneP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].zone, "A");
	assert.equal(res[0].sessions, 4);
	// n = 4, ceil(0.25 * 4) - 1 = index 0 -> 100
	assert.equal(res[0].p25Ms, 100);
});

test("single session", () => {
	const sessions = [{ zone: "B", startMs: 1000, endMs: 5000 }];
	const res = zoneP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].zone, "B");
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 4000);
});

test("zero length session", () => {
	const sessions = [{ zone: "C", startMs: 500, endMs: 500 }];
	const res = zoneP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 0);
});

test("end before start ignored", () => {
	const sessions = [
		{ zone: "D", startMs: 500, endMs: 400 },
		{ zone: "D", startMs: 100, endMs: 300 },
	];
	const res = zoneP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p25Ms, 200);
});

test("missing zone ignored", () => {
	const sessions = [
		{ zone: "", startMs: 0, endMs: 100 },
		{ startMs: 0, endMs: 100 },
		{ zone: "E", startMs: 0, endMs: 100 },
	];
	const res = zoneP25Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].zone, "E");
});

test("nearest-rank index for small counts", () => {
	// n=3: ceil(0.25 * 3) - 1 = ceil(0.75) - 1 = 1 - 1 = 0
	// sorted durations: [10, 20, 30] -> index 0 is 10
	const sessions = [
		{ zone: "F", startMs: 0, endMs: 20 },
		{ zone: "F", startMs: 0, endMs: 30 },
		{ zone: "F", startMs: 0, endMs: 10 },
	];
	const res = zoneP25Session(sessions);
	assert.equal(res[0].p25Ms, 10);
});

test("ordering and ties", () => {
	const sessions = [
		{ zone: "Z", startMs: 0, endMs: 100 },
		{ zone: "Y", startMs: 0, endMs: 200 },
		{ zone: "X", startMs: 0, endMs: 200 },
	];
	const res = zoneP25Session(sessions);
	// p25Ms descending, then zone ascending
	// Zones Y and X both have p25Ms = 200. Zone Z has p25Ms = 100.
	// Sorted by p25Ms desc: Y/X first, then Z.
	// Among Y and X (same p25Ms=200), zone ascending -> "X", then "Y".
	assert.equal(res.length, 3);
	assert.equal(res[0].p25Ms, 200);
	assert.equal(res[0].zone, "X");
	assert.equal(res[1].p25Ms, 200);
	assert.equal(res[1].zone, "Y");
	assert.equal(res[2].p25Ms, 100);
	assert.equal(res[2].zone, "Z");
});

test("non-array input", () => {
	assert.deepEqual(zoneP25Session(null), []);
	assert.deepEqual(zoneP25Session(undefined), []);
	assert.deepEqual(zoneP25Session({}), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ zone: "A", startMs: 0, endMs: 300 },
		{ zone: "A", startMs: 0, endMs: 100 },
		{ zone: "B", startMs: 0, endMs: 200 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	zoneP25Session(sessions);
	assert.deepEqual(sessions, clone);
});

test("null and non-object sessions ignored", () => {
	const sessions = [
		null,
		7,
		"Z1",
		{ zone: "Z1", startMs: 0, endMs: 600 },
	];

	assert.deepStrictEqual(zoneP25Session(sessions), [
		{ zone: "Z1", sessions: 1, p25Ms: 600 },
	]);
});

test("non-finite start or end ignored", () => {
	const sessions = [
		{ zone: "Z1", startMs: Number.NaN, endMs: 1000 },
		{ zone: "Z1", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ zone: "Z1", startMs: "abc", endMs: 500 },
		{ zone: "Z1", endMs: 500 },
		{ zone: "Z1", startMs: 100, endMs: 400 },
	];

	assert.deepStrictEqual(zoneP25Session(sessions), [
		{ zone: "Z1", sessions: 1, p25Ms: 300 },
	]);
});
