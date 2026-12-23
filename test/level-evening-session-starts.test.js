'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
	levelEveningSessionStarts,
} = require('../src/lib/level-evening-session-starts');

test('counts evening and other session starts per level', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 'L1', startHour: 18 },
			{ level: 'L1', startHour: 9 },
			{ level: 'L1', startHour: 20 },
			{ level: 'L2', startHour: 12 },
			{ level: 'L2', startHour: 19 },
		]),
		[
			{ level: 'L1', evening: 2, other: 1 },
			{ level: 'L2', evening: 1, other: 1 },
		],
	);
});

test('boundary hours 16, 17, 20 and 21', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 'L1', startHour: 16 },
			{ level: 'L1', startHour: 17 },
			{ level: 'L1', startHour: 20 },
			{ level: 'L1', startHour: 21 },
		]),
		[{ level: 'L1', evening: 2, other: 2 }],
	);
});

test('out of range hours are ignored', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 'L1', startHour: -1 },
			{ level: 'L1', startHour: 24 },
			{ level: 'L1', startHour: 100 },
			{ level: 'L1', startHour: 18 },
		]),
		[{ level: 'L1', evening: 1, other: 0 }],
	);
});

test('non-integer hours are ignored', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 'L1', startHour: 17.5 },
			{ level: 'L1', startHour: '18' },
			{ level: 'L1', startHour: NaN },
			{ level: 'L1', startHour: null },
			{ level: 'L1', startHour: 10 },
		]),
		[{ level: 'L1', evening: 0, other: 1 }],
	);
});

test('numeric level is normalised to a trimmed string', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 2, startHour: 18 },
			{ level: ' 2 ', startHour: 8 },
			{ level: 0, startHour: 19 },
		]),
		[
			{ level: '0', evening: 1, other: 0 },
			{ level: '2', evening: 1, other: 1 },
		],
	);
});

test('null and non-object records are ignored', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			null,
			undefined,
			42,
			'session',
			true,
			{ level: 'L1', startHour: 18 },
		]),
		[{ level: 'L1', evening: 1, other: 0 }],
	);
});

test('level empty after trim is ignored', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: '', startHour: 18 },
			{ level: '   ', startHour: 18 },
			{ startHour: 18 },
			{ level: ' L1 ', startHour: 18 },
		]),
		[{ level: 'L1', evening: 1, other: 0 }],
	);
});

test('levels of other types or non-finite numbers are ignored', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: true, startHour: 18 },
			{ level: NaN, startHour: 18 },
			{ level: Infinity, startHour: 18 },
			{ level: {}, startHour: 18 },
			{ level: 'L1', startHour: 18 },
		]),
		[{ level: 'L1', evening: 1, other: 0 }],
	);
});

test('results are sorted by level ascending', () => {
	assert.deepEqual(
		levelEveningSessionStarts([
			{ level: 'L3', startHour: 18 },
			{ level: 'L1', startHour: 9 },
			{ level: 'L2', startHour: 20 },
		]),
		[
			{ level: 'L1', evening: 0, other: 1 },
			{ level: 'L2', evening: 1, other: 0 },
			{ level: 'L3', evening: 1, other: 0 },
		],
	);
});

test('empty input returns an empty array', () => {
	assert.deepEqual(levelEveningSessionStarts([]), []);
});

test('non-array input returns an empty array', () => {
	assert.deepEqual(levelEveningSessionStarts(null), []);
	assert.deepEqual(levelEveningSessionStarts(undefined), []);
	assert.deepEqual(levelEveningSessionStarts('sessions'), []);
	assert.deepEqual(levelEveningSessionStarts({}), []);
	assert.deepEqual(levelEveningSessionStarts(42), []);
});

test('inputs are not mutated', () => {
	const sessions = [
		{ level: ' L2 ', startHour: 18 },
		{ level: 'L1', startHour: 9 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	levelEveningSessionStarts(sessions);

	assert.deepEqual(sessions, original);
});
