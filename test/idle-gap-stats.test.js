'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { idleGaps, averageIdleMs } = require('../src/lib/idle-gap-stats.js');

test('single complete gap', () => {
	const events = [
		{ spotId: 'A-1', state: 'free', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 4000 },
	];
	const res = idleGaps(events);
	assert.deepEqual(res, [
		{
			spotId: 'A-1',
			gaps: [3000],
			totalIdleMs: 3000,
			longestIdleMs: 3000,
		},
	]);
});

test('several spots sorted by spotId ascending', () => {
	const events = [
		{ spotId: 'B-2', state: 'free', at: 1000 },
		{ spotId: 'B-2', state: 'occupied', at: 2000 },
		{ spotId: 'A-1', state: 'free', at: 500 },
		{ spotId: 'A-1', state: 'occupied', at: 1500 },
	];
	const res = idleGaps(events);
	assert.equal(res.length, 2);
	assert.equal(res[0].spotId, 'A-1');
	assert.equal(res[1].spotId, 'B-2');
	assert.deepEqual(res[0].gaps, [1000]);
	assert.deepEqual(res[1].gaps, [1000]);
});

test('open gap ignored (free without subsequent occupied)', () => {
	const events = [
		{ spotId: 'A-1', state: 'occupied', at: 100 },
		{ spotId: 'A-1', state: 'free', at: 1000 },
	];
	const res = idleGaps(events);
	assert.deepEqual(res, []);
});

test('malformed events ignored', () => {
	const events = [
		null,
		{ spotId: '', state: 'free', at: 1000 },
		{ spotId: 'A-1', state: 'unknown', at: 1000 },
		{ spotId: 'A-1', state: 'free', at: 'not-a-number' },
		{ spotId: 'A-1', state: 'free', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 3000 },
	];
	const res = idleGaps(events);
	assert.deepEqual(res, [
		{
			spotId: 'A-1',
			gaps: [2000],
			totalIdleMs: 2000,
			longestIdleMs: 2000,
		},
	]);
});

test('longest gap computed correctly with multiple gaps per spot', () => {
	const events = [
		{ spotId: 'A-1', state: 'free', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 2000 }, // gap: 1000
		{ spotId: 'A-1', state: 'free', at: 5000 },
		{ spotId: 'A-1', state: 'occupied', at: 9500 }, // gap: 4500
	];
	const res = idleGaps(events);
	assert.deepEqual(res, [
		{
			spotId: 'A-1',
			gaps: [1000, 4500],
			totalIdleMs: 5500,
			longestIdleMs: 4500,
		},
	]);
});

test('averageIdleMs rounding and zero gaps', () => {
	const rows = [
		{ spotId: 'A-1', gaps: [1000, 2000], totalIdleMs: 3000, longestIdleMs: 2000 },
		{ spotId: 'A-2', gaps: [4000], totalIdleMs: 4000, longestIdleMs: 4000 },
	];
	// total ms = 7000, total gaps = 3 -> 7000 / 3 = 2333.333... -> 2333
	assert.equal(averageIdleMs(rows), 2333);
	assert.equal(averageIdleMs([]), 0);
	assert.equal(averageIdleMs(null), 0);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(idleGaps(null), []);
	assert.deepEqual(idleGaps(undefined), []);
	assert.deepEqual(idleGaps({}), []);
	assert.deepEqual(idleGaps('string'), []);
});

test('inputs not mutated', () => {
	const events = [
		{ spotId: 'B-1', state: 'occupied', at: 2000 },
		{ spotId: 'A-1', state: 'free', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 3000 },
	];
	const eventsCopy = JSON.parse(JSON.stringify(events));
	const res = idleGaps(events);
	assert.deepEqual(events, eventsCopy);
	assert.equal(res.length, 1);
	assert.equal(res[0].spotId, 'A-1');
});

test('averageIdleMs is 0 when no row carries a usable gap', () => {
	assert.equal(averageIdleMs([null, { gaps: 'x' }, { gaps: [-1, Number.NaN, '5'] }]), 0);
});
