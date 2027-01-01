// Edge branches of src/lib/predict.js (PW-PREDICT-20261216-02): the inputs
// predict.test.js does not reach — non-finite fallbacks, coercions that throw,
// clamp boundaries, and the non-CommonJS loading path.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {
  genHourlyPattern,
  stableVar,
  HOURLY_SLOTS,
  MIN_CHANCE,
  RUSH_WEIGHT,
} = require('../src/lib/predict');

const predictPath = path.join(__dirname, '..', 'src', 'lib', 'predict.js');
const predictSrc = fs.readFileSync(predictPath, 'utf8');

test('exported constants are exact and frozen', () => {
  assert.equal(MIN_CHANCE, 0.05);
  assert.deepEqual([...HOURLY_SLOTS], [8, 10, 12, 14, 16, 18, 20]);
  assert.deepEqual(RUSH_WEIGHT, {
    8: -0.25,
    12: -0.12,
    14: -0.12,
    18: -0.25,
    20: -0.25,
  });
  assert.ok(Object.isFrozen(HOURLY_SLOTS));
  assert.ok(Object.isFrozen(RUSH_WEIGHT));
  assert.equal(RUSH_WEIGHT[10], undefined);
  assert.equal(RUSH_WEIGHT[16], undefined);
  assert.equal(RUSH_WEIGHT[0], undefined);
});

test('missing arguments degrade to availability 0 on street 0', () => {
  assert.deepEqual(genHourlyPattern(), genHourlyPattern(0, 0));
  assert.deepEqual(genHourlyPattern(60), genHourlyPattern(60, 0));
  assert.equal(stableVar(), stableVar(0, 0));
  assert.equal(stableVar(5), stableVar(5, 0));
  assert.ok(Number.isFinite(stableVar()));
});

test('non-finite availability falls back to empty, never to full', () => {
  const expected = genHourlyPattern(0, 2);
  const values = [Infinity, -Infinity, 'Infinity', '-Infinity', NaN];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 2), expected, String(avail));
  }
});

test('unparseable availability values behave like availability 0', () => {
  const expected = genHourlyPattern(0, 4);
  const values = ['abc', '60abc', {}, [60, 70], () => 60];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 4), expected, String(avail));
  }
});

test('availability values that coerce to 0 behave like availability 0', () => {
  const expected = genHourlyPattern(0, 4);
  const values = [null, '', '   ', false, [], undefined];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 4), expected, String(avail));
  }
});

test('numeric availability coercions match the plain number', () => {
  const expected = genHourlyPattern(60, 3);
  const values = ['60', ' 60 ', '60.0', '6e1', '+60', 60n, [60], { valueOf: () => 60 }];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 3), expected, String(avail));
  }
  assert.deepEqual(genHourlyPattern(true, 3), genHourlyPattern(1, 3));
  assert.deepEqual(genHourlyPattern('100', 3), genHourlyPattern(100, 3));
});

test('finite availability above 100 is clamped to the 100 pattern', () => {
  const expected = genHourlyPattern(100, 2);
  const values = [100.0001, 101, 250, 1e9, 1e308, '100.1', '250'];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 2), expected, String(avail));
  }
});

test('finite availability below 0 is clamped to the 0 pattern', () => {
  const expected = genHourlyPattern(0, 2);
  const values = [-0.0001, -1, -50, -1e9, '-1'];
  for (const avail of values) {
    assert.deepEqual(genHourlyPattern(avail, 2), expected, String(avail));
  }
});

test('boundary availability 0 and 100 stay in range for many streets', () => {
  for (let street = 0; street < 30; street++) {
    for (const avail of [0, 100]) {
      const pattern = genHourlyPattern(avail, street);
      assert.equal(pattern.length, HOURLY_SLOTS.length);
      for (const chance of pattern) {
        assert.ok(Number.isFinite(chance));
        assert.ok(chance >= MIN_CHANCE);
        assert.ok(chance <= 1);
      }
    }
  }
});

test('at availability 0 every rush slot sits exactly on the floor', () => {
  for (let street = 0; street < 20; street++) {
    const pattern = genHourlyPattern(0, street);
    for (const hour of [8, 12, 14, 18, 20]) {
      const chance = pattern[HOURLY_SLOTS.indexOf(hour)];
      assert.equal(chance, MIN_CHANCE, `street ${street} hour ${hour}`);
    }
    for (const hour of [10, 16]) {
      const chance = pattern[HOURLY_SLOTS.indexOf(hour)];
      assert.ok(chance >= MIN_CHANCE && chance <= 0.075);
    }
  }
});

