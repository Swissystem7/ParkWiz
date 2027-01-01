'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { zoneSessionCounts } = require('../src/lib/zone-session-counts');

test('counts completed parking sessions per zone correctly', () => {
	const sessions = [
		{ zone: 'A', startMs: 1000, endMs: 2000 },
		{ zone: 'A', startMs: 2000, endMs: 3000 },
		{ zone: 'B', startMs: 1000, endMs: 1500 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', sessions: 2 },
		{ zone: 'B', sessions: 1 },
	]);
});

test('counts zero-length sessions (endMs === startMs)', () => {
	const sessions = [
		{ zone: 'North', startMs: 1000, endMs: 1000 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'North', sessions: 1 },
	]);
});

test('ignores sessions where endMs before startMs', () => {
	const sessions = [
		{ zone: 'A', startMs: 2000, endMs: 1000 },
		{ zone: 'A', startMs: 1000, endMs: 1500 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', sessions: 1 },
	]);
});

test('ignores missing or empty zone', () => {
	const sessions = [
		{ startMs: 1000, endMs: 2000 },
		{ zone: '', startMs: 1000, endMs: 2000 },
		{ zone: null, startMs: 1000, endMs: 2000 },
		{ zone: 'A', startMs: 1000, endMs: 2000 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', sessions: 1 },
	]);
});

test('ignores non-finite timestamps (NaN, Infinity, strings, undefined)', () => {
	const sessions = [
		{ zone: 'A', startMs: NaN, endMs: 2000 },
		{ zone: 'A', startMs: 1000, endMs: Infinity },
		{ zone: 'A', startMs: '1000', endMs: 2000 },
		{ zone: 'A', startMs: 1000, endMs: undefined },
		{ zone: 'A', startMs: 1000, endMs: 2000 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'A', sessions: 1 },
	]);
});

test('sorts by sessions descending, then zone ascending alphabetically for ties', () => {
	const sessions = [
		{ zone: 'Beta', startMs: 1000, endMs: 2000 },
		{ zone: 'Alpha', startMs: 1000, endMs: 2000 },
		{ zone: 'Delta', startMs: 1000, endMs: 2000 },
		{ zone: 'Delta', startMs: 2000, endMs: 3000 },
		{ zone: 'Gamma', startMs: 1000, endMs: 2000 },
		{ zone: 'Gamma', startMs: 2000, endMs: 3000 },
	];
	const result = zoneSessionCounts(sessions);
	assert.deepEqual(result, [
		{ zone: 'Delta', sessions: 2 },
		{ zone: 'Gamma', sessions: 2 },
		{ zone: 'Alpha', sessions: 1 },
		{ zone: 'Beta', sessions: 1 },
	]);
});

test('returns empty array for non-array inputs', () => {
	assert.deepEqual(zoneSessionCounts(null), []);
	assert.deepEqual(zoneSessionCounts(undefined), []);
	assert.deepEqual(zoneSessionCounts({}), []);
	assert.deepEqual(zoneSessionCounts('sessions'), []);
	assert.deepEqual(zoneSessionCounts(123), []);
});

test('does not mutate input sessions array or objects', () => {
	const sessions = [
		{ zone: 'A', startMs: 1000, endMs: 2000 },
		{ zone: 'B', startMs: 1500, endMs: 2500 },
	];
	const clone = JSON.parse(JSON.stringify(sessions));
	zoneSessionCounts(sessions);
	assert.deepEqual(sessions, clone);
});

test('non-object sessions are skipped', () => {
	assert.deepEqual(zoneSessionCounts([null, 0, 'A']), []);
});
