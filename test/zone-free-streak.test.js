"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneFreeStreak } = require("../src/lib/zone-free-streak");

test("counts the longest free run for each zone", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 0, state: "free" },
			{ zone: "A", minute: 10, state: "free" },
			{ zone: "A", minute: 20, state: "free" },
			{ zone: "B", minute: 0, state: "free" },
		]),
		[
			{ zone: "A", longestFreeStreak: 3 },
			{ zone: "B", longestFreeStreak: 1 },
		],
	);
});

test("a non-free event breaks a run", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 0, state: "free" },
			{ zone: "A", minute: 10, state: "free" },
			{ zone: "A", minute: 20, state: "occupied" },
			{ zone: "A", minute: 30, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 2 }],
	);
});

test("orders events by minute before counting", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 20, state: "free" },
			{ zone: "A", minute: 0, state: "free" },
			{ zone: "A", minute: 10, state: "occupied" },
		]),
		[{ zone: "A", longestFreeStreak: 1 }],
	);
});

test("keeps input order for equal minutes", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 10, state: "free" },
			{ zone: "A", minute: 10, state: "occupied" },
			{ zone: "A", minute: 10, state: "free" },
			{ zone: "A", minute: 10, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 2 }],
	);
});

test("matches free case-insensitively", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 0, state: "FREE" },
			{ zone: "A", minute: 10, state: "Free" },
			{ zone: "A", minute: 20, state: " free " },
		]),
		[{ zone: "A", longestFreeStreak: 3 }],
	);
});

test("ignores events with an invalid minute", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 0, state: "free" },
			{ zone: "A", minute: "10", state: "free" },
			{ zone: "A", minute: Number.NaN, state: "free" },
			{ zone: "A", minute: Number.POSITIVE_INFINITY, state: "free" },
			{ zone: "A", state: "free" },
			{ zone: "A", minute: 10, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 2 }],
	);
});

test("ignores null and non-object records", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			null,
			undefined,
			42,
			"event",
			{ zone: "A", minute: 0, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 1 }],
	);
});

test("ignores zones that are empty after trim", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "", minute: 0, state: "free" },
			{ zone: "   ", minute: 0, state: "free" },
			{ zone: " A ", minute: 0, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 1 }],
	);
});

test("ignores zones that are not a string or finite number", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: Number.NaN, minute: 0, state: "free" },
			{ zone: Number.POSITIVE_INFINITY, minute: 0, state: "free" },
			{ zone: true, minute: 0, state: "free" },
			{ zone: null, minute: 0, state: "free" },
			{ minute: 0, state: "free" },
			{ zone: "A", minute: 0, state: "free" },
		]),
		[{ zone: "A", longestFreeStreak: 1 }],
	);
});

test("normalises numeric zones to strings", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: 7, minute: 0, state: "free" },
			{ zone: " 7 ", minute: 10, state: "free" },
			{ zone: 0, minute: 0, state: "occupied" },
		]),
		[
			{ zone: "0", longestFreeStreak: 0 },
			{ zone: "7", longestFreeStreak: 2 },
		],
	);
});

test("returns 0 for a zone with no free event", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "A", minute: 0, state: "occupied" },
			{ zone: "A", minute: 10, state: "unknown" },
			{ zone: "A", minute: 20 },
			{ zone: "A", minute: 30, state: 1 },
		]),
		[{ zone: "A", longestFreeStreak: 0 }],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneFreeStreak([
			{ zone: "C", minute: 0, state: "free" },
			{ zone: "A", minute: 0, state: "free" },
			{ zone: "B", minute: 0, state: "free" },
		]),
		[
			{ zone: "A", longestFreeStreak: 1 },
			{ zone: "B", longestFreeStreak: 1 },
			{ zone: "C", longestFreeStreak: 1 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(zoneFreeStreak([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(zoneFreeStreak(null), []);
	assert.deepStrictEqual(zoneFreeStreak(undefined), []);
	assert.deepStrictEqual(zoneFreeStreak("events"), []);
	assert.deepStrictEqual(zoneFreeStreak({}), []);
	assert.deepStrictEqual(zoneFreeStreak(42), []);
});

test("does not mutate the input", () => {
	const events = [
		{ zone: "B", minute: 20, state: "free" },
		{ zone: "A", minute: 10, state: "occupied" },
		{ zone: "B", minute: 0, state: "free" },
	];
	const original = JSON.parse(JSON.stringify(events));

	zoneFreeStreak(events);

	assert.deepStrictEqual(events, original);
});
