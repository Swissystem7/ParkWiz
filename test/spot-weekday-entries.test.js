'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotWeekdayEntries } = require('../src/lib/spot-weekday-entries');

test('spotWeekdayEntries counts entries per weekday per spot correctly', () => {
	const sessions = [
		{ spotId: 'A-01', startWeekday: 0 },
		{ spotId: 'A-01', startWeekday: 0 },
		{ spotId: 'A-01', startWeekday: 6 },
		{ spotId: 'B-02', startWeekday: 3 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.deepEqual(res, [
		{ spotId: 'A-01', weekdays: [2, 0, 0, 0, 0, 0, 1] },
		{ spotId: 'B-02', weekdays: [0, 0, 0, 1, 0, 0, 0] },
	]);
});

test('spotWeekdayEntries handles boundary weekdays 0 and 6', () => {
	const sessions = [
		{ spotId: 'S1', startWeekday: 0 },
		{ spotId: 'S1', startWeekday: 6 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.deepEqual(res, [
		{ spotId: 'S1', weekdays: [1, 0, 0, 0, 0, 0, 1] },
	]);
});

test('spotWeekdayEntries ignores out of range weekday', () => {
	const sessions = [
		{ spotId: 'S1', startWeekday: -1 },
		{ spotId: 'S1', startWeekday: 7 },
		{ spotId: 'S1', startWeekday: 2 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.deepEqual(res, [
		{ spotId: 'S1', weekdays: [0, 0, 1, 0, 0, 0, 0] },
	]);
});

test('spotWeekdayEntries ignores non-integer weekday', () => {
	const sessions = [
		{ spotId: 'S1', startWeekday: 2.5 },
		{ spotId: 'S1', startWeekday: '2' },
		{ spotId: 'S1', startWeekday: null },
		{ spotId: 'S1', startWeekday: 1 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.deepEqual(res, [
		{ spotId: 'S1', weekdays: [0, 1, 0, 0, 0, 0, 0] },
	]);
});

test('spotWeekdayEntries ignores missing spotId', () => {
	const sessions = [
		{ startWeekday: 1 },
		{ spotId: '', startWeekday: 1 },
		{ spotId: null, startWeekday: 1 },
		{ spotId: 'S1', startWeekday: 1 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.deepEqual(res, [
		{ spotId: 'S1', weekdays: [0, 1, 0, 0, 0, 0, 0] },
	]);
});

test('spotWeekdayEntries sorts by spotId ascending', () => {
	const sessions = [
		{ spotId: 'Z-99', startWeekday: 0 },
		{ spotId: 'M-50', startWeekday: 0 },
		{ spotId: 'A-01', startWeekday: 0 },
	];
	const res = spotWeekdayEntries(sessions);
	assert.equal(res[0].spotId, 'A-01');
	assert.equal(res[1].spotId, 'M-50');
	assert.equal(res[2].spotId, 'Z-99');
});

test('spotWeekdayEntries returns empty array for empty input', () => {
	assert.deepEqual(spotWeekdayEntries([]), []);
});

test('spotWeekdayEntries returns empty array for non-array input', () => {
	assert.deepEqual(spotWeekdayEntries(null), []);
	assert.deepEqual(spotWeekdayEntries(undefined), []);
	assert.deepEqual(spotWeekdayEntries({}), []);
	assert.deepEqual(spotWeekdayEntries('sessions'), []);
});

test('spotWeekdayEntries does not mutate input sessions', () => {
	const sessions = [
		{ spotId: 'A-01', startWeekday: 1 },
		{ spotId: 'A-01', startWeekday: 2 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	spotWeekdayEntries(sessions);
	assert.deepEqual(sessions, clone);
});

test('non-object sessions are skipped', () => {
	assert.deepEqual(spotWeekdayEntries([null, 0, 'A']), []);
});
