'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { levelMiddayExits } = require('../src/lib/level-midday-exits');

test('midday and other exit counts per level', () => {
	const sessions = [
		{ level: 'A', endHour: 11 },
		{ level: 'A', endHour: 12 },
		{ level: 'A', endHour: 10 },
		{ level: 'B', endHour: 13 },
		{ level: 'B', endHour: 14 },
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: 'A', midday: 2, other: 1 },
		{ level: 'B', midday: 1, other: 1 },
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ level: '1', endHour: 10 }, // other
		{ level: '1', endHour: 11 }, // midday
		{ level: '1', endHour: 13 }, // midday (< 14)
		{ level: '1', endHour: 14 }, // other
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: '1', midday: 2, other: 2 },
	]);
});

test('out of range hour ignored', () => {
	const sessions = [
		{ level: 'X', endHour: -1 },
		{ level: 'X', endHour: 24 },
		{ level: 'X', endHour: 12 },
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: 'X', midday: 1, other: 0 },
	]);
});

test('non-integer hour ignored', () => {
	const sessions = [
		{ level: 'X', endHour: 12.5 },
		{ level: 'X', endHour: '12' },
		{ level: 'X', endHour: 12 },
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: 'X', midday: 1, other: 0 },
	]);
});

test('missing level ignored', () => {
	const sessions = [
		{ endHour: 12 },
		{ level: null, endHour: 12 },
		{ level: '', endHour: 12 },
		{ level: 'A', endHour: 12 },
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: 'A', midday: 1, other: 0 },
	]);
});

test('sorted by level', () => {
	const sessions = [
		{ level: 'Z', endHour: 12 },
		{ level: '10', endHour: 12 },
		{ level: '2', endHour: 12 },
		{ level: 'A', endHour: 12 },
	];
	const result = levelMiddayExits(sessions);
	assert.deepEqual(result, [
		{ level: '2', midday: 1, other: 0 },
		{ level: '10', midday: 1, other: 0 },
		{ level: 'A', midday: 1, other: 0 },
		{ level: 'Z', midday: 1, other: 0 },
	]);
});

test('empty input', () => {
	assert.deepEqual(levelMiddayExits([]), []);
});

test('non-array input', () => {
	assert.deepEqual(levelMiddayExits(null), []);
	assert.deepEqual(levelMiddayExits(undefined), []);
	assert.deepEqual(levelMiddayExits('not-an-array'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ level: 'A', endHour: 12 },
		{ level: 'B', endHour: 15 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	levelMiddayExits(sessions);
	assert.deepEqual(sessions, copy);
});


test('non-object session entries are ignored', () => {
	const sessions = [
		null,
		undefined,
		'A',
		12,
		true,
		{ level: 'A', endHour: 12 },
	];
	assert.deepEqual(levelMiddayExits(sessions), [
		{ level: 'A', midday: 1, other: 0 },
	]);
});
