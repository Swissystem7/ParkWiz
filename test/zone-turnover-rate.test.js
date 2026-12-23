"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneTurnoverRate } = require("../src/lib/zone-turnover-rate");

test("calculates per-spot turnover ratio correctly", () => {
	const sessions = [
		{ zone: "A" },
		{ zone: "A" },
		{ zone: "B" },
	];
	const spotsPerZone = {
		A: 2,
		B: 4,
	};
	const result = zoneTurnoverRate(sessions, spotsPerZone);
	assert.deepStrictEqual(result, [
		{ zone: "A", sessions: 2, spots: 2, perSpot: 1.0 },
		{ zone: "B", sessions: 1, spots: 4, perSpot: 0.25 },
	]);
});

test("rounds per-spot ratio to 2 decimals", () => {
	const sessions = [
		{ zone: "A" },
		{ zone: "A" },
		{ zone: "A" },
	];
	const spotsPerZone = {
		A: 3,
		B: 3,
	};
	// 4 sessions / 3 spots = 1.333... -> 1.33
	const sessionsMore = [
		{ zone: "A" },
		{ zone: "A" },
		{ zone: "A" },
		{ zone: "A" },
		{ zone: "B" },
		{ zone: "B" },
	];
	const result = zoneTurnoverRate(sessionsMore, spotsPerZone);
	assert.equal(result[0].perSpot, 1.33);
	assert.equal(result[1].perSpot, 0.67);
});

test("handles zone with no sessions", () => {
	const sessions = [
		{ zone: "A" },
	];
	const spotsPerZone = {
		A: 2,
		B: 5,
	};
	const result = zoneTurnoverRate(sessions, spotsPerZone);
	assert.deepStrictEqual(result, [
		{ zone: "A", sessions: 1, spots: 2, perSpot: 0.5 },
		{ zone: "B", sessions: 0, spots: 5, perSpot: 0.0 },
	]);
});

test("sorts by perSpot descending then zone ascending on tie", () => {
	const sessions = [
		{ zone: "B" },
		{ zone: "A" },
		{ zone: "C" },
	];
	const spotsPerZone = {
		A: 2,
		B: 2,
		C: 2,
	};
	const result = zoneTurnoverRate(sessions, spotsPerZone);
	assert.deepStrictEqual(result.map((r) => r.zone), ["A", "B", "C"]);
});

test("omits zones with invalid spot counts (<=0, non-integer, non-positive)", () => {
	const sessions = [
		{ zone: "A" },
		{ zone: "B" },
		{ zone: "C" },
		{ zone: "D" },
	];
	const spotsPerZone = {
		A: 2,
		B: 0,
		C: -3,
		D: 2.5,
		E: "10",
	};
	const result = zoneTurnoverRate(sessions, spotsPerZone);
	assert.deepStrictEqual(result, [
		{ zone: "A", sessions: 1, spots: 2, perSpot: 0.5 },
	]);
});

test("returns empty array for invalid inputs", () => {
	assert.deepStrictEqual(zoneTurnoverRate(null, { A: 2 }), []);
	assert.deepStrictEqual(zoneTurnoverRate([], null), []);
	assert.deepStrictEqual(zoneTurnoverRate("not-array", { A: 2 }), []);
	assert.deepStrictEqual(zoneTurnoverRate([], "not-object"), []);
	assert.deepStrictEqual(zoneTurnoverRate([], {}), []);
});

test("does not mutate inputs", () => {
	const sessions = [
		{ zone: " A " },
		{ zone: "B" },
		null,
		{ zone: "" },
	];
	const spotsPerZone = {
		A: 2,
		B: 4,
	};
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));
	const spotsCopy = JSON.parse(JSON.stringify(spotsPerZone));

	zoneTurnoverRate(sessions, spotsPerZone);

	assert.deepStrictEqual(sessions, sessionsCopy);
	assert.deepStrictEqual(spotsPerZone, spotsCopy);
});

test("ignores sessions with missing or invalid zone properties", () => {
	const sessions = [
		{ zone: "A" },
		{ zone: null },
		{ zone: 123 },
		{},
		null,
		{ zone: "   " },
	];
	const spotsPerZone = {
		A: 2,
	};
	const result = zoneTurnoverRate(sessions, spotsPerZone);
	assert.deepStrictEqual(result, [
		{ zone: "A", sessions: 1, spots: 2, perSpot: 0.5 },
	]);
});
