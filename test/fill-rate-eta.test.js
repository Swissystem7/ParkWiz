const test = require('node:test');
const assert = require('node:assert/strict');
const { fillRatePerMinute, minutesToFull, fillTrend } = require('../src/lib/fill-rate-eta');

test('fillRatePerMinute computes positive rate and rounds to 3 decimals', () => {
  const linear = [
    { tMs: 0, occupied: 10 },
    { tMs: 60_000, occupied: 20 },
    { tMs: 120_000, occupied: 30 },
  ];
  assert.equal(fillRatePerMinute(linear), 10);

  const fractional = [
    { tMs: 0, occupied: 10 },
    { tMs: 180_000, occupied: 11 },
  ];
  assert.equal(fillRatePerMinute(fractional), 0.333);
});

test('fillRatePerMinute computes negative rate for draining lot', () => {
  const samples = [
    { tMs: 0, occupied: 40 },
    { tMs: 120_000, occupied: 30 },
  ];
  assert.equal(fillRatePerMinute(samples), -5);
});

test('fillRatePerMinute orders unsorted samples by tMs without mutating input', () => {
  const samples = [
    { tMs: 120_000, occupied: 5 },
    { tMs: 0, occupied: 15 },
    { tMs: 60_000, occupied: 10 },
  ];
  const originalOrder = samples.map((s) => s.tMs);
  assert.equal(fillRatePerMinute(samples), -5);
  assert.deepEqual(
    samples.map((s) => s.tMs),
    originalOrder
  );
});

test('fillRatePerMinute skips malformed samples', () => {
  const samples = [
    null,
    { tMs: 0, occupied: 0 },
    { tMs: null, occupied: 10 },
    { tMs: 30_000, occupied: 'bad' },
    { tMs: Number.NaN, occupied: 5 },
    { tMs: 45_000, occupied: Number.POSITIVE_INFINITY },
    { tMs: 60_000, occupied: 20 },
  ];
  assert.equal(fillRatePerMinute(samples), 20);
});

test('fillRatePerMinute returns null with fewer than 2 valid samples or invalid input', () => {
  assert.equal(fillRatePerMinute(null), null);
  assert.equal(fillRatePerMinute(undefined), null);
  assert.equal(fillRatePerMinute([]), null);
  assert.equal(fillRatePerMinute([{ tMs: 0, occupied: 5 }]), null);
  assert.equal(fillRatePerMinute([{ tMs: 0, occupied: 5 }, { tMs: 'bad', occupied: 8 }]), null);
});

test('fillRatePerMinute returns null when elapsed time is zero', () => {
  const samples = [
    { tMs: 1000, occupied: 5 },
    { tMs: 1000, occupied: 10 },
  ];
  assert.equal(fillRatePerMinute(samples), null);
});

test('minutesToFull rounds fractional minutes up to a whole number', () => {
  const samples = [
    { tMs: 0, occupied: 0 },
    { tMs: 60_000, occupied: 3 },
  ];
  // 7 remaining spots at 3 spots/min = 2.333... min -> ceil = 3
  assert.equal(minutesToFull(samples, 10), 3);
  // 6 remaining spots at 3 spots/min = exact 2 min
  assert.equal(minutesToFull(samples, 9), 2);
});

test('minutesToFull returns 0 when already at or above capacity', () => {
  const fillingOver = [
    { tMs: 0, occupied: 10 },
    { tMs: 60_000, occupied: 12 },
  ];
  assert.equal(minutesToFull(fillingOver, 10), 0);
  assert.equal(minutesToFull(fillingOver, 12), 0);

  const steadyFull = [
    { tMs: 0, occupied: 50 },
    { tMs: 60_000, occupied: 50 },
  ];
  assert.equal(minutesToFull(steadyFull, 50), 0);
});

test('minutesToFull returns null for non-positive rate', () => {
  const steady = [
    { tMs: 0, occupied: 10 },
    { tMs: 60_000, occupied: 10 },
  ];
  assert.equal(minutesToFull(steady, 20), null);

  const draining = [
    { tMs: 0, occupied: 15 },
    { tMs: 60_000, occupied: 10 },
  ];
  assert.equal(minutesToFull(draining, 20), null);
});

test('minutesToFull returns null for invalid capacity', () => {
  const samples = [
    { tMs: 0, occupied: 0 },
    { tMs: 60_000, occupied: 5 },
  ];
  assert.equal(minutesToFull(samples, -5), null);
  assert.equal(minutesToFull(samples, 0), null);
  assert.equal(minutesToFull(samples, 10.5), null);
  assert.equal(minutesToFull(samples, Number.NaN), null);
  assert.equal(minutesToFull(samples, Number.POSITIVE_INFINITY), null);
  assert.equal(minutesToFull(samples, '10'), null);
});

test('minutesToFull returns null for invalid sample input', () => {
  assert.equal(minutesToFull(null, 20), null);
  assert.equal(minutesToFull([{ tMs: 0, occupied: 5 }], 20), null);
  assert.equal(
    minutesToFull(
      [
        { tMs: 1000, occupied: 5 },
        { tMs: 1000, occupied: 10 },
      ],
      20
    ),
    null
  );
});

test('fillTrend classifies filling, draining, steady, boundaries, and unknown', () => {
  assert.equal(fillTrend(0.2), 'filling');
  assert.equal(fillTrend(0.101), 'filling');
  assert.equal(fillTrend(0.1), 'steady');
  assert.equal(fillTrend(0), 'steady');
  assert.equal(fillTrend(-0.1), 'steady');
  assert.equal(fillTrend(-0.101), 'draining');
  assert.equal(fillTrend(-0.2), 'draining');
  assert.equal(fillTrend(null), 'unknown');
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/fill-rate-eta");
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
