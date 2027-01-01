'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotWeekdayExits } = require('../src/lib/spot-weekday-exits');

test('exits per weekday per spot', () => {
	const sessions = [
		{ spotId: 'A1', endWeekday: 0 },
		{ spotId: 'A1', endWeekday: 0 },
		{ spotId: 'A1', endWeekday: 6 },
		{ spotId: 'B2', endWeekday: 3 },
	];
	const result = spotWeekdayExits(sessions);
	assert.deepEqual(result, [
		{ spotId: 'A1', weekdays: [2, 0, 0, 0, 0, 0, 1] },
		{ spotId: 'B2', weekdays: [0, 0, 0, 1, 0, 0, 0] },
	]);
});

test('boundary weekdays 0 and 6', () => {
	const sessions = [
		{ spotId: 'X1', endWeekday: 0 },
		{ spotId: 'X1', endWeekday: 6 },
	];
	const result = spotWeekdayExits(sessions);
	assert.equal(result.length, 1);
	assert.deepEqual(result[0].weekdays, [1, 0, 0, 0, 0, 0, 1]);
});

test('out of range weekday ignored', () => {
	const sessions = [
		{ spotId: 'A1', endWeekday: -1 },
		{ spotId: 'A1', endWeekday: 7 },
		{ spotId: 'A1', endWeekday: 3 },
	];
	const result = spotWeekdayExits(sessions);
	assert.equal(result.length, 1);
	assert.deepEqual(result[0].weekdays, [0, 0, 0, 1, 0, 0, 0]);
});

test('non-integer weekday ignored', () => {
	const sessions = [
		{ spotId: 'A1', endWeekday: 2.5 },
		{ spotId: 'A1', endWeekday: '2' },
		{ spotId: 'A1', endWeekday: null },
	];
	const result = spotWeekdayExits(sessions);
	assert.deepEqual(result, []);
});

test('missing spotId ignored', () => {
	const sessions = [
		{ spotId: '', endWeekday: 1 },
		{ spotId: null, endWeekday: 1 },
		{ endWeekday: 1 },
	];
	const result = spotWeekdayExits(sessions);
	assert.deepEqual(result, []);
});

test('sorted by spotId', () => {
	const sessions = [
		{ spotId: 'Z9', endWeekday: 1 },
		{ spotId: 'A1', endWeekday: 1 },
		{ spotId: 'M5', endWeekday: 1 },
	];
	const result = spotWeekdayExits(sessions);
	assert.deepEqual(
		result.map((r) => r.spotId),
		['A1', 'M5', 'Z9'],
	);
});

test('empty input', () => {
	const result = spotWeekdayExits([]);
	assert.deepEqual(result, []);
});

test('non-array input', () => {
	assert.deepEqual(spotWeekdayExits(null), []);
	assert.deepEqual(spotWeekdayExits(undefined), []);
	assert.deepEqual(spotWeekdayExits({}), []);
	assert.deepEqual(spotWeekdayExits('string'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ spotId: 'A1', endWeekday: 0 },
		{ spotId: 'B2', endWeekday: 5 },
	];
	const sessionsClone = JSON.parse(JSON.stringify(sessions));
	spotWeekdayExits(sessions);
	assert.deepEqual(sessions, sessionsClone);
});

test('null and non-object sessions ignored', () => {
	const sessions = [
		null,
		undefined,
		0,
		'S1',
		false,
		{ spotId: 'S1', endWeekday: 2 },
	];

	assert.deepStrictEqual(spotWeekdayExits(sessions), [
		{ spotId: 'S1', weekdays: [0, 0, 1, 0, 0, 0, 0] },
	]);
});
