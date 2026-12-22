'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hourlyExitCounts } = require('../src/lib/hourly-exit-counts.js');

test('counts per hour', () => {
	// 08:30 UTC, 14:15 UTC
	const t1 = Date.UTC(2026, 5, 1, 8, 30);
	const t2 = Date.UTC(2026, 5, 1, 14, 15);
	const t3 = Date.UTC(2026, 5, 1, 8, 50);

	const events = [
		{ state: 'free', at: t1 },
		{ state: 'free', at: t2 },
		{ state: 'free', at: t3 },
	];

	const res = hourlyExitCounts(events, 0);
	assert.equal(res.length, 24);
	assert.equal(res[8], 2);
	assert.equal(res[14], 1);
	assert.equal(res[0], 0);
});

test('offset shifts hours', () => {
	// 06:30 UTC with +120 minutes offset (UTC+2) -> 08:30 local
	const t = Date.UTC(2026, 5, 1, 6, 30);
	const events = [{ state: 'free', at: t }];

	const res = hourlyExitCounts(events, 120);
	assert.equal(res[8], 1);
	assert.equal(res[6], 0);
});

test('negative offset', () => {
	// 10:30 UTC with -180 minutes offset (UTC-3) -> 07:30 local
	const t = Date.UTC(2026, 5, 1, 10, 30);
	const events = [{ state: 'free', at: t }];

	const res = hourlyExitCounts(events, -180);
	assert.equal(res[7], 1);
	assert.equal(res[10], 0);
});

test('occupied events ignored', () => {
	const t = Date.UTC(2026, 5, 1, 9, 0);
	const events = [
		{ state: 'occupied', at: t },
		{ state: 'unknown', at: t },
		{ state: 'free', at: t },
	];

	const res = hourlyExitCounts(events, 0);
	assert.equal(res[9], 1);
});

test('malformed ignored', () => {
	const t = Date.UTC(2026, 5, 1, 10, 0);
	const events = [
		null,
		undefined,
		'not an object',
		{ state: 'free', at: 'not-a-number' },
		{ state: 'free', at: NaN },
		{ state: 'free', at: Infinity },
		{ state: 'free', at: -Infinity },
		{ state: 'free', at: t },
	];

	const res = hourlyExitCounts(events, 0);
	assert.equal(res[10], 1);
	const totalCounts = res.reduce((a, b) => a + b, 0);
	assert.equal(totalCounts, 1);
});

test('hour wrap across midnight', () => {
	// 23:30 UTC with +120 min offset (UTC+2) -> 01:30 next day local
	const t = Date.UTC(2026, 5, 1, 23, 30);
	const events = [{ state: 'free', at: t }];

	const res = hourlyExitCounts(events, 120);
	assert.equal(res[1], 1);
	assert.equal(res[23], 0);
});

test('non-array input', () => {
	const invalidInputs = [null, undefined, 123, 'string', {}, true];
	invalidInputs.forEach((input) => {
		const res = hourlyExitCounts(input, 0);
		assert.equal(Array.isArray(res), true);
		assert.equal(res.length, 24);
		assert.deepEqual(res, new Array(24).fill(0));
	});
});

test('inputs not mutated', () => {
	const t = Date.UTC(2026, 5, 1, 12, 0);
	const events = [
		{ state: 'free', at: t },
		{ state: 'occupied', at: t + 1000 },
	];
	const originalEvents = JSON.parse(JSON.stringify(events));

	const res = hourlyExitCounts(events, 60);
	assert.deepEqual(events, originalEvents);
	assert.equal(Array.isArray(res), true);
	assert.equal(res.length, 24);
});

test('exits outside the representable date range are skipped', () => {
	const counts = hourlyExitCounts([{ state: 'free', at: 9e15 }]);
	assert.equal(counts.reduce((s, c) => s + c, 0), 0);
});
