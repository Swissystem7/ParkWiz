'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { occupancyStreaks, longestStreak } = require('../src/lib/occupancy-streaks.js');

test('closed streak', () => {
	const events = [
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'free', at: 4000 },
	];
	const result = occupancyStreaks(events, 10000);
	assert.deepEqual(result, [
		{
			spotId: 'A-1',
			streaks: [{ start: 1000, end: 4000, durationMs: 3000 }],
			longestMs: 3000,
		},
	]);
});

test('still-occupied streak ends at nowMs', () => {
	const events = [
		{ spotId: 'A-1', state: 'occupied', at: 2000 },
	];
	const result = occupancyStreaks(events, 8000);
	assert.deepEqual(result, [
		{
			spotId: 'A-1',
			streaks: [{ start: 2000, end: 8000, durationMs: 6000 }],
			longestMs: 6000,
		},
	]);
});

test('repeated occupied does not start a new streak', () => {
	const events = [
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 2000 },
		{ spotId: 'A-1', state: 'free', at: 5000 },
	];
	const result = occupancyStreaks(events, 10000);
	assert.deepEqual(result, [
		{
			spotId: 'A-1',
			streaks: [{ start: 1000, end: 5000, durationMs: 4000 }],
			longestMs: 4000,
		},
	]);
});

test('several spots sorted by spotId ascending', () => {
	const events = [
		{ spotId: 'B-2', state: 'occupied', at: 1000 },
		{ spotId: 'B-2', state: 'free', at: 2000 },
		{ spotId: 'A-1', state: 'occupied', at: 500 },
		{ spotId: 'A-1', state: 'free', at: 3500 },
	];
	const result = occupancyStreaks(events, 10000);
	assert.equal(result.length, 2);
	assert.equal(result[0].spotId, 'A-1');
	assert.equal(result[0].longestMs, 3000);
	assert.equal(result[1].spotId, 'B-2');
	assert.equal(result[1].longestMs, 1000);
});

test('events after nowMs ignored', () => {
	const events = [
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'free', at: 12000 },
	];
	const result = occupancyStreaks(events, 10000);
	assert.deepEqual(result, [
		{
			spotId: 'A-1',
			streaks: [{ start: 1000, end: 10000, durationMs: 9000 }],
			longestMs: 9000,
		},
	]);
});

test('malformed ignored', () => {
	const events = [
		null,
		{ spotId: '', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'unknown', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 'bad' },
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'free', at: 3000 },
	];
	const result = occupancyStreaks(events, 10000);
	assert.deepEqual(result, [
		{
			spotId: 'A-1',
			streaks: [{ start: 1000, end: 3000, durationMs: 2000 }],
			longestMs: 2000,
		},
	]);
});

test('longestStreak pick, tie and empty', () => {
	const rows = [
		{ spotId: 'A-1', streaks: [], longestMs: 3000 },
		{ spotId: 'B-1', streaks: [], longestMs: 5000 },
		{ spotId: 'C-1', streaks: [], longestMs: 5000 },
	];
	const best = longestStreak(rows);
	assert.deepEqual(best, { spotId: 'B-1', longestMs: 5000 });

	assert.equal(longestStreak([]), null);
	assert.equal(longestStreak(null), null);
});

test('invalid inputs return empty array', () => {
	assert.deepEqual(occupancyStreaks(null, 1000), []);
	assert.deepEqual(occupancyStreaks([], 'now'), []);
	assert.deepEqual(occupancyStreaks([], NaN), []);
});

test('inputs not mutated', () => {
	const events = [
		{ spotId: 'A-1', state: 'free', at: 4000 },
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
	];
	const copy = JSON.parse(JSON.stringify(events));
	occupancyStreaks(events, 10000);
	assert.deepEqual(events, copy);
});

test('results are sorted by spot id whatever the input order', () => {
	const events = [
		{ spotId: 'B-1', state: 'occupied', at: 1000 },
		{ spotId: 'C-1', state: 'occupied', at: 1000 },
		{ spotId: 'A-1', state: 'occupied', at: 1000 },
	];
	const result = occupancyStreaks(events, 2000);
	assert.deepEqual(result.map((r) => r.spotId), ['A-1', 'B-1', 'C-1']);
});

test('longestStreak skips malformed rows and breaks ties by lower spot id', () => {
	const best = longestStreak([
		null,
		'row',
		{ spotId: 'Z', longestMs: Number.NaN },
		{ spotId: 7, longestMs: 9000 },
		{ spotId: 'C', longestMs: 5000 },
		{ spotId: 'B', longestMs: 5000 },
	]);
	assert.deepEqual(best, { spotId: 'B', longestMs: 5000 });
});
