'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hourlyEntryCounts, busiestHour } = require('../src/lib/hourly-entry-counts');

test('counts per hour', () => {
	// 2026-06-01T08:30:00Z -> hour 8 UTC
	// 2026-06-01T08:45:00Z -> hour 8 UTC
	// 2026-06-01T14:10:00Z -> hour 14 UTC
	const events = [
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 8, 30, 0) },
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 8, 45, 0) },
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 14, 10, 0) },
	];
	const counts = hourlyEntryCounts(events, 0);
	assert.equal(Array.isArray(counts), true);
	assert.equal(counts.length, 24);
	assert.equal(counts[8], 2);
	assert.equal(counts[14], 1);
	assert.equal(counts[0], 0);

	const busiest = busiestHour(counts);
	assert.equal(busiest, 8);
});

test('offset shifts hours', () => {
	// 2026-06-01T07:30:00Z with +120 minutes offset (UTC+2) -> local hour 09:30 -> hour 9
	const events = [
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 7, 30, 0) },
	];
	const counts = hourlyEntryCounts(events, 120);
	assert.equal(counts[9], 1);
	assert.equal(counts[7], 0);
});

test('negative offset', () => {
	// 2026-06-01T10:00:00Z with -120 minutes offset (UTC-2) -> local hour 08:00 -> hour 8
	const events = [
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 10, 0, 0) },
	];
	const counts = hourlyEntryCounts(events, -120);
	assert.equal(counts[8], 1);
	assert.equal(counts[10], 0);
});

test('free events ignored', () => {
	const events = [
		{ state: 'free', at: Date.UTC(2026, 5, 1, 8, 30, 0) },
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 8, 40, 0) },
	];
	const counts = hourlyEntryCounts(events, 0);
	assert.equal(counts[8], 1);
});

test('malformed ignored', () => {
	const events = [
		null,
		{ state: 'occupied', at: 'not-a-number' },
		{ state: 'occupied', at: NaN },
		{ state: 123, at: Date.UTC(2026, 5, 1, 8, 30, 0) },
		{ state: 'occupied', at: Date.UTC(2026, 5, 1, 9, 30, 0) },
	];
	const counts = hourlyEntryCounts(events, 0);
	assert.equal(counts[9], 1);
	assert.equal(counts[8], 0);
});

test('busiestHour tie picks lowest', () => {
	// Hours 8 and 14 both have 3 counts
	const counts = new Array(24).fill(0);
	counts[8] = 3;
	counts[14] = 3;
	counts[2] = 1;
	const busiest = busiestHour(counts);
	assert.equal(busiest, 8);
});

test('busiestHour all zero', () => {
	const counts = new Array(24).fill(0);
	const busiest = busiestHour(counts);
	assert.equal(busiest, null);
});

test('non-array input', () => {
	const counts = hourlyEntryCounts('not-an-array', 0);
	assert.equal(Array.isArray(counts), true);
	assert.equal(counts.length, 24);
	assert.deepEqual(counts, new Array(24).fill(0));

	const busiest = busiestHour('not-an-array');
	assert.equal(busiest, null);
});

test('entries outside the representable date range are skipped', () => {
	const counts = hourlyEntryCounts([{ state: 'occupied', at: 9e15 }]);
	assert.equal(counts.reduce((s, c) => s + c, 0), 0);
});

test('busiestHour returns null when an hour count is not a finite number', () => {
	const counts = new Array(24).fill(0);
	counts[5] = 'x';
	assert.equal(busiestHour(counts), null);
});
