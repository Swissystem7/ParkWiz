const test = require("node:test");
const assert = require("node:assert/strict");
const { spotSessionCounts } = require("../src/lib/spot-session-counts");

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

test("zero‑length session is counted", () => {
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

test("non‑array input returns empty array", () => {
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
