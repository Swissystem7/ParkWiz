const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cal = require('../src/lib/calibrate');

const CALIBRATE_PATH = path.join(__dirname, '..', 'src', 'lib', 'calibrate.js');
const DEFAULT_NOTE = 'כיול מקומי. כל הערכה שמפיקים ממנו מסומנת heuristic. לא מודל מאומן.';

function validSpot(overrides) {
  return { x: 0.1, y: 0.1, w: 0.2, h: 0.2, ...overrides };
}

function refSpot(ref) {
  return cal.normalizeSpot(validSpot({ emptyRef: ref }), 0);
}

function defaultPackShape() {
  return {
    version: 2,
    kind: 'parkwiz-calibration',
    street: '—',
    savedAt: '',
    heuristic: 'heuristic-occupancy',
    note: DEFAULT_NOTE,
    hasEmpty: false,
    hasNightEmpty: false,
    lighting: '',
    spots: [],
  };
}

test('normalizeSpot returns null for falsy or non-object spots', () => {
  for (const bad of [null, undefined, 0, '', false]) {
    assert.equal(cal.normalizeSpot(bad, 0), null);
  }
  for (const bad of ['spot', 42, true]) {
    assert.equal(cal.normalizeSpot(bad, 0), null);
  }
  assert.equal(
    cal.normalizeSpot(function spotType() {
      return 1;
    }, 0),
    null,
  );
  assert.equal(cal.normalizeSpot([], 0), null);
  assert.equal(cal.normalizeSpot({}, 0), null);
});

test('normalizeSpot drops a spot missing any one dimension', () => {
  assert.equal(cal.normalizeSpot({ y: 0.1, w: 0.2, h: 0.2 }, 0), null);
  assert.equal(cal.normalizeSpot({ x: 0.1, w: 0.2, h: 0.2 }, 0), null);
  assert.equal(cal.normalizeSpot({ x: 0.1, y: 0.1, h: 0.2 }, 0), null);
  assert.equal(cal.normalizeSpot({ x: 0.1, y: 0.1, w: 0.2 }, 0), null);
});

test('normalizeSpot drops zero or negative sizes and non-finite coordinates', () => {
  assert.equal(cal.normalizeSpot(validSpot({ w: 0 }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ w: -1 }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ h: 0 }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ h: -0.5 }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ w: NaN }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ h: 'x' }), 0), null);
  assert.equal(cal.normalizeSpot(validSpot({ y: undefined }), 0), null);
  for (const bad of [NaN, Infinity, 'Infinity', true, {}, []]) {
    assert.equal(cal.normalizeSpot(validSpot({ x: bad }), 0), null);
  }
});

test('normalizeSpot keeps negative origins, tiny sizes, and numeric strings', () => {
  const negative = cal.normalizeSpot({ x: -5, y: -10, w: 1, h: 1 }, 0);
  assert.equal(negative.x, -5);
  assert.equal(negative.y, -10);
  const tiny = cal.normalizeSpot(validSpot({ w: 0.001, h: 0.001 }), 0);
  assert.equal(tiny.w, 0.001);
  assert.equal(tiny.h, 0.001);
  const strings = cal.normalizeSpot({ x: '0.1', y: ' 0.2 ', w: '0.3', h: '0.4' }, 0);
  assert.equal(strings.x, 0.1);
  assert.equal(strings.y, 0.2);
  assert.equal(strings.w, 0.3);
  assert.equal(strings.h, 0.4);
  const large = cal.normalizeSpot(validSpot({ x: 100, y: 200 }), 0);
  assert.equal(large.x, 100);
  assert.equal(large.y, 200);
});

test('normalizeSpot generates ids from the index and stringifies present ids', () => {
  assert.equal(cal.normalizeSpot(validSpot({}), 0).id, 's1');
  assert.equal(cal.normalizeSpot(validSpot({}), 4).id, 's5');
  assert.equal(cal.normalizeSpot(validSpot({ id: null }), 2).id, 's3');
  assert.equal(cal.normalizeSpot(validSpot({ id: undefined }), 0).id, 's1');
  assert.equal(cal.normalizeSpot(validSpot({ id: 0 }), 0).id, '0');
  assert.equal(cal.normalizeSpot(validSpot({ id: 42 }), 0).id, '42');
  assert.equal(cal.normalizeSpot(validSpot({ id: false }), 0).id, 'false');
  assert.equal(cal.normalizeSpot(validSpot({ id: '' }), 0).id, '');
  assert.equal(cal.normalizeSpot(validSpot({})).id, 'sNaN');
});

