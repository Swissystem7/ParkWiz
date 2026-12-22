'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spotFreeShare } = require('../src/lib/spot-free-share');

test('free share per spot', () => {
	const samples = [
		{ spotId: 'A1', occupied: true },
		{ spotId: 'A1', occupied: false },
		{ spotId: 'B1', occupied: false },
		{ spotId: 'B1', occupied: false },
	];
	const res = spotFreeShare(samples);
	assert.deepEqual(res, [
		{ spotId: 'A1', samples: 2, freeShare: 0.5 },
		{ spotId: 'B1', samples: 2, freeShare: 1.0 },
	]);
});

test('rounding free share to 3 decimals', () => {
	const samples = [
		{ spotId: 'A1', occupied: false },
		{ spotId: 'A1', occupied: true },
		{ spotId: 'A1', occupied: true },
	];
	const res = spotFreeShare(samples);
	assert.strictEqual(res[0].freeShare, 0.333);
});

test('always free spot', () => {
	const samples = [
		{ spotId: 'C1', occupied: false },
		{ spotId: 'C1', occupied: false },
	];
	const res = spotFreeShare(samples);
	assert.deepEqual(res, [
		{ spotId: 'C1', samples: 2, freeShare: 1.0 },
	]);
});

test('always occupied spot', () => {
	const samples = [
		{ spotId: 'D1', occupied: true },
		{ spotId: 'D1', occupied: true },
	];
	const res = spotFreeShare(samples);
	assert.deepEqual(res, [
		{ spotId: 'D1', samples: 2, freeShare: 0.0 },
	]);
});

test('malformed samples ignored', () => {
	const samples = [
		null,
		undefined,
		'string',
		{ spotId: '', occupied: false },
		{ spotId: '   ', occupied: true },
		{ spotId: 'A1' }, // occupied missing / not boolean
		{ spotId: 'A1', occupied: 'true' },
		{ spotId: 'A1', occupied: false },
	];
	const res = spotFreeShare(samples);
	assert.deepEqual(res, [
		{ spotId: 'A1', samples: 1, freeShare: 1.0 },
	]);
});

test('spots sorted ascending by spotId', () => {
	const samples = [
		{ spotId: 'Z9', occupied: false },
		{ spotId: 'A1', occupied: false },
		{ spotId: 'M5', occupied: true },
	];
	const res = spotFreeShare(samples);
	assert.deepEqual(res.map((r) => r.spotId), ['A1', 'M5', 'Z9']);
});

test('non-array input returns empty array', () => {
	assert.deepEqual(spotFreeShare(null), []);
	assert.deepEqual(spotFreeShare(undefined), []);
	assert.deepEqual(spotFreeShare({}), []);
	assert.deepEqual(spotFreeShare('string'), []);
});

test('inputs not mutated', () => {
	const samples = [
		{ spotId: 'A1', occupied: true },
		{ spotId: 'B1', occupied: false },
	];
	const clone = JSON.parse(JSON.stringify(samples));
	spotFreeShare(samples);
	assert.deepEqual(samples, clone);
});
