'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { levelP75Session } = require('../src/lib/level-p75-session');

test('p75 per level and nearest-rank index', () => {
	// 4 sessions for level A: durations 100, 200, 300, 400
	// n = 4. ceil(0.75 * 4) - 1 = ceil(3) - 1 = 3 - 1 = index 2 -> value 300
	const sessions = [
		{ level: 'A', startMs: 0, endMs: 100 },
		{ level: 'A', startMs: 0, endMs: 200 },
		{ level: 'A', startMs: 0, endMs: 300 },
		{ level: 'A', startMs: 0, endMs: 400 },
	];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, 'A');
	assert.equal(res[0].sessions, 4);
	assert.equal(res[0].p75Ms, 300);
});

test('single session', () => {
	const sessions = [{ level: 'B', startMs: 1000, endMs: 2500 }];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, 'B');
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p75Ms, 1500);
});

test('zero length session', () => {
	const sessions = [{ level: 'C', startMs: 500, endMs: 500 }];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p75Ms, 0);
});

test('end before start ignored', () => {
	const sessions = [
		{ level: 'D', startMs: 1000, endMs: 500 },
		{ level: 'D', startMs: 100, endMs: 200 },
	];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p75Ms, 100);
});

test('missing level ignored', () => {
	const sessions = [
		{ level: '', startMs: 0, endMs: 100 },
		{ startMs: 0, endMs: 200 },
		{ level: null, startMs: 0, endMs: 300 },
		{ level: 'E', startMs: 0, endMs: 400 },
	];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 1);
	assert.equal(res[0].level, 'E');
	assert.equal(res[0].sessions, 1);
	assert.equal(res[0].p75Ms, 400);
});

test('ordering and ties (p75Ms descending, level ascending)', () => {
	const sessions = [
		{ level: 'Z', startMs: 0, endMs: 500 },
		{ level: 'M', startMs: 0, endMs: 500 },
		{ level: 'A', startMs: 0, endMs: 1000 },
	];
	const res = levelP75Session(sessions);
	assert.equal(res.length, 3);
	assert.equal(res[0].level, 'A');
	assert.equal(res[0].p75Ms, 1000);
	assert.equal(res[1].level, 'M');
	assert.equal(res[1].p75Ms, 500);
	assert.equal(res[2].level, 'Z');
	assert.equal(res[2].p75Ms, 500);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(levelP75Session(null), []);
	assert.deepEqual(levelP75Session('abc'), []);
	assert.deepEqual(levelP75Session(123), []);
});

test('inputs not mutated', () => {
	const sessions = [
		{ level: 'B', startMs: 0, endMs: 300 },
		{ level: 'A', startMs: 0, endMs: 100 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	levelP75Session(sessions);
	assert.deepEqual(sessions, copy);
});

test('non-object items, blank levels and non-numeric times are skipped', () => {
	assert.deepEqual(
		levelP75Session([null, 'L1', { level: '   ', startMs: 0, endMs: 10 }, { level: 'L1', startMs: 'x', endMs: 10 }]),
		[],
	);
});
