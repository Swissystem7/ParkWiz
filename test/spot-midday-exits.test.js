'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotMiddayExits } = require('../src/lib/spot-midday-exits');

test('midday and other exit counts per spot', () => {
	const sessions = [
		{ spot: 'A1', endHour: 12 },
		{ spot: 'A1', endHour: 11 },
		{ spot: 'A1', endHour: 8 },
		{ spot: 'B2', endHour: 13 },
		{ spot: 'B2', endHour: 15 },
	];
	const result = spotMiddayExits(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 2, other: 1 },
		{ spot: 'B2', midday: 1, other: 1 },
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ spot: 'S1', endHour: 10 }, // other
		{ spot: 'S1', endHour: 11 }, // midday
		{ spot: 'S1', endHour: 13 }, // midday
		{ spot: 'S1', endHour: 14 }, // other
	];
	const result = spotMiddayExits(sessions);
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
	const result = spotMiddayExits(sessions);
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
	const result = spotMiddayExits(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});

test('missing spot ignored', () => {
	const sessions = [
		{ endHour: 12 },
		{ spot: null, endHour: 12 },
		{ spot: '', endHour: 12 },
		{ spot: '   ', endHour: 12 },
		{ spot: 'A1', endHour: 12 },
	];
	const result = spotMiddayExits(sessions);
	assert.deepEqual(result, [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});

test('sorted by spot', () => {
	const sessions = [
		{ spot: 'Z9', endHour: 12 },
		{ spot: '10', endHour: 12 },
		{ spot: 'A1', endHour: 12 },
	];
	const result = spotMiddayExits(sessions);
	assert.deepEqual(result, [
		{ spot: '10', midday: 1, other: 0 },
		{ spot: 'A1', midday: 1, other: 0 },
		{ spot: 'Z9', midday: 1, other: 0 },
	]);
});

test('empty input', () => {
	assert.deepEqual(spotMiddayExits([]), []);
});

test('non-array input', () => {
	assert.deepEqual(spotMiddayExits(null), []);
	assert.deepEqual(spotMiddayExits(undefined), []);
	assert.deepEqual(spotMiddayExits({}), []);
	assert.deepEqual(spotMiddayExits('string'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ spot: 'A1', endHour: 12 },
		{ spot: 'B2', endHour: 8 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	spotMiddayExits(sessions);
	assert.deepEqual(sessions, copy);
});


test('non-object session entries are ignored', () => {
	const sessions = [
		null,
		undefined,
		'A1',
		12,
		0,
		{ spot: 'A1', endHour: 12 },
	];
	assert.deepEqual(spotMiddayExits(sessions), [
		{ spot: 'A1', midday: 1, other: 0 },
	]);
});