test('normalizeSpot drops refs that are falsy, non-object, or lack a finite mean', () => {
  for (const badRef of [null, undefined, 0, '', false]) {
    assert.equal(refSpot(badRef).emptyRef, null);
  }
  for (const badRef of ['ref', 42, true, []]) {
    assert.equal(refSpot(badRef).emptyRef, null);
  }
  const noMean = [
    {},
    { mean: null },
    { mean: '' },
    { mean: 'x' },
    { mean: false },
    { mean: NaN },
    { mean: Infinity },
    { median: 10 },
  ];
  for (const badRef of noMean) {
    assert.equal(refSpot(badRef).emptyRef, null);
  }
});

test('normalizeSpot keeps a valid empty ref when the night ref is invalid', () => {
  const spot = cal.normalizeSpot(
    validSpot({ emptyRef: { mean: 120 }, nightRef: { mean: null } }),
    0,
  );
  assert.equal(spot.emptyRef.mean, 120);
  assert.equal(spot.nightRef, null);
});

test('a zero mean is a real ref with zeroed missing stats', () => {
  assert.deepEqual(refSpot({ mean: 0 }).emptyRef, {
    mean: 0, variance: 0, n: 0, median: 0, mad: 0, p10: 0, p90: 0, lighting: '',
  });
});

test('reference stats accept numeric strings and treat blanks as missing', () => {
  const ref = refSpot({ mean: '120', median: '', variance: '4.5', mad: '2', n: '20' }).emptyRef;
  assert.equal(ref.mean, 120);
  assert.equal(ref.median, 120);
  assert.equal(ref.variance, 4.5);
  assert.equal(ref.mad, 2);
  assert.equal(ref.n, 20);
  const blank = refSpot({ mean: 120, variance: '   ', mad: null, n: undefined }).emptyRef;
  assert.equal(blank.variance, 0);
  assert.equal(blank.mad, 0);
  assert.equal(blank.n, 0);
});

test('reference mean and median are kept even when negative', () => {
  const input = { mean: -10, median: -20, variance: 5, mad: 1, n: 3.9, p10: -30, p90: -5 };
  const ref = refSpot(input).emptyRef;
  assert.equal(ref.mean, -10);
  assert.equal(ref.median, -20);
  assert.equal(ref.n, 3);
  assert.equal(ref.p10, -30);
  assert.equal(ref.p90, -5);
});

test('a missing or non-finite median falls back to the mean', () => {
  for (const median of [undefined, null, '', 'x', false, NaN, Infinity]) {
    assert.equal(refSpot({ mean: 77, median }).emptyRef.median, 77);
  }
  assert.equal(refSpot({ mean: 77, median: '0' }).emptyRef.median, 0);
});

test('a percentile pair with only p10 present collapses to the median', () => {
  for (const p90 of [undefined, null, '', 'x', NaN, Infinity]) {
    const ref = refSpot({ mean: 50, median: 40, p10: 10, p90 }).emptyRef;
    assert.equal(ref.p10, 40);
    assert.equal(ref.p90, 40);
  }
});

test('a percentile pair with only p90 present collapses to the median', () => {
  const ref = refSpot({ mean: 50, median: 40, p90: 90 }).emptyRef;
  assert.equal(ref.p10, 40);
  assert.equal(ref.p90, 40);
});

test('zero and equal percentile pairs are present pairs, not missing ones', () => {
  const zero = refSpot({ mean: 50, median: 40, p10: 0, p90: 0 }).emptyRef;
  assert.equal(zero.p10, 0);
  assert.equal(zero.p90, 0);
  const equal = refSpot({ mean: 50, median: 40, p10: 30, p90: 30 }).emptyRef;
  assert.equal(equal.p10, 30);
  assert.equal(equal.p90, 30);
  const strings = refSpot({ mean: 50, median: 40, p10: '10', p90: '90' }).emptyRef;
  assert.equal(strings.p10, 10);
  assert.equal(strings.p90, 90);
});

test('reference lighting is stringified when present and empty when nullish', () => {
  const cases = [
    ['night', 'night'],
    ['', ''],
    [null, ''],
    [undefined, ''],
    [0, '0'],
    [false, 'false'],
    [123, '123'],
  ];
  for (const [lighting, expected] of cases) {
    assert.equal(refSpot({ mean: 10, lighting }).emptyRef.lighting, expected);
  }
});

test('emptyPack defaults the street and returns the full empty shape', () => {
  assert.deepEqual(cal.emptyPack(), defaultPackShape());
  for (const street of ['', null, undefined, 0, false]) {
    assert.equal(cal.emptyPack(street).street, '—');
  }
  assert.equal(cal.emptyPack('הרצל').street, 'הרצל');
  assert.equal(cal.emptyPack(123).street, 123);
  assert.equal(cal.emptyPack('0').street, '0');
});

