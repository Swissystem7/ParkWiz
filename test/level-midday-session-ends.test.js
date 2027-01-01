'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { levelMiddaySessionEnds } = require('../src/lib/level-midday-session-ends');

test('midday and other session end counts per level', () => {
	const sessions = [
		{ level: 'P1', endHour: 12 },
		{ level: 'P1', endHour: 11 },
		{ level: 'P1', endHour: 8 },
		{ level: 'P2', endHour: 13 },
		{ level: 'P2', endHour: 15 },
	];
	const res = levelMiddaySessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: 'P1', midday: 2, other: 1 },
		{ level: 'P2', midday: 1, other: 1 },
	]);
});

test('boundary hours 11, 10, 13 and 14', () => {
	const sessions = [
		{ level: 'A', endHour: 10 }, // other
		{ level: 'A', endHour: 11 }, // midday (>= 11)
		{ level: 'A', endHour: 13 }, // midday (< 14)
		{ level: 'A', endHour: 14 }, // other
	];
	const res = levelMiddaySessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: 'A', midday: 2, other: 2 },
	]);
});

test('out of range hour and non-integer hour ignored', () => {
	const sessions = [
		{ level: 'B', endHour: -1 },
		{ level: 'B', endHour: 24 },
		{ level: 'B', endHour: 12.5 },
		{ level: 'B', endHour: '12' },
		{ level: 'B', endHour: 12 },
	];
	const res = levelMiddaySessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: 'B', midday: 1, other: 0 },
	]);
});

test('missing level ignored', () => {
	const sessions = [
		{ endHour: 12 },
		{ level: '', endHour: 12 },
		{ level: null, endHour: 12 },
		{ level: 'C', endHour: 12 },
	];
	const res = levelMiddaySessionEnds(sessions);
	assert.deepEqual(res, [
		{ level: 'C', midday: 1, other: 0 },
	]);
});

test('sorted by level', () => {
	const sessions = [
		{ level: 'Z', endHour: 12 },
		{ level: 'M', endHour: 12 },
		{ level: 'A', endHour: 12 },
	];
	const res = levelMiddaySessionEnds(sessions);
	assert.deepEqual(res.map((r) => r.level), ['A', 'M', 'Z']);
});

test('empty input returns empty array', () => {
	assert.deepEqual(levelMiddaySessionEnds([]), []);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(levelMiddaySessionEnds(null), []);
	assert.deepEqual(levelMiddaySessionEnds(undefined), []);
	assert.deepEqual(levelMiddaySessionEnds('string'), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ level: 'P1', endHour: 12 },
		{ level: 'P2', endHour: 15 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	levelMiddaySessionEnds(sessions);
	assert.deepEqual(sessions, copy);
});


test('non-object entries and levels blank after trim ignored', () => {
	const sessions = [
		null,
		undefined,
		'P1',
		12,
		{ level: ['   '], endHour: 12 },
		{ level: 'P1', endHour: 12 },
	];
	assert.deepEqual(levelMiddaySessionEnds(sessions), [
		{ level: 'P1', midday: 1, other: 0 },
	]);
});
