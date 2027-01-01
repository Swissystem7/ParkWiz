'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { zoneMiddaySessionStarts } = require('../src/lib/zone-midday-session-starts');

test('midday starts counted per zone and durations summed', () => {
	const sessions = [
		{ zone: 'A', startHour: 11, durationMinutes: 30 },
		{ zone: 'A', startHour: 13, durationMinutes: 45 },
		{ zone: 'B', startHour: 12, durationMinutes: 60 }
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', starts: 2, totalMinutes: 75 },
		{ zone: 'B', starts: 1, totalMinutes: 60 }
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ zone: 'A', startHour: 10, durationMinutes: 30 }, // outside (< 11)
		{ zone: 'A', startHour: 11, durationMinutes: 30 }, // boundary inside
		{ zone: 'A', startHour: 13, durationMinutes: 30 }, // boundary inside (< 14)
		{ zone: 'A', startHour: 14, durationMinutes: 30 }  // outside (>= 14)
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', starts: 2, totalMinutes: 60 }
	]);
});

test('negative duration ignored', () => {
	const sessions = [
		{ zone: 'A', startHour: 12, durationMinutes: -10 },
		{ zone: 'A', startHour: 12, durationMinutes: 30 }
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', starts: 1, totalMinutes: 30 }
	]);
});

test('non-integer hour ignored', () => {
	const sessions = [
		{ zone: 'A', startHour: 11.5, durationMinutes: 30 },
		{ zone: 'A', startHour: 12, durationMinutes: 40 }
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', starts: 1, totalMinutes: 40 }
	]);
});

test('missing or invalid zone ignored', () => {
	const sessions = [
		{ startHour: 12, durationMinutes: 30 },
		{ zone: '', startHour: 12, durationMinutes: 30 },
		{ zone: null, startHour: 12, durationMinutes: 30 },
		{ zone: 'B', startHour: 12, durationMinutes: 50 }
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'B', starts: 1, totalMinutes: 50 }
	]);
});

test('sorted by zone', () => {
	const sessions = [
		{ zone: 'Z', startHour: 12, durationMinutes: 10 },
		{ zone: 'A', startHour: 12, durationMinutes: 20 },
		{ zone: 'M', startHour: 12, durationMinutes: 30 }
	];
	const result = zoneMiddaySessionStarts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', starts: 1, totalMinutes: 20 },
		{ zone: 'M', starts: 1, totalMinutes: 30 },
		{ zone: 'Z', starts: 1, totalMinutes: 10 }
	]);
});

test('empty input', () => {
	const result = zoneMiddaySessionStarts([]);
	assert.deepEqual(result, []);
});

test('non-array input', () => {
	assert.deepEqual(zoneMiddaySessionStarts(null), []);
	assert.deepEqual(zoneMiddaySessionStarts(undefined), []);
	assert.deepEqual(zoneMiddaySessionStarts('string'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ zone: 'A', startHour: 12, durationMinutes: 30 }
	];
	const sessionsClone = JSON.parse(JSON.stringify(sessions));
	zoneMiddaySessionStarts(sessions);
	assert.deepEqual(sessions, sessionsClone);
});


test('non-object entries, non string/number zones and blank zones ignored', () => {
	const sessions = [
		null,
		undefined,
		'A',
		12,
		{ zone: true, startHour: 12, durationMinutes: 10 },
		{ zone: {}, startHour: 12, durationMinutes: 10 },
		{ zone: '   ', startHour: 12, durationMinutes: 10 },
		{ zone: 'A', startHour: 12, durationMinutes: 30 },
	];
	assert.deepEqual(zoneMiddaySessionStarts(sessions), [
		{ zone: 'A', starts: 1, totalMinutes: 30 },
	]);
});
