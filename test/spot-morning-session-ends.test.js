'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
	spotMorningSessionEnds,
} = require('../src/lib/spot-morning-session-ends');

test('counts morning and other session ends per spot', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 'A1', endHour: 7 },
			{ spot: 'A1', endHour: 9 },
			{ spot: 'A1', endHour: 15 },
			{ spot: 'B2', endHour: 6 },
			{ spot: 'B2', endHour: 0 },
		]),
		[
			{ spot: 'A1', end: 2, other: 1 },
			{ spot: 'B2', end: 1, other: 1 },
		],
	);
});

test('boundary hours 6 and 11 are morning, 5 and 12 are other', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 'A1', endHour: 6 },
			{ spot: 'A1', endHour: 11 },
			{ spot: 'A1', endHour: 5 },
			{ spot: 'A1', endHour: 12 },
		]),
		[{ spot: 'A1', end: 2, other: 2 }],
	);
});

test('out of range hours are ignored', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 'A1', endHour: -1 },
			{ spot: 'A1', endHour: 24 },
			{ spot: 'A1', endHour: 8 },
		]),
		[{ spot: 'A1', end: 1, other: 0 }],
	);
});

test('non-integer hours are ignored', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 'A1', endHour: 7.5 },
			{ spot: 'A1', endHour: '7' },
			{ spot: 'A1', endHour: Number.NaN },
			{ spot: 'A1', endHour: 7 },
		]),
		[{ spot: 'A1', end: 1, other: 0 }],
	);
});

test('missing or blank spot is ignored', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ endHour: 7 },
			{ spot: '', endHour: 7 },
			{ spot: '   ', endHour: 7 },
			{ spot: null, endHour: 7 },
			null,
			'not-a-session',
			{ spot: 'A1', endHour: 7 },
		]),
		[{ spot: 'A1', end: 1, other: 0 }],
	);
});

test('numeric spots are normalised to strings', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 42, endHour: 7 },
			{ spot: '42', endHour: 20 },
			{ spot: 7, endHour: 7 },
		]),
		[
			{ spot: '42', end: 1, other: 1 },
			{ spot: '7', end: 1, other: 0 },
		],
	);
});

test('results are sorted by spot ascending', () => {
	assert.deepEqual(
		spotMorningSessionEnds([
			{ spot: 'Z9', endHour: 7 },
			{ spot: 'A1', endHour: 13 },
			{ spot: 'M5', endHour: 6 },
		]).map((entry) => entry.spot),
		['A1', 'M5', 'Z9'],
	);
});

test('empty input returns an empty array', () => {
	assert.deepEqual(spotMorningSessionEnds([]), []);
});

test('non-array input returns an empty array', () => {
	assert.deepEqual(spotMorningSessionEnds(null), []);
	assert.deepEqual(spotMorningSessionEnds(undefined), []);
	assert.deepEqual(spotMorningSessionEnds({}), []);
	assert.deepEqual(spotMorningSessionEnds('sessions'), []);
});

test('input is not mutated', () => {
	const sessions = [
		{ spot: 'A1', endHour: 7 },
		{ spot: 'B2', endHour: 18 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	spotMorningSessionEnds(sessions);
	assert.deepEqual(sessions, clone);
});
