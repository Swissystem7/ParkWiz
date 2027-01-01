import test from "node:test";
import assert from "node:assert/strict";
import { levelTotalDwell } from "../src/lib/level-total-dwell.js";

test("basic summation per level", () => {
	const sessions = [
		{ level: "A", startMs: 0, endMs: 10 },
		{ level: "A", startMs: 20, endMs: 30 },
		{ level: "B", startMs: 5, endMs: 15 },
	];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [
		{ level: "A", totalMs: 20 },
		{ level: "B", totalMs: 10 },
	]);
});

test("numeric level is normalised to string", () => {
	const sessions = [{ level: 2, startMs: 0, endMs: 5 }];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [{ level: "2", totalMs: 5 }]);
});

test("zero‑length session adds zero but does not affect ordering", () => {
	const sessions = [
		{ level: "A", startMs: 0, endMs: 0 },
		{ level: "B", startMs: 0, endMs: 10 },
	];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [
		{ level: "B", totalMs: 10 },
		{ level: "A", totalMs: 0 },
	]);
});

test("session with end before start is ignored", () => {
	const sessions = [
		{ level: "A", startMs: 10, endMs: 5 }, // invalid
		{ level: "A", startMs: 0, endMs: 5 },
	];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [{ level: "A", totalMs: 5 }]);
});

test("session missing level is ignored", () => {
	const sessions = [
		{ startMs: 0, endMs: 5 }, // no level
		{ level: "", startMs: 0, endMs: 5 }, // empty string
		{ level: "A", startMs: 0, endMs: 5 },
	];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [{ level: "A", totalMs: 5 }]);
});

test("ordering: descending totalMs then ascending level", () => {
	const sessions = [
		{ level: "B", startMs: 0, endMs: 10 }, // total 10
		{ level: "A", startMs: 0, endMs: 10 }, // total 10 (tie)
		{ level: "C", startMs: 0, endMs: 5 },  // total 5
	];
	const out = levelTotalDwell(sessions);
	assert.deepEqual(out, [
		{ level: "A", totalMs: 10 },
		{ level: "B", totalMs: 10 },
		{ level: "C", totalMs: 5 },
	]);
});

test("non‑array input returns empty array", () => {
	assert.deepEqual(levelTotalDwell(null), []);
	assert.deepEqual(levelTotalDwell(undefined), []);
	assert.deepEqual(levelTotalDwell({}), []);
});

test("input array is not mutated", () => {
	const original = [
		{ level: "A", startMs: 0, endMs: 5 },
		{ level: "B", startMs: 5, endMs: 10 },
	];
	const copy = JSON.parse(JSON.stringify(original));
	levelTotalDwell(original);
	assert.deepEqual(original, copy);
});

test("sessions without finite times are ignored", () => {
	assert.deepEqual(
		levelTotalDwell([
			{ level: "A", startMs: "0", endMs: 10 },
			{ level: "A", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		]),
		[],
	);
});
