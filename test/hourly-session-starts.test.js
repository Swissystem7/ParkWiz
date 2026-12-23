// Tests for src/lib/hourly-session-starts.js

import test from "node:test";
import assert from "node:assert/strict";
import { hourlySessionStarts } from "../src/lib/hourly-session-starts.js";

test("basic counting per hour", () => {
	const sessions = [
		{ spotId: "A1", startHour: 9 },
		{ spotId: "B2", startHour: 9 },
		{ spotId: "C3", startHour: 10 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [
		{ hour: 9, starts: 2 },
		{ hour: 10, starts: 1 },
	]);
});

test("boundary hours 0 and 23 are counted", () => {
	const sessions = [
		{ spotId: "X", startHour: 0 },
		{ spotId: "Y", startHour: 23 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [
		{ hour: 0, starts: 1 },
		{ hour: 23, starts: 1 },
	]);
});

test("out‑of‑range hours are ignored", () => {
	const sessions = [
		{ spotId: "A", startHour: -1 },
		{ spotId: "B", startHour: 24 },
		{ spotId: "C", startHour: 12 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [{ hour: 12, starts: 1 }]);
});

test("non‑integer hours are ignored", () => {
	const sessions = [
		{ spotId: "A", startHour: 5.5 },
		{ spotId: "B", startHour: 7 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [{ hour: 7, starts: 1 }]);
});

test("missing or empty spotId is ignored", () => {
	const sessions = [
		{ spotId: "", startHour: 8 },
		{ spotId: "   ", startHour: 8 },
		{ spotId: null, startHour: 8 },
		{ spotId: "Valid", startHour: 8 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [{ hour: 8, starts: 1 }]);
});

test("result is sorted ascending by hour", () => {
	const sessions = [
		{ spotId: "A", startHour: 15 },
		{ spotId: "B", startHour: 3 },
		{ spotId: "C", startHour: 9 },
	];
	const result = hourlySessionStarts(sessions);
	assert.deepEqual(result, [
		{ hour: 3, starts: 1 },
		{ hour: 9, starts: 1 },
		{ hour: 15, starts: 1 },
	]);
});

test("empty array returns empty result", () => {
	assert.deepEqual(hourlySessionStarts([]), []);
});

test("non‑array input returns empty result", () => {
	assert.deepEqual(hourlySessionStarts(null), []);
	assert.deepEqual(hourlySessionStarts(undefined), []);
	assert.deepEqual(hourlySessionStarts({}), []);
});

test("input array is not mutated", () => {
	const sessions = [
		{ spotId: "A", startHour: 1 },
		{ spotId: "B", startHour: 2 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	hourlySessionStarts(sessions);
	assert.deepEqual(sessions, copy);
});
