'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { peakConcurrentSessions } = require('../src/lib/peak-concurrent-sessions');

test('1. no overlap: disjoint sessions return peak 1 and earliest start time', () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ startMs: 300, endMs: 400 },
	];
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(res, { peak: 1, atMs: 100 });
});

test('2. overlapping sessions: concurrent sessions correctly compute peak and atMs', () => {
	const sessions = [
		{ startMs: 100, endMs: 300 },
		{ startMs: 150, endMs: 250 },
		{ startMs: 200, endMs: 350 },
	];
	// At 200ms, all three sessions (100-300, 150-250, 200-350) are active.
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(res, { peak: 3, atMs: 200 });
});

test('3. touching endpoints not overlapping: session ending at T and another starting at T do not overlap', () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ startMs: 200, endMs: 300 },
	];
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(res, { peak: 1, atMs: 100 });
});

test('4. earliest peak time: when peak occurs multiple times, return earliest time', () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ startMs: 100, endMs: 200 },
		{ startMs: 300, endMs: 400 },
		{ startMs: 300, endMs: 400 },
	];
	// Peak is 2, reached at both 100 and 300. Earliest is 100.
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(res, { peak: 2, atMs: 100 });
});

test('5. invalid sessions ignored: malformed or inverted sessions are filtered out', () => {
	const sessions = [
		{ startMs: 200, endMs: 100 }, // invalid: end < start
		{ startMs: 100, endMs: 100 }, // invalid: end === start
		{ startMs: 'abc', endMs: 200 }, // invalid start
		{ startMs: 100, endMs: NaN }, // invalid end
		null,
		'not an object',
		{ startMs: 100, endMs: 200 }, // valid session
	];
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(res, { peak: 1, atMs: 100 });
});

test('6. empty input: returns peak 0 and atMs null', () => {
	assert.deepEqual(peakConcurrentSessions([]), { peak: 0, atMs: null });
});

test('7. non-array input: returns peak 0 and atMs null', () => {
	assert.deepEqual(peakConcurrentSessions(null), { peak: 0, atMs: null });
	assert.deepEqual(peakConcurrentSessions(undefined), { peak: 0, atMs: null });
	assert.deepEqual(peakConcurrentSessions({ startMs: 100, endMs: 200 }), { peak: 0, atMs: null });
	assert.deepEqual(peakConcurrentSessions('sessions'), { peak: 0, atMs: null });
});

test('8. inputs not mutated: input array and session objects are not modified', () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ startMs: 150, endMs: 250 },
	];
	const copy = JSON.parse(JSON.stringify(sessions));
	const res = peakConcurrentSessions(sessions);
	assert.deepEqual(sessions, copy);
	assert.deepEqual(res, { peak: 2, atMs: 150 });
});

test('only unusable sessions give an empty peak', () => {
	assert.deepEqual(
		peakConcurrentSessions([null, { startMs: 5, endMs: 5 }, { startMs: 'x', endMs: 9 }]),
		{ peak: 0, atMs: null },
	);
});