test('emptyPack returns a fresh spots array on every call', () => {
  const pack = cal.emptyPack('הרצל');
  pack.spots.push({ id: 'extra' });
  assert.deepEqual(cal.emptyPack('הרצל').spots, []);
});

test('normalizePack returns null for truthy non-object input', () => {
  for (const bad of ['pack', 42, true]) {
    assert.equal(cal.normalizePack(bad), null);
  }
  assert.equal(
    cal.normalizePack(function packType() {
      return 1;
    }),
    null,
  );
});

test('normalizePack treats an array or empty object as an empty pack', () => {
  assert.deepEqual(cal.normalizePack([]), defaultPackShape());
  assert.deepEqual(cal.normalizePack({}), defaultPackShape());
});

test('normalizePack stringifies a present street and defaults a nullish one', () => {
  const cases = [
    [0, '0'],
    [false, 'false'],
    ['', ''],
    [123, '123'],
    [null, '—'],
    [undefined, '—'],
  ];
  for (const [street, expected] of cases) {
    assert.equal(cal.normalizePack({ street }).street, expected);
  }
});

test('normalizePack stringifies savedAt and note when present', () => {
  const savedAtCases = [
    [0, '0'],
    [false, 'false'],
    [123, '123'],
    [null, ''],
    [undefined, ''],
    ['', ''],
  ];
  for (const [savedAt, expected] of savedAtCases) {
    assert.equal(cal.normalizePack({ savedAt }).savedAt, expected);
  }
  const noteCases = [
    [0, '0'],
    [false, 'false'],
    ['', ''],
    [123, '123'],
    [null, DEFAULT_NOTE],
    [undefined, DEFAULT_NOTE],
  ];
  for (const [note, expected] of noteCases) {
    assert.equal(cal.normalizePack({ note }).note, expected);
  }
});

test('normalizePack stringifies pack lighting when present', () => {
  const cases = [
    ['night', 'night'],
    [0, '0'],
    [false, 'false'],
    [null, ''],
    [undefined, ''],
    ['', ''],
  ];
  for (const [lighting, expected] of cases) {
    assert.equal(cal.normalizePack({ lighting }).lighting, expected);
  }
});

test('normalizePack forces version and kind and trusts the has flags as given', () => {
  const pack = cal.normalizePack({
    version: 99,
    kind: 'other',
    heuristic: 'other',
    hasEmpty: 1,
    hasNightEmpty: 'yes',
    spots: [],
  });
  assert.equal(pack.version, 2);
  assert.equal(pack.kind, 'parkwiz-calibration');
  assert.equal(pack.heuristic, 'heuristic-occupancy');
  assert.equal(pack.hasEmpty, true);
  assert.equal(pack.hasNightEmpty, true);
  assert.deepEqual(pack.spots, []);
});

test('normalizePack coerces has flags by truthiness', () => {
  for (const value of [1, 'x', [], {}]) {
    const pack = cal.normalizePack({ hasEmpty: value, hasNightEmpty: value });
    assert.equal(pack.hasEmpty, true);
    assert.equal(pack.hasNightEmpty, true);
  }
  for (const value of [0, '', null, undefined, false]) {
    const pack = cal.normalizePack({ hasEmpty: value, hasNightEmpty: value });
    assert.equal(pack.hasEmpty, false);
    assert.equal(pack.hasNightEmpty, false);
  }
});

test('normalizePack replaces a non-array spots value with an empty list', () => {
  for (const spots of ['x', {}, 42, null, undefined, true]) {
    assert.deepEqual(cal.normalizePack({ spots }).spots, []);
  }
  assert.deepEqual(cal.normalizePack({}).spots, []);
});

test('normalizePack keeps only valid spots and generates ids from original indexes', () => {
  const pack = cal.normalizePack({
    spots: [
      null,
      'x',
      { x: 'bad', y: 0, w: 1, h: 1 },
      [],
      { id: 'keep', x: 0, y: 0, w: 1, h: 1 },
      { x: 0.5, y: 0.5, w: 0.1, h: 0.1 },
    ],
  });
  assert.equal(pack.spots.length, 2);
  assert.equal(pack.spots[0].id, 'keep');
  assert.equal(pack.spots[1].id, 's6');
});

