const test = require('node:test');
const assert = require('node:assert/strict');
const { noShowRate, penaltyTier, penaltyAmount } = require('../src/lib/noshow-penalty');

test('noShowRate computes rate, counted, and noShows for mixed statuses', () => {
  const reservations = [
    { status: 'used' },
    { status: 'noshow' },
    { status: 'used' },
    { status: 'noshow' },
  ];
  assert.deepEqual(noShowRate(reservations), { rate: 0.5, counted: 4, noShows: 2 });
});

test('noShowRate ignores cancelled, unknown, and malformed entries', () => {
  const reservations = [
    { status: 'used' },
    { status: 'cancelled' },
    { status: 'noshow' },
    { status: 'unknown' },
    null,
    {},
  ];
  assert.deepEqual(noShowRate(reservations), { rate: 0.5, counted: 2, noShows: 1 });
});

test('noShowRate returns empty result for empty or all-cancelled arrays', () => {
  assert.deepEqual(noShowRate([]), { rate: 0, counted: 0, noShows: 0 });
  assert.deepEqual(noShowRate([{ status: 'cancelled' }]), { rate: 0, counted: 0, noShows: 0 });
});

test('noShowRate returns empty result for non-array input', () => {
  assert.deepEqual(noShowRate(null), { rate: 0, counted: 0, noShows: 0 });
  assert.deepEqual(noShowRate(undefined), { rate: 0, counted: 0, noShows: 0 });
  assert.deepEqual(noShowRate('noshow'), { rate: 0, counted: 0, noShows: 0 });
  assert.deepEqual(noShowRate({}), { rate: 0, counted: 0, noShows: 0 });
});

test('noShowRate rounds rate to 3 decimals', () => {
  const oneThird = [{ status: 'used' }, { status: 'used' }, { status: 'noshow' }];
  assert.deepEqual(noShowRate(oneThird), { rate: 0.333, counted: 3, noShows: 1 });

  const twoThirds = [{ status: 'noshow' }, { status: 'used' }, { status: 'noshow' }];
  assert.deepEqual(noShowRate(twoThirds), { rate: 0.667, counted: 3, noShows: 2 });
});

test('penaltyTier maps every tier and boundary (0, 1, 2, 3, 4+)', () => {
  assert.equal(penaltyTier(0), 'none');
  assert.equal(penaltyTier(1), 'warning');
  assert.equal(penaltyTier(2), 'fee');
  assert.equal(penaltyTier(3), 'fee');
  assert.equal(penaltyTier(4), 'suspended');
  assert.equal(penaltyTier(10), 'suspended');
});

test('penaltyTier returns none for invalid or negative counts', () => {
  assert.equal(penaltyTier(-1), 'none');
  assert.equal(penaltyTier(Number.NaN), 'none');
  assert.equal(penaltyTier(Number.POSITIVE_INFINITY), 'none');
  assert.equal(penaltyTier(1.5), 'none');
  assert.equal(penaltyTier('2'), 'none');
  assert.equal(penaltyTier(null), 'none');
  assert.equal(penaltyTier(undefined), 'none');
});

test('penaltyAmount computes rounded fee for fee tier counts', () => {
  assert.equal(penaltyAmount(2, 12.345), 24.69);
  assert.equal(penaltyAmount(3, 10.125), 30.38);
  assert.equal(penaltyAmount(2, 0), 0);
});

test('penaltyAmount returns 0 for non-fee tiers and invalid counts', () => {
  assert.equal(penaltyAmount(0, 15), 0);
  assert.equal(penaltyAmount(1, 15), 0);
  assert.equal(penaltyAmount(4, 15), 0);
  assert.equal(penaltyAmount(-2, 15), 0);
  assert.equal(penaltyAmount(Number.NaN, 15), 0);
});

test('penaltyAmount returns 0 for invalid or negative baseFee', () => {
  assert.equal(penaltyAmount(2, -5), 0);
  assert.equal(penaltyAmount(2, Number.NaN), 0);
  assert.equal(penaltyAmount(2, Number.POSITIVE_INFINITY), 0);
  assert.equal(penaltyAmount(2, '10'), 0);
  assert.equal(penaltyAmount(2, null), 0);
  assert.equal(penaltyAmount(2, undefined), 0);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/noshow-penalty");
	const before = new Set(Object.getOwnPropertyNames(globalThis));
	const m = new Module(file, module);
	m.filename = file;
	m.paths = Module._nodeModulePaths(path.dirname(file));
	m.exports = null;
	m._compile(fs.readFileSync(file, "utf8"), file);
	const added = Object.getOwnPropertyNames(globalThis).filter((k) => !before.has(k));
	try {
		assert.ok(added.length > 0);
	} finally {
		for (const k of added) delete globalThis[k];
	}
});
