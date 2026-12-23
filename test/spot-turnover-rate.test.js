"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spotTurnoverRate } = require("../src/lib/spot-turnover-rate");

test("calculates sessions counted per spot and perHour rounded to 2 decimals", () => {
	const sessions = [
		{ spot: "A1" },
		{ spot: "A1" },
		{ spot: "A2" },
	];
	const result = spotTurnoverRate(sessions, 3);
	// A1: 2 sessions / 3 hours = 0.666... -> 0.67
	// A2: 1 session / 3 hours = 0.333... -> 0.33
	assert.deepStrictEqual(result, [
		{ spot: "A1", sessions: 2, perHour: 0.67 },
		{ spot: "A2", sessions: 1, perHour: 0.33 },
	]);
});

test("sorts by perHour descending, then spot ascending on tie", () => {
	const sessions = [
		{ spot: "B1" },
		{ spot: "A1" },
		{ spot: "A2" },
	];
	const result = spotTurnoverRate(sessions, 2);
	// A1, A2, B1 all have 1 session / 2 hours = 0.5 perHour. Sorted alphabetically by spot: A1, A2, B1
	assert.deepStrictEqual(result.map((r) => r.spot), ["A1", "A2", "B1"]);
});

test("ignores invalid spots (missing, non-string, empty, whitespace)", () => {
	const sessions = [
		{ spot: "A1" },
		{ spot: null },
		{ spot: 123 },
		{},
		null,
		{ spot: "   " },
		{ spot: "" },
	];
	const result = spotTurnoverRate(sessions, 2);
	assert.deepStrictEqual(result, [
		{ spot: "A1", sessions: 1, perHour: 0.5 },
	]);
});

test("zero hours returns empty array", () => {
	const sessions = [{ spot: "A1" }];
	assert.deepStrictEqual(spotTurnoverRate(sessions, 0), []);
});

test("negative hours returns empty array", () => {
	const sessions = [{ spot: "A1" }];
	assert.deepStrictEqual(spotTurnoverRate(sessions, -5), []);
});

test("non-number hours returns empty array", () => {
	const sessions = [{ spot: "A1" }];
	assert.deepStrictEqual(spotTurnoverRate(sessions, "2"), []);
	assert.deepStrictEqual(spotTurnoverRate(sessions, NaN), []);
	assert.deepStrictEqual(spotTurnoverRate(sessions, Infinity), []);
	assert.deepStrictEqual(spotTurnoverRate(sessions, null), []);
});

test("empty input returns empty array", () => {
	assert.deepStrictEqual(spotTurnoverRate([], 2), []);
});

test("non-array input returns empty array", () => {
	assert.deepStrictEqual(spotTurnoverRate(null, 2), []);
	assert.deepStrictEqual(spotTurnoverRate({ spot: "A1" }, 2), []);
	assert.deepStrictEqual(spotTurnoverRate("not-array", 2), []);
});

test("inputs are not mutated", () => {
	const sessions = [
		{ spot: " A1 " },
		{ spot: "A2" },
		null,
		{ spot: "" },
	];
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));
	const hours = 2;

	spotTurnoverRate(sessions, hours);

	assert.deepStrictEqual(sessions, sessionsCopy);
});
