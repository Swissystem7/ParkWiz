const test = require('node:test');
const assert = require('node:assert/strict');
const {
  overstayMinutes,
  findOverstays,
  overstayLevel,
} = require('../src/lib/overstay-detect');

const NOW = 1_000_000_000_000;
const MIN = 60 * 1000;

test('overstayMinutes returns 0 when stay is under the limit', () => {
  assert.equal(overstayMinutes(NOW - 4 * MIN, NOW, 5), 0);
  assert.equal(overstayMinutes(NOW, NOW, 30), 0);
});

test('overstayMinutes returns 0 when stay is exactly at the limit', () => {
  assert.equal(overstayMinutes(NOW - 5 * MIN, NOW, 5), 0);
});

test('overstayMinutes returns whole minutes when stay is over the limit', () => {
  assert.equal(overstayMinutes(NOW - 12 * MIN, NOW, 5), 7);
});

test('overstayMinutes rounds down partial minutes beyond the limit', () => {
  assert.equal(overstayMinutes(NOW - (5 * MIN + 59 * 1000), NOW, 5), 0);
  assert.equal(overstayMinutes(NOW - (6 * MIN + 59 * 1000), NOW, 5), 1);
  assert.equal(overstayMinutes(NOW - (10 * MIN + 30 * 1000), NOW, 5), 5);
});

test('overstayMinutes returns null for invalid inputs', () => {
  assert.equal(overstayMinutes(Number.NaN, NOW, 5), null);
  assert.equal(overstayMinutes(NOW, Number.POSITIVE_INFINITY, 5), null);
  assert.equal(overstayMinutes(NOW, NOW, Number.NaN), null);
  assert.equal(overstayMinutes(NOW + 1000, NOW, 5), null);
  assert.equal(overstayMinutes(NOW, NOW, 0), null);
  assert.equal(overstayMinutes(NOW, NOW, -10), null);
  assert.equal(overstayMinutes('1000', NOW, 5), null);
});

test('findOverstays filters strictly over-limit sessions and sorts descending', () => {
  const sessions = [
    { spotId: 'B', enteredMs: NOW - 20 * MIN },
    { spotId: 'A', enteredMs: NOW - 25 * MIN },
    { spotId: 'C', enteredMs: NOW - 5 * MIN },
    { spotId: 'D', enteredMs: NOW - 30 * MIN },
    { spotId: 'E', enteredMs: NOW - (5 * MIN + 45 * 1000) },
  ];
  assert.deepEqual(findOverstays(sessions, NOW, 5), [
    { spotId: 'D', overMinutes: 25 },
    { spotId: 'A', overMinutes: 20 },
    { spotId: 'B', overMinutes: 15 },
  ]);
});

test('findOverstays breaks ties by spotId ascending', () => {
  const sessions = [
    { spotId: 'C-2', enteredMs: NOW - 21 * MIN },
    { spotId: 'A-1', enteredMs: NOW - 21 * MIN },
    { spotId: 'B-3', enteredMs: NOW - 21 * MIN },
  ];
  assert.deepEqual(findOverstays(sessions, NOW, 5), [
    { spotId: 'A-1', overMinutes: 16 },
    { spotId: 'B-3', overMinutes: 16 },
    { spotId: 'C-2', overMinutes: 16 },
  ]);
});

test('findOverstays skips malformed sessions and handles non-array input', () => {
  const sessions = [
    null,
    undefined,
    42,
    'bad',
    { spotId: 'MISSING_TS' },
    { spotId: '', enteredMs: NOW - 20 * MIN },
    { spotId: 'NAN_TS', enteredMs: Number.NaN },
    { spotId: 'FUTURE', enteredMs: NOW + 5 * MIN },
    { spotId: 'VALID', enteredMs: NOW - 15 * MIN },
  ];
  assert.deepEqual(findOverstays(sessions, NOW, 5), [
    { spotId: 'VALID', overMinutes: 10 },
  ]);
  assert.deepEqual(findOverstays(null, NOW, 5), []);
  assert.deepEqual(findOverstays(undefined, NOW, 5), []);
  assert.deepEqual(findOverstays('not-an-array', NOW, 5), []);
});

test('overstayLevel classifies ok, warn, and violation bands and boundaries', () => {
  assert.equal(overstayLevel(0), 'ok');
  assert.equal(overstayLevel(1), 'warn');
  assert.equal(overstayLevel(8), 'warn');
  assert.equal(overstayLevel(15), 'warn');
  assert.equal(overstayLevel(16), 'violation');
  assert.equal(overstayLevel(120), 'violation');
});

test('overstayLevel returns unknown for null and invalid values', () => {
  assert.equal(overstayLevel(null), 'unknown');
  assert.equal(overstayLevel(undefined), 'unknown');
  assert.equal(overstayLevel(-1), 'unknown');
  assert.equal(overstayLevel(Number.NaN), 'unknown');
  assert.equal(overstayLevel(Number.POSITIVE_INFINITY), 'unknown');
  assert.equal(overstayLevel('5'), 'unknown');
});

test('findOverstays keeps duplicate sessions of the same spot side by side', () => {
  const sessions = [
    { spotId: 'B', enteredMs: NOW - 15 * MIN },
    { spotId: 'A', enteredMs: NOW - 15 * MIN },
    { spotId: 'A', enteredMs: NOW - 15 * MIN },
  ];
  assert.deepEqual(findOverstays(sessions, NOW, 5), [
    { spotId: 'A', overMinutes: 10 },
    { spotId: 'A', overMinutes: 10 },
    { spotId: 'B', overMinutes: 10 },
  ]);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/overstay-detect");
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
