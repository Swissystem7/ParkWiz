// Tests for src/lib/hourly-session-duration.js
// Run with: node --test test/hourly-session-duration.test.js

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hourlySessionDuration } = require('../src/lib/hourly-session-duration');

test('returns empty array for non‑array input', () => {
	assert.deepStrictEqual(hourlySessionDuration(null), []);
	assert.deepStrictEqual(hourlySessionDuration(undefined), []);
	assert.deepStrictEqual(hourlySessionDuration({}), []);
});

test('returns empty array for empty input array', () => {
	assert.deepStrictEqual(hourlySessionDuration([]), []);
});

test('sums totalMs per hour correctly', () => {
	const sessions = [
		{ startHour: 9, startMs: 0, endMs: 1000 },
		{ startHour: 9, startMs: 2000, endMs: 5000 },
		{ startHour: 10, startMs: 0, endMs: 3000 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result, [
		{ hour: 9, sessions: 2, totalMs: 4000 },
		{ hour: 10, sessions: 1, totalMs: 3000 },
	]);
});

test('handles boundary hours 0 and 23', () => {
	const sessions = [
		{ startHour: 0, startMs: 0, endMs: 500 },
		{ startHour: 23, startMs: 100, endMs: 600 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result, [
		{ hour: 0, sessions: 1, totalMs: 500 },
		{ hour: 23, sessions: 1, totalMs: 500 },
	]);
});

test('ignores sessions with out‑of‑range startHour', () => {
	const sessions = [
		{ startHour: -1, startMs: 0, endMs: 100 },
		{ startHour: 24, startMs: 0, endMs: 100 },
		{ startHour: 5, startMs: 0, endMs: 100 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result, [
		{ hour: 5, sessions: 1, totalMs: 100 },
	]);
});

test('ignores sessions with non‑integer startHour', () => {
	const sessions = [
		{ startHour: 3.5, startMs: 0, endMs: 100 },
		{ startHour: 4, startMs: 0, endMs: 200 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result, [
		{ hour: 4, sessions: 1, totalMs: 200 },
	]);
});

test('ignores sessions where endMs < startMs', () => {
	const sessions = [
		{ startHour: 8, startMs: 500, endMs: 400 },
		{ startHour: 8, startMs: 0, endMs: 300 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result, [
		{ hour: 8, sessions: 1, totalMs: 300 },
	]);
});

test('output is sorted by hour ascending', () => {
	const sessions = [
		{ startHour: 15, startMs: 0, endMs: 100 },
		{ startHour: 2, startMs: 0, endMs: 200 },
		{ startHour: 7, startMs: 0, endMs: 300 },
	];
	const result = hourlySessionDuration(sessions);
	assert.deepStrictEqual(result.map(r => r.hour), [2, 7, 15]);
});

test('does not mutate the input array', () => {
	const sessions = [
		{ startHour: 1, startMs: 0, endMs: 100 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	hourlySessionDuration(sessions);
	assert.deepStrictEqual(sessions, copy);
});