test('at availability 100 each slot stays in its rush-adjusted band', () => {
  for (let street = 0; street < 20; street++) {
    const pattern = genHourlyPattern(100, street);
    const at = (hour) => pattern[HOURLY_SLOTS.indexOf(hour)];
    assert.ok(at(8) >= 0.675 && at(8) <= 0.825);
    assert.ok(at(18) >= 0.675 && at(18) <= 0.825);
    assert.ok(at(20) >= 0.675 && at(20) <= 0.825);
    assert.ok(at(12) >= 0.805 && at(12) <= 0.955);
    assert.ok(at(14) >= 0.805 && at(14) <= 0.955);
    assert.ok(at(10) >= 0.925 && at(10) <= 1);
    assert.ok(at(16) >= 0.925 && at(16) <= 1);
  }
});

test('availability 100 reaches chance 1 on some quiet slot', () => {
  let seen = false;
  for (let street = 0; street < 500 && !seen; street++) {
    if (genHourlyPattern(100, street).includes(1)) seen = true;
  }
  assert.ok(seen);
});

test('fractional availability stays between its neighbouring integers', () => {
  const pattern = genHourlyPattern(60.5, 2);
  const low = genHourlyPattern(60, 2);
  const high = genHourlyPattern(61, 2);
  for (let i = 0; i < pattern.length; i++) {
    assert.ok(pattern[i] >= low[i] && pattern[i] <= high[i]);
  }
  assert.deepEqual(genHourlyPattern('60.5', 2), pattern);
});

test('chance never decreases as availability rises from 0 to 100', () => {
  for (const street of [0, 3, 9]) {
    let previous = genHourlyPattern(0, street);
    for (const avail of [1, 25, 50, 75, 99, 100]) {
      const current = genHourlyPattern(avail, street);
      current.forEach((chance, i) => assert.ok(chance >= previous[i]));
      previous = current;
    }
  }
});

test('non-finite street indexes degrade to street 0 in the pattern', () => {
  const expected = genHourlyPattern(60, 0);
  const values = [Infinity, -Infinity, NaN, 'abc', '3x', {}, [3, 4], undefined];
  for (const street of values) {
    assert.deepEqual(genHourlyPattern(60, street), expected, String(street));
  }
});

test('street indexes that coerce to a number match that street', () => {
  assert.deepEqual(genHourlyPattern(60, null), genHourlyPattern(60, 0));
  assert.deepEqual(genHourlyPattern(60, ''), genHourlyPattern(60, 0));
  assert.deepEqual(genHourlyPattern(60, false), genHourlyPattern(60, 0));
  assert.deepEqual(genHourlyPattern(60, []), genHourlyPattern(60, 0));
  assert.deepEqual(genHourlyPattern(60, true), genHourlyPattern(60, 1));
  assert.deepEqual(genHourlyPattern(60, '2'), genHourlyPattern(60, 2));
  assert.deepEqual(genHourlyPattern(60, [2]), genHourlyPattern(60, 2));
  assert.deepEqual(genHourlyPattern(60, 2n), genHourlyPattern(60, 2));
  assert.deepEqual(genHourlyPattern(60, { valueOf: () => 2 }), genHourlyPattern(60, 2));
});

test('stableVar falls back to street 0 for non-finite street indexes', () => {
  const values = [undefined, NaN, Infinity, -Infinity, 'abc', {}];
  for (const hour of HOURLY_SLOTS) {
    const expected = stableVar(0, hour);
    for (const street of values) {
      assert.equal(stableVar(street, hour), expected, String(street));
    }
  }
});

test('stableVar falls back to hour 0 for non-finite hours', () => {
  const values = [undefined, NaN, Infinity, -Infinity, 'abc', {}];
  for (const street of [0, 1, 5]) {
    const expected = stableVar(street, 0);
    for (const hour of values) {
      assert.equal(stableVar(street, hour), expected, String(hour));
    }
  }
});

test('stableVar matches the numeric street and hour after coercion', () => {
  assert.equal(stableVar('3', '8'), stableVar(3, 8));
  assert.equal(stableVar(null, null), stableVar(0, 0));
  assert.equal(stableVar('', ''), stableVar(0, 0));
  assert.equal(stableVar(false, false), stableVar(0, 0));
  assert.equal(stableVar(true, true), stableVar(1, 1));
  assert.equal(stableVar([3], [8]), stableVar(3, 8));
  assert.equal(stableVar(3n, 8n), stableVar(3, 8));
  assert.equal(stableVar(2, true), stableVar(2, 1));
});

test('stableVar stays in band for negative, fractional and huge inputs', () => {
  const streets = [-1, -100, 2.5, 0.1, 1e9, Number.MAX_SAFE_INTEGER];
  const hours = [-5, 8.5, 24, 1e9];
  for (const street of streets) {
    for (const hour of hours) {
      const value = stableVar(street, hour);
      assert.ok(Number.isFinite(value), `${street}/${hour}`);
      assert.ok(Math.abs(value) <= 0.075 + 1e-9, `${street}/${hour}`);
    }
  }
});

