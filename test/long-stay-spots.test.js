'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { longStaySpots } = require('../src/lib/long-stay-spots.js');

test('over limit: spots exceeding limit are listed with parkedMs', () => {
	const spots = [
		{ id: 'A-1', occupied: true, sinceMs: 1000 },
	];
	const nowMs = 5000;
	const limitMs = 2000; // parkedMs = 4000 > 2000
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, [
		{ id: 'A-1', parkedMs: 4000 },
	]);
});

test('exactly at limit excluded: parkedMs === limitMs is not over limit', () => {
	const spots = [
		{ id: 'A-1', occupied: true, sinceMs: 1000 },
	];
	const nowMs = 3000;
	const limitMs = 2000; // parkedMs = 2000, not > 2000
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, []);
});

test('free spots ignored: occupied is false or missing is excluded', () => {
	const spots = [
		{ id: 'A-1', occupied: false, sinceMs: 1000 },
		{ id: 'A-2', occupied: null, sinceMs: 1000 },
		{ id: 'A-3', sinceMs: 1000 },
	];
	const nowMs = 10000;
	const limitMs = 2000;
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, []);
});

test('future sinceMs ignored: sinceMs > nowMs is ignored', () => {
	const spots = [
		{ id: 'A-1', occupied: true, sinceMs: 6000 },
	];
	const nowMs = 5000;
	const limitMs = 1000;
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, []);
});

test('ordering: sorted by parkedMs descending', () => {
	const spots = [
		{ id: 'A-1', occupied: true, sinceMs: 1000 }, // parkedMs = 4000
		{ id: 'A-2', occupied: true, sinceMs: 500 },  // parkedMs = 4500
	];
	const nowMs = 5000;
	const limitMs = 2000;
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, [
		{ id: 'A-2', parkedMs: 4500 },
		{ id: 'A-1', parkedMs: 4000 },
	]);
});

test('tie by id: same parkedMs sorted by id ascending lexicographically', () => {
	const spots = [
		{ id: 'B-1', occupied: true, sinceMs: 1000 },
		{ id: 'A-1', occupied: true, sinceMs: 1000 },
	];
	const nowMs = 5000;
	const limitMs = 2000;
	const res = longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(res, [
		{ id: 'A-1', parkedMs: 4000 },
		{ id: 'B-1', parkedMs: 4000 },
	]);
});

test('invalid inputs: non-array spots, non-finite nowMs or limitMs returns []', () => {
	const spots = [{ id: 'A-1', occupied: true, sinceMs: 1000 }];
	assert.deepEqual(longStaySpots(null, 5000, 2000), []);
	assert.deepEqual(longStaySpots('not-an-array', 5000, 2000), []);
	assert.deepEqual(longStaySpots(spots, NaN, 2000), []);
	assert.deepEqual(longStaySpots(spots, Infinity, 2000), []);
	assert.deepEqual(longStaySpots(spots, 5000, null), []);
	assert.deepEqual(longStaySpots(spots, 5000, NaN), []);
});

test('inputs not mutated: spots array and spot objects remain unmodified', () => {
	const spots = [
		{ id: 'A-1', occupied: true, sinceMs: 1000 },
	];
	const spotsCopy = JSON.parse(JSON.stringify(spots));
	const nowMs = 5000;
	const limitMs = 2000;
	longStaySpots(spots, nowMs, limitMs);
	assert.deepEqual(spots, spotsCopy);
});

test('malformed spots and missing sinceMs are skipped', () => {
	const now = 10 * 60 * 60 * 1000;
	const result = longStaySpots(
		[null, 'A', { id: 'B', occupied: true }, { id: 'C', occupied: true, sinceMs: Number.NaN }],
		now,
		60 * 1000,
	);
	assert.deepEqual(result, []);
});