test('buildPack returns a stamped empty pack when input is missing or falsy', () => {
  for (const input of [undefined, null, false, 0, '']) {
    const pack = cal.buildPack(input);
    assert.equal(pack.street, '—');
    assert.deepEqual(pack.spots, []);
    assert.equal(pack.hasEmpty, false);
    assert.equal(pack.hasNightEmpty, false);
    assert.equal(pack.kind, 'parkwiz-calibration');
    assert.match(pack.savedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  }
  assert.equal(cal.buildPack().street, '—');
  assert.match(cal.buildPack().savedAt, /^\d{4}-\d{2}-\d{2}T/);
});

test('buildPack stamps the current time when savedAt is missing or null', () => {
  for (const input of [{}, { savedAt: null }, { savedAt: undefined }]) {
    assert.match(cal.buildPack(input).savedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  }
});

test('buildPack preserves an explicit empty street and stringifies other values', () => {
  assert.equal(cal.buildPack({ street: '' }).street, '');
  assert.equal(cal.buildPack({ street: null }).street, '—');
  assert.equal(cal.buildPack({ street: 0 }).street, '0');
  assert.equal(cal.buildPack({ street: 123 }).street, '123');
  assert.equal(cal.buildPack({}).street, '—');
});

test('buildPack stringifies a present savedAt including zero and false', () => {
  assert.equal(cal.buildPack({ savedAt: 0 }).savedAt, '0');
  assert.equal(cal.buildPack({ savedAt: false }).savedAt, 'false');
  assert.equal(cal.buildPack({ savedAt: '   ' }).savedAt, '   ');
  assert.equal(cal.buildPack({ savedAt: 123 }).savedAt, '123');
});

test('buildPack derives hasNightEmpty from a night ref alone', () => {
  const pack = cal.buildPack({
    spots: [validSpot({ nightRef: { mean: 30 } })],
  });
  assert.equal(pack.hasEmpty, false);
  assert.equal(pack.hasNightEmpty, true);
  assert.equal(cal.isReady(pack), false);
});

test('buildPack derives both flags when both refs are present', () => {
  const pack = cal.buildPack({
    spots: [validSpot({ emptyRef: { mean: 120 }, nightRef: { mean: 30 } })],
  });
  assert.equal(pack.hasEmpty, true);
  assert.equal(pack.hasNightEmpty, true);
  assert.equal(cal.isReady(pack), true);
});

test('buildPack ignores incoming has flags and recomputes them from spots', () => {
  const bare = cal.buildPack({
    hasEmpty: true,
    hasNightEmpty: true,
    spots: [validSpot({})],
  });
  assert.equal(bare.hasEmpty, false);
  assert.equal(bare.hasNightEmpty, false);
  const ready = cal.buildPack({
    hasEmpty: false,
    hasNightEmpty: false,
    spots: [validSpot({}), validSpot({ id: 's2', emptyRef: { mean: 120 } })],
  });
  assert.equal(ready.hasEmpty, true);
  assert.equal(ready.hasNightEmpty, false);
});

test('buildPack leaves both flags false when refs have no finite mean', () => {
  const pack = cal.buildPack({
    spots: [validSpot({ emptyRef: { mean: '' }, nightRef: { mean: null } })],
  });
  assert.equal(pack.hasEmpty, false);
  assert.equal(pack.hasNightEmpty, false);
  assert.deepEqual(cal.buildPack({ spots: 'x' }).spots, []);
});

test('remainingSteps treats a missing pack as an empty pack', () => {
  for (const pack of [null, undefined, false, 0, '']) {
    assert.deepEqual(cal.remainingSteps(pack), ['spots', 'empty']);
    assert.equal(cal.isReady(pack), false);
  }
  assert.deepEqual(cal.remainingSteps(), ['spots', 'empty']);
  assert.equal(cal.isReady(), false);
});

test('remainingSteps lists only the steps that are still missing', () => {
  assert.deepEqual(cal.remainingSteps({ spots: [{}], hasEmpty: true }), []);
  assert.equal(cal.isReady({ spots: [{}], hasEmpty: true }), true);
  assert.deepEqual(cal.remainingSteps({ spots: [], hasEmpty: true }), ['spots']);
  assert.deepEqual(cal.remainingSteps({ spots: [{}], hasEmpty: false }), ['empty']);
  assert.deepEqual(cal.remainingSteps({ spots: [{}], hasEmpty: 1 }), []);
  assert.deepEqual(cal.remainingSteps({ spots: [{}], hasEmpty: '' }), ['empty']);
  assert.deepEqual(cal.remainingSteps({ spots: 'ab', hasEmpty: true }), []);
});

test('remainingSteps throws when a present pack has no spots list', () => {
  for (const pack of [{}, { hasEmpty: true }, { spots: null, hasEmpty: true }]) {
    assert.throws(() => cal.remainingSteps(pack), TypeError);
  }
  assert.throws(() => cal.isReady({}), TypeError);
});

test('formatClock coerces nullish and boolean input through Number', () => {
  assert.equal(cal.formatClock(0), '00:00');
  assert.equal(cal.formatClock(null), '00:00');
  assert.equal(cal.formatClock(''), '00:00');
  assert.equal(cal.formatClock('   '), '00:00');
  assert.equal(cal.formatClock(false), '00:00');
  assert.equal(cal.formatClock(true), '00:00');
  assert.equal(cal.formatClock([]), '00:00');
});

test('formatClock floors partial seconds and pads minutes without truncating', () => {
  assert.equal(cal.formatClock(499), '00:00');
  assert.equal(cal.formatClock(999), '00:00');
  assert.equal(cal.formatClock(1000), '00:01');
  assert.equal(cal.formatClock(1500), '00:01');
  assert.equal(cal.formatClock(59999), '00:59');
  assert.equal(cal.formatClock(60000), '01:00');
  assert.equal(cal.formatClock(61999), '01:01');
  assert.equal(cal.formatClock(119999), '01:59');
  assert.equal(cal.formatClock(120000), '02:00');
  assert.equal(cal.formatClock(125999), '02:05');
  assert.equal(cal.formatClock(126000), '02:06');
  assert.equal(cal.formatClock(3599999), '59:59');
  assert.equal(cal.formatClock(3600000), '60:00');
  assert.equal(cal.formatClock(6000000), '100:00');
  assert.equal(cal.formatClock(-60000), '00:00');
  assert.equal(cal.formatClock('125000'), '02:05');
  assert.equal(cal.formatClock(' 125000 '), '02:05');
});

test('formatClock returns null for non-finite input', () => {
  for (const bad of [undefined, NaN, Infinity, -Infinity, 'abc', 'Infinity', {}]) {
    assert.strictEqual(cal.formatClock(bad), null);
  }
});

test('underTarget compares coerced values at the exact target boundary', () => {
  assert.equal(cal.underTarget(179999), true);
  assert.equal(cal.underTarget(180001), false);
  assert.equal(cal.underTarget('180000'), true);
  assert.equal(cal.underTarget('180001'), false);
  assert.equal(cal.underTarget(' 179000 '), true);
  assert.equal(cal.underTarget(-0), true);
});

test('underTarget treats zero-valued coercions as a timed zero', () => {
  assert.equal(cal.underTarget('0'), true);
  assert.equal(cal.underTarget('   '), true);
  assert.equal(cal.underTarget(false), true);
  assert.equal(cal.underTarget(true), true);
  assert.equal(cal.underTarget([]), true);
  assert.equal(cal.underTarget({}), false);
});

test('steps are the frozen four-step wizard shape', () => {
  assert.equal(Object.isFrozen(cal.STEPS), true);
  assert.deepEqual(cal.STEPS, [
    { id: 'image', label: 'תמונת snapshot', seconds: 40 },
    { id: 'spots', label: 'סימון מלבנים', seconds: 70 },
    { id: 'empty', label: 'פריים ייחוס ריק', seconds: 40 },
    { id: 'check', label: 'בדיקה ושמירה', seconds: 30 },
  ]);
});

function loadBrowserStyle(sandbox) {
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(CALIBRATE_PATH, 'utf8'), sandbox, {
    filename: CALIBRATE_PATH,
  });
}

test('loads browser-style when no CommonJS module is present', () => {
  const sandbox = {};
  loadBrowserStyle(sandbox);
  assert.equal(sandbox.ParkWizCalibrate.TARGET_SEC, 180);
  assert.equal(sandbox.ParkWizCalibrate.formatClock(60000), '01:00');
});

test('loads when a module object exists without exports', () => {
  const sandbox = { module: {} };
  loadBrowserStyle(sandbox);
  assert.equal(sandbox.module.exports, undefined);
  assert.equal(typeof sandbox.ParkWizCalibrate.buildPack, 'function');
});

test('loads browser-style when globalThis is absent', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext('delete globalThis.globalThis;', sandbox);
  vm.runInContext(fs.readFileSync(CALIBRATE_PATH, 'utf8'), sandbox, {
    filename: CALIBRATE_PATH,
  });
  assert.equal(sandbox.ParkWizCalibrate.TARGET_SEC, 180);
  assert.equal(sandbox.ParkWizCalibrate.underTarget(1000), true);
});
