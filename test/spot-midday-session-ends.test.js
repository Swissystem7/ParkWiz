'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotMiddaySessionEnds } = require('../src/lib/spot-midday-session-ends');

test('midday and other session end counts per spot', () => {
	const sessions = [
		{ spot: 'A1', endHour: 11 },
		{ spot: 'A1', endHour: 12 },
		{ spot: 'A1', endHour: 15 },
		{ spot: 'B2', endHour: 9 },
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 2, other: 1 },
		{ spot: 'B2', midday: 0, other: 1 },
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ spot: 'S1', endHour: 10 }, // other
		{ spot: 'S1', endHour: 11 }, // midday (11 <= h < 14)
		{ spot: 'S1', endHour: 13 }, // midday
		{ spot: 'S1', endHour: 14 }, // other
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'S1', midday: 2, other: 2 },
	]);
});

test('out of range hour ignored', () => {
	const sessions = [
		{ spot: 'A1', endHour: -1 },
		{ spot: 'A1', endHour: 24 },
		{ spot: 'A1', endHour: 12 },
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});

test('non-integer hour ignored', () => {
	const sessions = [
		{ spot: 'A1', endHour: 12.5 },
		{ spot: 'A1', endHour: '12' },
		{ spot: 'A1', endHour: 12 },
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});

test('missing spot ignored', () => {
	const sessions = [
		{ endHour: 12 },
		{ spot: null, endHour: 12 },
		{ spot: '', endHour: 12 },
		{ spot: 'A1', endHour: 12 },
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});

test('sorted by spot ascending', () => {
	const sessions = [
		{ spot: 'Z9', endHour: 12 },
		{ spot: 'A1', endHour: 12 },
		{ spot: 'M5', endHour: 12 },
	];
	const result = spotMiddaySessionEnds(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
		{ spot: 'M5', midday: 1, other: 0 },
		{ spot: 'Z9', midday: 1, other: 0 },
	]);
});

test('empty input', () => {
	const result = spotMiddaySessionEnds([]);
	assert.deepEqual(result, []);
});

test('non-array input', () => {
	assert.deepEqual(spotMiddaySessionEnds(null), []);
	assert.deepEqual(spotMiddaySessionEnds(undefined), []);
	assert.deepEqual(spotMiddaySessionEnds('string'), []);
	assert.deepEqual(spotMiddaySessionEnds(123), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ spot: 'A1', endHour: 12 },
		{ spot: 'B2', endHour: 8 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));
	spotMiddaySessionEnds(sessions);
	assert.deepEqual(sessions, snapshot);
});


test('non-object entries ignored and numeric spots normalised', () => {
	const sessions = [
		null,
		undefined,
		'A1',
		12,
		{ spot: 5, endHour: 12 },
		{ spot: 5, endHour: 9 },
		{ spot: true, endHour: 12 },
		{ spot: {}, endHour: 12 },
		{ spot: Number.NaN, endHour: 12 },
	];
	assert.deepEqual(spotMiddaySessionEnds(sessions), [
		{ spot: '5', midday: 1, other: 1 },
	]);
});
