"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spotHandoverGap } = require("../src/lib/spot-handover-gap");

test("gaps computed per spot", () => {
	const sessions = [
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 20, endMinute: 30 },
		{ spot: "B", startMinute: 0, endMinute: 5 },
		{ spot: "B", startMinute: 7, endMinute: 9 },
		{ spot: "B", startMinute: 20, endMinute: 22 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 1, averageGapMinutes: 10, maxGapMinutes: 10 },
		{ spot: "B", handovers: 2, averageGapMinutes: 6.5, maxGapMinutes: 11 },
	]);
});

test("unsorted input handled", () => {
	const sessions = [
		{ spot: "A", startMinute: 50, endMinute: 60 },
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 20, endMinute: 30 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 2, averageGapMinutes: 15, maxGapMinutes: 20 },
	]);
});

test("average rounded to 2 decimals", () => {
	const sessions = [
		{ spot: "A", startMinute: 0, endMinute: 0 },
		{ spot: "A", startMinute: 1, endMinute: 1 },
		{ spot: "A", startMinute: 3, endMinute: 3 },
		{ spot: "A", startMinute: 5, endMinute: 5 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 3, averageGapMinutes: 1.67, maxGapMinutes: 2 },
	]);
});

test("max gap", () => {
	const sessions = [
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 15, endMinute: 20 },
		{ spot: "A", startMinute: 40, endMinute: 50 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 2, averageGapMinutes: 12.5, maxGapMinutes: 20 },
	]);
});

test("overlapping sessions give gap 0", () => {
	const sessions = [
		{ spot: "A", startMinute: 0, endMinute: 30 },
		{ spot: "A", startMinute: 10, endMinute: 40 },
		{ spot: "A", startMinute: 50, endMinute: 60 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 2, averageGapMinutes: 5, maxGapMinutes: 10 },
	]);
});

test("spot with a single session excluded", () => {
	const sessions = [
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "B", startMinute: 0, endMinute: 10 },
		{ spot: "B", startMinute: 25, endMinute: 30 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "B", handovers: 1, averageGapMinutes: 15, maxGapMinutes: 15 },
	]);
});

test("end before start ignored", () => {
	const sessions = [
		{ spot: "A", startMinute: 100, endMinute: 50 },
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 20, endMinute: 30 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 1, averageGapMinutes: 10, maxGapMinutes: 10 },
	]);
});

test("missing spot ignored", () => {
	const sessions = [
		{ startMinute: 0, endMinute: 10 },
		{ spot: "", startMinute: 0, endMinute: 10 },
		{ spot: "   ", startMinute: 0, endMinute: 10 },
		{ spot: 123, startMinute: 0, endMinute: 10 },
		null,
		"bad",
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 20, endMinute: 30 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 1, averageGapMinutes: 10, maxGapMinutes: 10 },
	]);
});

test("sorted by spot", () => {
	const sessions = [
		{ spot: "Z", startMinute: 0, endMinute: 10 },
		{ spot: "Z", startMinute: 20, endMinute: 30 },
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 30, endMinute: 40 },
		{ spot: "M", startMinute: 0, endMinute: 5 },
		{ spot: "M", startMinute: 10, endMinute: 15 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 1, averageGapMinutes: 20, maxGapMinutes: 20 },
		{ spot: "M", handovers: 1, averageGapMinutes: 5, maxGapMinutes: 5 },
		{ spot: "Z", handovers: 1, averageGapMinutes: 10, maxGapMinutes: 10 },
	]);
});

test("empty input", () => {
	assert.deepStrictEqual(spotHandoverGap([]), []);
});

test("non-array input", () => {
	assert.deepStrictEqual(spotHandoverGap(null), []);
	assert.deepStrictEqual(spotHandoverGap(undefined), []);
	assert.deepStrictEqual(spotHandoverGap({}), []);
	assert.deepStrictEqual(spotHandoverGap("A"), []);
	assert.deepStrictEqual(spotHandoverGap(42), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ spot: "A", startMinute: 50, endMinute: 60 },
		{ spot: "A", startMinute: 0, endMinute: 10 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	spotHandoverGap(sessions);
	assert.deepStrictEqual(sessions, copy);
});


test("non-numeric or non-finite minutes ignored", () => {
	const sessions = [
		{ spot: "A", startMinute: "0", endMinute: 10 },
		{ spot: "A", startMinute: 0, endMinute: null },
		{ spot: "A", startMinute: Number.NaN, endMinute: 10 },
		{ spot: "A", startMinute: 0, endMinute: Number.POSITIVE_INFINITY },
		{ spot: "A", startMinute: 0, endMinute: 10 },
		{ spot: "A", startMinute: 20, endMinute: 30 },
	];
	assert.deepStrictEqual(spotHandoverGap(sessions), [
		{ spot: "A", handovers: 1, averageGapMinutes: 10, maxGapMinutes: 10 },
	]);
});