test('patterns for negative, fractional and huge streets stay valid', () => {
  for (const street of [-1, -100, 2.5, 1e9]) {
    const pattern = genHourlyPattern(80, street);
    assert.equal(pattern.length, HOURLY_SLOTS.length);
    for (const chance of pattern) {
      assert.ok(Number.isFinite(chance));
      assert.ok(chance >= MIN_CHANCE && chance <= 1);
    }
    assert.deepEqual(pattern, genHourlyPattern(80, street));
  }
});

test('symbol inputs throw TypeError instead of producing NaN', () => {
  const sym = Symbol('input');
  assert.throws(() => genHourlyPattern(sym, 0), TypeError);
  assert.throws(() => genHourlyPattern(60, sym), TypeError);
  assert.throws(() => stableVar(sym, 8), TypeError);
  assert.throws(() => stableVar(1, sym), TypeError);
});

test('a valueOf that throws propagates out of both functions', () => {
  const evil = {};
  evil.valueOf = () => {
    throw new Error('boom');
  };
  assert.throws(() => genHourlyPattern(evil, 0), /boom/);
  assert.throws(() => genHourlyPattern(60, evil), /boom/);
  assert.throws(() => stableVar(evil, 8), /boom/);
  assert.throws(() => stableVar(0, evil), /boom/);
});

test('an object with no primitive conversion throws TypeError', () => {
  assert.throws(() => genHourlyPattern(Object.create(null), 0), TypeError);
  assert.throws(() => stableVar(Object.create(null), 8), TypeError);
});

test('each pattern call returns a fresh array', () => {
  const first = genHourlyPattern(60, 3);
  const second = genHourlyPattern(60, 3);
  assert.notStrictEqual(first, second);
  assert.deepEqual(first, second);
  first[0] = 0;
  first.push(99);
  assert.deepEqual(genHourlyPattern(60, 3), second);
});

test('every chance is rounded to three decimal places', () => {
  for (const avail of [0, 33, 60, 100]) {
    for (const chance of genHourlyPattern(avail, 2.5)) {
      assert.ok(Math.abs(chance * 1000 - Math.round(chance * 1000)) < 1e-9);
    }
  }
});

test('extra arguments are ignored', () => {
  const pattern = genHourlyPattern(60, 3, 'extra', 42);
  assert.deepEqual(pattern, genHourlyPattern(60, 3));
  assert.equal(stableVar(3, 8, 'extra'), stableVar(3, 8));
});

test('loading without a CommonJS module assigns exports to the global', () => {
  const sandbox = {};
  const context = vm.createContext(sandbox);
  new vm.Script(predictSrc, { filename: predictPath }).runInContext(context);
  assert.equal(typeof sandbox.genHourlyPattern, 'function');
  assert.equal(typeof sandbox.stableVar, 'function');
  assert.deepEqual([...sandbox.HOURLY_SLOTS], HOURLY_SLOTS);
  const pattern = sandbox.genHourlyPattern(60, 3);
  assert.deepEqual([...pattern], genHourlyPattern(60, 3));
});

test('loading without globalThis assigns exports to this', () => {
  const sandbox = {};
  const context = vm.createContext(sandbox);
  vm.runInContext('delete globalThis;', context);
  new vm.Script(predictSrc, { filename: predictPath }).runInContext(context);
  assert.equal(typeof sandbox.genHourlyPattern, 'function');
  assert.equal(typeof sandbox.stableVar, 'function');
  const pattern = sandbox.genHourlyPattern(60, 3);
  assert.deepEqual([...pattern], genHourlyPattern(60, 3));
});

test('loading with a falsy module.exports falls back to the global', () => {
  const sandbox = { module: { exports: null } };
  const context = vm.createContext(sandbox);
  new vm.Script(predictSrc, { filename: predictPath }).runInContext(context);
  assert.equal(sandbox.module.exports, null);
  assert.equal(typeof sandbox.genHourlyPattern, 'function');
  const pattern = sandbox.genHourlyPattern(60, 1);
  assert.deepEqual([...pattern], genHourlyPattern(60, 1));
});

test('loading with a CommonJS module populates module.exports only', () => {
  const sandbox = { module: { exports: {} } };
  const context = vm.createContext(sandbox);
  new vm.Script(predictSrc, { filename: predictPath }).runInContext(context);
  assert.equal(typeof sandbox.module.exports.genHourlyPattern, 'function');
  assert.equal(sandbox.genHourlyPattern, undefined);
  const pattern = sandbox.module.exports.genHourlyPattern(60, 1);
  assert.deepEqual([...pattern], genHourlyPattern(60, 1));
});
