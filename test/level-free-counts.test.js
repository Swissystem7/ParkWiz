import test from "node:test";
import assert from "node:assert/strict";
import { levelFreeCounts, mostFreeLevel } from "../src/lib/level-free-counts.js";

test("levelFreeCounts counts per level correctly", () => {
	const spots = [
		{ id: "a1", level: "L1", occupied: false },
		{ id: "a2", level: "L1", occupied: true },
		{ id: "b1", level: "L2", occupied: false },
	];
	const rows = levelFreeCounts(spots);
	assert.deepEqual(rows, [
		{ level: "L1", total: 2, free: 1 },
		{ level: "L2", total: 1, free: 1 },
	]);
});

test("numeric level is normalised to string and sorted", () => {
	const spots = [
		{ id: "1", level: 2, occupied: false },
		{ id: "2", level: 1, occupied: true },
		{ id: "3", level: 1, occupied: false },
	];
	const rows = levelFreeCounts(spots);
	assert.deepEqual(rows, [
		{ level: "1", total: 2, free: 1 },
		{ level: "2", total: 1, free: 1 },
	]);
});

test("invalid spots are ignored", () => {
	const spots = [
		{ id: "x", level: "", occupied: false },               // empty level
		{ id: "y", level: "L3", occupied: "no" },             // occupied not boolean
		{ id: "z", level: null, occupied: false },            // null level
		{ id: "w", level: "L4", occupied: false },            // valid
	];
	const rows = levelFreeCounts(spots);
	assert.deepEqual(rows, [{ level: "L4", total: 1, free: 1 }]);
});

test("mostFreeLevel selects level with most free spots", () => {
	const rows = [
		{ level: "A", total: 5, free: 2 },
		{ level: "B", total: 3, free: 3 },
		{ level: "C", total: 4, free: 1 },
	];
	assert.equal(mostFreeLevel(rows), "B");
});

test("mostFreeLevel resolves ties by ascending level", () => {
	const rows = [
		{ level: "2", total: 2, free: 1 },
		{ level: "1", total: 3, free: 1 },
	];
	assert.equal(mostFreeLevel(rows), "1");
});

test("empty and non‑array inputs return empty results", () => {
	assert.deepEqual(levelFreeCounts(null), []);
	assert.deepEqual(levelFreeCounts(undefined), []);
	assert.deepEqual(levelFreeCounts("not an array"), []);
	assert.equal(mostFreeLevel([]), null);
	assert.equal(mostFreeLevel(null), null);
});

test("input arrays are not mutated", () => {
	const original = [
		{ id: "a", level: "L1", occupied: false },
		{ id: "b", level: "L1", occupied: true },
	];
	const copy = JSON.parse(JSON.stringify(original));
	const rows = levelFreeCounts(original);
	assert.deepEqual(original, copy, "original array should stay unchanged");
	assert.deepEqual(rows, [{ level: "L1", total: 2, free: 1 }]);
});

test("mostFreeLevel ties prefer numeric levels, then the lower name", () => {
	assert.equal(
		mostFreeLevel([
			{ level: "B", total: 2, free: 1 },
			{ level: "2", total: 2, free: 1 },
		]),
		"2",
	);
	assert.equal(
		mostFreeLevel([
			{ level: "B", total: 2, free: 1 },
			{ level: "A", total: 2, free: 1 },
			{ level: "C", total: 2, free: 1 },
		]),
		"A",
	);
});
