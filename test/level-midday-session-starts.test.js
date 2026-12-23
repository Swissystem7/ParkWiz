'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { levelMiddaySessionStarts } = require('../src/lib/level-midday-session-starts');

test('midday starts counted per level and durations summed', () => {
	const sessions = [
		{ level: 'P1', startHour: 11, durationMinutes: 30 },
		{ level: 'P1', startHour: 13, durationMinutes: 45 },
		{ level: 'P2', startHour: 12, durationMinutes: 60 },
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'P1', starts: 2, totalMinutes: 75 },
		{ level: 'P2', starts: 1, totalMinutes: 60 },
	]);
});

test('boundary hours 11, 10, 13 and 14 handled correctly', () => {
	const sessions = [
		{ level: 'A', startHour: 10, durationMinutes: 30 }, // outside (< 11)
		{ level: 'A', startHour: 11, durationMinutes: 10 }, // boundary inclusive
		{ level: 'A', startHour: 13, durationMinutes: 20 }, // boundary inclusive
		{ level: 'A', startHour: 14, durationMinutes: 40 }, // outside (>= 14)
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'A', starts: 2, totalMinutes: 30 },
	]);
});

test('negative duration ignored', () => {
	const sessions = [
		{ level: 'P1', startHour: 12, durationMinutes: -15 },
		{ level: 'P1', startHour: 12, durationMinutes: 30 },
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'P1', starts: 1, totalMinutes: 30 },
	]);
});

test('non-integer hour ignored', () => {
	const sessions = [
		{ level: 'P1', startHour: 11.5, durationMinutes: 30 },
		{ level: 'P1', startHour: '12', durationMinutes: 40 }, // string number integer
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'P1', starts: 1, totalMinutes: 40 },
	]);
});

test('missing or empty level ignored', () => {
	const sessions = [
		{ startHour: 12, durationMinutes: 30 },
		{ level: '', startHour: 12, durationMinutes: 30 },
		{ level: null, startHour: 12, durationMinutes: 30 },
		{ level: 'P1', startHour: 12, durationMinutes: 30 },
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'P1', starts: 1, totalMinutes: 30 },
	]);
});

test('sorted by level ascending', () => {
	const sessions = [
		{ level: 'Z', startHour: 12, durationMinutes: 10 },
		{ level: 'A', startHour: 12, durationMinutes: 10 },
		{ level: 'M', startHour: 12, durationMinutes: 10 },
	];
	const result = levelMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ level: 'A', starts: 1, totalMinutes: 10 },
		{ level: 'M', starts: 1, totalMinutes: 10 },
		{ level: 'Z', starts: 1, totalMinutes: 10 },
	]);
});

test('empty input and non-array input return empty array', () => {
	assert.deepEqual(levelMiddaySessionStarts([]), []);
	assert.deepEqual(levelMiddaySessionStarts(null), []);
	assert.deepEqual(levelMiddaySessionStarts('invalid'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ level: 'P1', startHour: 12, durationMinutes: 30 },
		{ level: 'P2', startHour: 10, durationMinutes: 40 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	levelMiddaySessionStarts(sessions);
	assert.deepEqual(sessions, clone);
});


test('non-object session entries are ignored', () => {
	const sessions = [
		null,
		undefined,
		'P1',
		12,
		true,
		{ level: 'P1', startHour: 12, durationMinutes: 30 },
	];
	assert.deepEqual(levelMiddaySessionStarts(sessions), [
		{ level: 'P1', starts: 1, totalMinutes: 30 },
	]);
});
