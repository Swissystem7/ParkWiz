"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotOverlapConflicts } = require("../src/lib/spot-overlap-conflicts");

test("overlapping pair counted", () => {
	const result = spotOverlapConflicts([
		{ spot: "A1", startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 30, endMinute: 90 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 2, conflicts: 1 }]);
});

test("counts every overlapping pair", () => {
	const result = spotOverlapConflicts([
		{ spot: "A1", startMinute: 0, endMinute: 100 },
		{ spot: "A1", startMinute: 10, endMinute: 50 },
		{ spot: "A1", startMinute: 40, endMinute: 80 },
		{ spot: "A1", startMinute: 200, endMinute: 300 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 4, conflicts: 3 }]);
});

test("touching endpoints not counted", () => {
	const result = spotOverlapConflicts([
		{ spot: "A1", startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 60, endMinute: 120 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 2, conflicts: 0 }]);
});

test("different spots not compared", () => {
	const result = spotOverlapConflicts([
		{ spot: "B2", startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 30, endMinute: 90 },
	]);
	assert.deepEqual(result, [
		{ spot: "A1", sessions: 1, conflicts: 0 },
		{ spot: "B2", sessions: 1, conflicts: 0 },
	]);
});

test("numeric spot normalised", () => {
	const result = spotOverlapConflicts([
		{ spot: 12, startMinute: 0, endMinute: 60 },
		{ spot: " 12 ", startMinute: 30, endMinute: 90 },
		{ spot: 0, startMinute: 0, endMinute: 10 },
	]);
	assert.deepEqual(result, [
		{ spot: "12", sessions: 2, conflicts: 1 },
		{ spot: "0", sessions: 1, conflicts: 0 },
	]);
});

test("null and non-object records ignored", () => {
	const result = spotOverlapConflicts([
		null,
		undefined,
		"not-an-object",
		42,
		true,
		{ spot: "A1", startMinute: 0, endMinute: 60 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 1, conflicts: 0 }]);
});

test("spot empty after trim ignored", () => {
	const result = spotOverlapConflicts([
		{ spot: "", startMinute: 0, endMinute: 60 },
		{ spot: "   ", startMinute: 0, endMinute: 60 },
		{ spot: " A1 ", startMinute: 0, endMinute: 60 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 1, conflicts: 0 }]);
});

test("invalid spot values ignored", () => {
	const result = spotOverlapConflicts([
		{ startMinute: 0, endMinute: 60 },
		{ spot: null, startMinute: 0, endMinute: 60 },
		{ spot: true, startMinute: 0, endMinute: 60 },
		{ spot: Number.NaN, startMinute: 0, endMinute: 60 },
		{ spot: Number.POSITIVE_INFINITY, startMinute: 0, endMinute: 60 },
		{ spot: {}, startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 0, endMinute: 60 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 1, conflicts: 0 }]);
});

test("invalid interval ignored", () => {
	const result = spotOverlapConflicts([
		{ spot: "A1", startMinute: 60, endMinute: 60 },
		{ spot: "A1", startMinute: 90, endMinute: 60 },
		{ spot: "A1", startMinute: Number.NaN, endMinute: 60 },
		{ spot: "A1", startMinute: 0, endMinute: Number.POSITIVE_INFINITY },
		{ spot: "A1", startMinute: "0", endMinute: 60 },
		{ spot: "A1", startMinute: 0 },
		{ spot: "A1", startMinute: 0, endMinute: 60 },
	]);
	assert.deepEqual(result, [{ spot: "A1", sessions: 1, conflicts: 0 }]);
});

test("ordering and ties", () => {
	const result = spotOverlapConflicts([
		{ spot: "Z9", startMinute: 0, endMinute: 60 },
		{ spot: "Z9", startMinute: 30, endMinute: 90 },
		{ spot: "A1", startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 30, endMinute: 90 },
		{ spot: "M5", startMinute: 0, endMinute: 100 },
		{ spot: "M5", startMinute: 10, endMinute: 50 },
		{ spot: "M5", startMinute: 40, endMinute: 80 },
		{ spot: "B2", startMinute: 0, endMinute: 10 },
	]);
	assert.deepEqual(result, [
		{ spot: "M5", sessions: 3, conflicts: 3 },
		{ spot: "A1", sessions: 2, conflicts: 1 },
		{ spot: "Z9", sessions: 2, conflicts: 1 },
		{ spot: "B2", sessions: 1, conflicts: 0 },
	]);
});

test("empty input returns empty array", () => {
	assert.deepEqual(spotOverlapConflicts([]), []);
});

test("non-array input returns empty array", () => {
	assert.deepEqual(spotOverlapConflicts(null), []);
	assert.deepEqual(spotOverlapConflicts(undefined), []);
	assert.deepEqual(spotOverlapConflicts({}), []);
	assert.deepEqual(spotOverlapConflicts("string"), []);
	assert.deepEqual(spotOverlapConflicts(42), []);
});

test("inputs not mutated", () => {
	const sessions = [
		{ spot: "A1", startMinute: 0, endMinute: 60 },
		{ spot: "A1", startMinute: 30, endMinute: 90 },
		{ spot: "B2", startMinute: 0, endMinute: 10 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	spotOverlapConflicts(sessions);
	assert.deepEqual(sessions, clone);
});
