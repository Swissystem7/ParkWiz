'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotMiddaySessionStarts } = require('../src/lib/spot-midday-session-starts');

test('midday starts counted per spot and durations summed', () => {
	const sessions = [
		{ spot: 'A1', startHour: 11, durationMinutes: 30 },
		{ spot: 'A1', startHour: 13, durationMinutes: 45 },
		{ spot: 'B2', startHour: 12, durationMinutes: 60 },
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', starts: 2, totalMinutes: 75 },
		{ spot: 'B2', starts: 1, totalMinutes: 60 },
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ spot: 'S1', startHour: 10, durationMinutes: 30 }, // outside
		{ spot: 'S1', startHour: 11, durationMinutes: 30 }, // inside (start of range)
		{ spot: 'S1', startHour: 13, durationMinutes: 30 }, // inside (end of range, inclusive < 14)
		{ spot: 'S1', startHour: 14, durationMinutes: 30 }, // outside
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'S1', starts: 2, totalMinutes: 60 },
	]);
});

test('negative duration ignored', () => {
	const sessions = [
		{ spot: 'A1', startHour: 12, durationMinutes: -10 },
		{ spot: 'A1', startHour: 12, durationMinutes: 20 },
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', starts: 1, totalMinutes: 20 },
	]);
});

test('non-integer hour ignored', () => {
	const sessions = [
		{ spot: 'A1', startHour: 11.5, durationMinutes: 30 },
		{ spot: 'A1', startHour: 12, durationMinutes: 30 },
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', starts: 1, totalMinutes: 30 },
	]);
});

test('missing or invalid spot ignored', () => {
	const sessions = [
		{ startHour: 12, durationMinutes: 30 },
		{ spot: '', startHour: 12, durationMinutes: 30 },
		{ spot: null, startHour: 12, durationMinutes: 30 },
		{ spot: 'A1', startHour: 12, durationMinutes: 30 },
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', starts: 1, totalMinutes: 30 },
	]);
});

test('sorted by spot ascending', () => {
	const sessions = [
		{ spot: 'Z9', startHour: 12, durationMinutes: 10 },
		{ spot: 'A1', startHour: 12, durationMinutes: 20 },
		{ spot: 'M5', startHour: 12, durationMinutes: 30 },
	];
	const result = spotMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', starts: 1, totalMinutes: 20 },
		{ spot: 'M5', starts: 1, totalMinutes: 30 },
		{ spot: 'Z9', starts: 1, totalMinutes: 10 },
	]);
});

test('empty input returns empty array', () => {
	assert.deepEqual(spotMiddaySessionStarts([]), []);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(spotMiddaySessionStarts(null), []);
	assert.deepEqual(spotMiddaySessionStarts(undefined), []);
	assert.deepEqual(spotMiddaySessionStarts('not an array'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ spot: 'A1', startHour: 12, durationMinutes: 30 },
		{ spot: 'B2', startHour: 10, durationMinutes: 40 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	spotMiddaySessionStarts(sessions);
	assert.deepEqual(sessions, clone);
});


test('non-object entries, non string/number spots and blank spots ignored', () => {
	const sessions = [
		null,
		undefined,
		'A1',
		12,
		{ spot: true, startHour: 12, durationMinutes: 10 },
		{ spot: {}, startHour: 12, durationMinutes: 10 },
		{ spot: '   ', startHour: 12, durationMinutes: 10 },
		{ spot: 'A1', startHour: 12, durationMinutes: 30 },
	];
	assert.deepEqual(spotMiddaySessionStarts(sessions), [
		{ spot: 'A1', starts: 1, totalMinutes: 30 },
	]);
});
