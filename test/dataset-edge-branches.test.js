const test = require('node:test');
const assert = require('node:assert/strict');
const ds = require('../src/lib/dataset');

const PATCH_BYTES = ds.PATCH_W * ds.PATCH_H * 4;

function px(data, x, y) {
  const i = (y * ds.PATCH_W + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}

function assertPixelIn(data, x, y, ranges) {
  const p = px(data, x, y);
  ranges.forEach((range, c) => {
    assert.ok(
      p[c] >= range[0] && p[c] <= range[1],
      'channel ' + c + ' at ' + x + ',' + y + ' is ' + p[c],
    );
  });
}

function assertAlphaOpaque(data) {
  for (let i = 3; i < data.length; i += 4) {
    assert.equal(data[i], 255);
  }
}

function assertAllRgb(data, value) {
  for (let i = 0; i < data.length; i += 4) {
    assert.equal(data[i], value);
    assert.equal(data[i + 1], value);
    assert.equal(data[i + 2], value);
    assert.equal(data[i + 3], 255);
  }
}

function byId(list, id) {
  return list.find((s) => s.id === id);
}

function withSpot(spot, overrides) {
  return {
    id: 'single',
    lighting: 'day',
    lightingLabel: 'day',
    note: '',
    spots: [spot],
    ...(overrides || {}),
  };
}

test('makePatch defaults: omitted, null and empty opts agree', () => {
  const omitted = ds.makePatch();
  assert.ok(omitted instanceof Uint8ClampedArray);
  assert.equal(omitted.length, PATCH_BYTES);
  assertAlphaOpaque(omitted);
  assert.deepEqual(ds.makePatch(null), omitted);
  assert.deepEqual(ds.makePatch({}), omitted);
  assert.deepEqual(
    ds.makePatch({ seed: 1, index: 0, lighting: 'day', gain: 1 }),
    omitted,
  );
});

test('makePatch does not mutate its opts object', () => {
  const opts = {
    occupied: true,
    seed: 7,
    index: 2,
    kind: 'dark',
    lighting: 'dusk',
    gain: 0.5,
  };
  ds.makePatch(opts);
  assert.deepEqual(opts, {
    occupied: true,
    seed: 7,
    index: 2,
    kind: 'dark',
    lighting: 'dusk',
    gain: 0.5,
  });
});

test('makePatch falsy lighting falls back to day', () => {
  const day = ds.makePatch({ seed: 5, index: 1, lighting: 'day' });
  ['', null, undefined, 0, false].forEach((lighting) => {
    assert.deepEqual(ds.makePatch({ seed: 5, index: 1, lighting }), day);
  });
});

test('makePatch unknown lighting uses gain 1 like day', () => {
  const emptyDay = ds.makePatch({ seed: 5, index: 1, lighting: 'day' });
  assert.deepEqual(
    ds.makePatch({ seed: 5, index: 1, lighting: 'mars' }),
    emptyDay,
  );
  const carDay = ds.makePatch({
    seed: 5,
    index: 1,
    lighting: 'day',
    occupied: true,
  });
  assert.deepEqual(
    ds.makePatch({ seed: 5, index: 1, lighting: 'mars', occupied: true }),
    carDay,
  );
  const whiteDay = ds.makePatch({
    seed: 5,
    index: 1,
    lighting: 'day',
    occupied: true,
    kind: 'white',
  });
  assert.deepEqual(
    ds.makePatch({
      seed: 5,
      index: 1,
      lighting: 'mars',
      occupied: true,
      kind: 'white',
    }),
    whiteDay,
  );
});

test('makePatch seed defaults to 1 and seed drives the noise', () => {
  const seedOne = ds.makePatch({ seed: 1, index: 0, lighting: 'day' });
  assert.deepEqual(ds.makePatch({ seed: 1, index: 0 }), seedOne);
  assert.deepEqual(ds.makePatch({ seed: null, index: 0 }), seedOne);
  assert.deepEqual(ds.makePatch({ index: 0 }), seedOne);
  assert.notDeepEqual(ds.makePatch({ seed: 0, index: 0 }), seedOne);
  assert.notDeepEqual(ds.makePatch({ seed: 2, index: 0 }), seedOne);
});

test('makePatch is deterministic for identical opts', () => {
  const opts = { seed: 42, index: 3, occupied: true, lighting: 'dusk' };
  const first = ds.makePatch(opts);
  const second = ds.makePatch({ ...opts });
  assert.deepEqual(first, second);
  assert.notStrictEqual(first, second);
});

test('makePatch index defaults to 0 when omitted or falsy', () => {
  const base = { occupied: true, seed: 3, lighting: 'day', kind: 'dark' };
  const indexZero = ds.makePatch({ ...base, index: 0 });
  assert.deepEqual(ds.makePatch({ ...base }), indexZero);
  assert.deepEqual(ds.makePatch({ ...base, index: null }), indexZero);
  assert.deepEqual(ds.makePatch({ ...base, index: undefined }), indexZero);
  const indexOne = ds.makePatch({ ...base, index: 1 });
  assertPixelIn(indexZero, 2, 3, [
    [22, 34],
    [25, 37],
    [34, 46],
  ]);
  assertPixelIn(indexOne, 2, 3, [
    [30, 42],
    [18, 30],
    [20, 32],
  ]);
});

test('makePatch occupied follows truthiness of the flag', () => {
  const base = { seed: 4, index: 0, lighting: 'day' };
  const occupied = ds.makePatch({ ...base, occupied: true });
  assert.deepEqual(ds.makePatch({ ...base, occupied: 1 }), occupied);
  assert.deepEqual(ds.makePatch({ ...base, occupied: 'yes' }), occupied);
  const empty = ds.makePatch({ ...base, occupied: false });
  [0, '', null, undefined, false].forEach((flag) => {
    assert.deepEqual(ds.makePatch({ ...base, occupied: flag }), empty);
  });
});

test('makePatch kind defaults to dark and unknown kinds paint dark', () => {
  const base = { seed: 4, index: 0, lighting: 'day', occupied: true };
  const dark = ds.makePatch({ ...base, kind: 'dark' });
  assert.deepEqual(ds.makePatch({ ...base }), dark);
  assert.deepEqual(ds.makePatch({ ...base, kind: 'bogus' }), dark);
  const white = ds.makePatch({ ...base, kind: 'white' });
  assertPixelIn(white, 2, 3, [
    [208, 220],
    [212, 224],
    [218, 230],
  ]);
  assertPixelIn(dark, 2, 3, [
    [22, 34],
    [25, 37],
    [34, 46],
  ]);
});

test('asphalt pixel ranges follow the lighting gain', () => {
  const cases = [
    ['day', [[86, 98], [95, 107], [106, 118]]],
    ['dusk', [[47, 59], [53, 65], [59, 71]]],
    ['night', [[20, 32], [22, 34], [25, 37]]],
    ['wet', [[72, 84], [82, 94], [96, 108]]],
  ];
  cases.forEach(([lighting, ranges]) => {
    const patch = ds.makePatch({ lighting, seed: 11, index: 0 });
    assertPixelIn(patch, 0, 0, ranges);
  });
});

test('white car under night light is dimmed pale', () => {
  const base = { seed: 6, index: 0, occupied: true, kind: 'white' };
  const day = ds.makePatch({ ...base, lighting: 'day' });
  assertPixelIn(day, 2, 3, [
    [208, 220],
    [212, 224],
    [218, 230],
  ]);
  const night = ds.makePatch({ ...base, lighting: 'night' });
  assertPixelIn(night, 2, 3, [
    [69, 81],
    [70, 82],
    [72, 84],
  ]);
});

test('car window colour differs between day and night', () => {
  const base = { seed: 6, index: 0, occupied: true, kind: 'dark' };
  const day = ds.makePatch({ ...base, lighting: 'day' });
  assertPixelIn(day, 4, 7, [
    [40, 52],
    [47, 59],
    [62, 74],
  ]);
  const night = ds.makePatch({ ...base, lighting: 'night' });
  assertPixelIn(night, 4, 7, [
    [64, 76],
    [72, 84],
    [86, 98],
  ]);
});

test('night headlights and wet reflection paint their pixels', () => {
  const base = { seed: 9, index: 0, occupied: true, kind: 'dark' };
  const day = ds.makePatch({ ...base, lighting: 'day' });
  const night = ds.makePatch({ ...base, lighting: 'night' });
  assertPixelIn(night, 4, 24, [
    [204, 216],
    [194, 206],
    [134, 146],
  ]);
  assertPixelIn(day, 4, 24, [
    [22, 34],
    [25, 37],
    [34, 46],
  ]);
  const wet = ds.makePatch({ ...base, lighting: 'wet' });
  assertPixelIn(wet, 6, 16, [
    [164, 176],
    [170, 182],
    [180, 192],
  ]);
  assertPixelIn(day, 6, 16, [
    [22, 34],
    [25, 37],
    [34, 46],
  ]);
});

test('special kinds paint their trap pixels and suppress the car', () => {
  const cases = [
    { kind: 'shadow', x: 3, y: 8, ranges: [[45, 57], [50, 62], [56, 68]] },
    { kind: 'glare', x: 5, y: 12, ranges: [[182, 194], [188, 200], [198, 210]] },
    { kind: 'tiny', x: 8, y: 11, ranges: [[22, 34], [25, 37], [34, 46]] },
    { kind: 'camo', x: 5, y: 8, ranges: [[58, 70], [65, 77], [72, 84]] },
  ];
  cases.forEach(({ kind, x, y, ranges }) => {
    const painted = ds.makePatch({ kind, seed: 6, index: 0, lighting: 'day' });
    assertPixelIn(painted, x, y, ranges);
    const withCar = ds.makePatch({
      kind,
      occupied: true,
      seed: 6,
      index: 0,
      lighting: 'day',
    });
    assert.deepEqual(withCar, painted);
  });
});

test('special kind without index uses index 0', () => {
  const base = { kind: 'shadow', seed: 6, lighting: 'day' };
  const indexZero = ds.makePatch({ ...base, index: 0 });
  assert.deepEqual(ds.makePatch({ ...base }), indexZero);
  assert.deepEqual(ds.makePatch({ ...base, index: null }), indexZero);
});

test('gain null, omitted and 1 leave pixels unchanged', () => {
  const base = { seed: 7, index: 2, lighting: 'day', occupied: true };
  const plain = ds.makePatch({ ...base });
  assert.deepEqual(ds.makePatch({ ...base, gain: null }), plain);
  assert.deepEqual(ds.makePatch({ ...base, gain: undefined }), plain);
  assert.deepEqual(ds.makePatch({ ...base, gain: 1 }), plain);
});

test('gain extremes clamp every channel and keep alpha', () => {
  const base = { seed: 7, index: 0, lighting: 'day' };
  assertAllRgb(ds.makePatch({ ...base, gain: 0 }), 0);
  assertAllRgb(ds.makePatch({ ...base, gain: 100 }), 255);
  assertAllRgb(ds.makePatch({ ...base, gain: -1 }), 0);
  assertAllRgb(ds.makePatch({ ...base, gain: NaN }), 0);
});

test('fractional gain darkens monotonically and string gain coerces', () => {
  const base = { seed: 8, index: 0, lighting: 'day' };
  const plain = ds.makePatch({ ...base });
  const half = ds.makePatch({ ...base, gain: 0.5 });
  for (let i = 0; i < plain.length; i += 4) {
    assert.ok(half[i] <= plain[i]);
    assert.ok(half[i + 1] <= plain[i + 1]);
    assert.ok(half[i + 2] <= plain[i + 2]);
    assert.equal(half[i + 3], 255);
  }
  assert.deepEqual(
    ds.makePatch({ ...base, gain: '2' }),
    ds.makePatch({ ...base, gain: 2 }),
  );
});

test('negative and fractional index throw for dark cars', () => {
  assert.throws(
    () => ds.makePatch({ occupied: true, index: -1 }),
    TypeError,
  );
  assert.throws(
    () => ds.makePatch({ occupied: true, index: 1.5 }),
    TypeError,
  );
  assert.throws(
    () => ds.makePatch({ kind: 'tiny', index: -1 }),
    TypeError,
  );
});

test('index -6 wraps to body colour 0 and white cars skip the lookup', () => {
  const wrapped = ds.makePatch({
    occupied: true,
    index: -6,
    seed: 4,
    lighting: 'day',
  });
  assert.ok(wrapped instanceof Uint8ClampedArray);
  assert.equal(wrapped.length, PATCH_BYTES);
  assertPixelIn(wrapped, 2, 3, [
    [22, 34],
    [25, 37],
    [34, 46],
  ]);
  const white = ds.makePatch({
    occupied: true,
    index: -1,
    kind: 'white',
    seed: 4,
    lighting: 'day',
  });
  assertPixelIn(white, 2, 3, [
    [208, 220],
    [212, 224],
    [218, 230],
  ]);
  const empty = ds.makePatch({ index: -1, seed: 4, lighting: 'day' });
  assert.equal(empty.length, PATCH_BYTES);
  assertPixelIn(empty, 0, 0, [
    [86, 98],
    [95, 107],
    [106, 118],
  ]);
});

test('manifest patterns label every scene kind', () => {
  const scenes = ds.manifest().scenes;
  const occupied = (id) => byId(scenes, id).occupiedAt;
  assert.deepEqual(occupied('day-empty'), []);
  assert.deepEqual(occupied('day-mixed'), [0, 2, 3, 6, 9, 10]);
  assert.deepEqual(occupied('day-full'), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(occupied('night-empty'), []);
  assert.deepEqual(occupied('day-shifted-empty'), []);
  assert.deepEqual(occupied('night-shifted-empty'), []);
  assert.deepEqual(occupied('white-car-day'), [1, 4]);
  assert.deepEqual(occupied('shadow-false'), []);
  assert.deepEqual(occupied('glare-false'), []);
  assert.deepEqual(occupied('camouflage-day'), [2, 7, 11]);
  assert.deepEqual(occupied('tiny-car-day'), [2, 7, 11]);
  const kind = (id) => byId(scenes, id).kind;
  assert.equal(kind('day-empty'), '');
  assert.equal(kind('white-car-day'), '');
  assert.equal(kind('shadow-false'), 'shadow');
  assert.equal(kind('glare-false'), 'glare');
  assert.equal(kind('camouflage-day'), 'camo');
  assert.equal(kind('tiny-car-day'), 'tiny');
});

test('manifest metadata and frozen exports', () => {
  const m = ds.manifest();
  assert.equal(m.version, 2);
  assert.equal(m.street, 'הרצל, נתניה');
  assert.deepEqual(m.patch, { width: 24, height: 32, spots: 12 });
  assert.deepEqual(m.mixedCars, [0, 2, 3, 6, 9, 10]);
  assert.deepEqual(ds.WHITE_CARS, [1, 4]);
  assert.ok(Object.isFrozen(ds.MIXED_CARS));
  assert.ok(Object.isFrozen(ds.WHITE_CARS));
  assert.ok(Object.isFrozen(ds.SCENE_DEFS));
});

test('manifest returns defensive copies', () => {
  const m = ds.manifest();
  assert.notStrictEqual(m.mixedCars, ds.MIXED_CARS);
  assert.notStrictEqual(m.scenes[0].occupiedAt, ds.SCENE_DEFS[0].occupiedAt);
  m.mixedCars.push(99);
  m.scenes[0].occupiedAt.push(99);
  assert.equal(ds.MIXED_CARS.length, 6);
  assert.equal(ds.manifest().mixedCars.length, 6);
  assert.equal(ds.SCENE_DEFS[0].occupiedAt.length, 0);
});

test('scenes are deterministic and carry wet lighting labels', () => {
  const first = ds.scenes();
  const second = ds.scenes();
  assert.deepEqual(first, second);
  assert.notStrictEqual(first[0].spots[0].cur, second[0].spots[0].cur);
  const wet = byId(first, 'wet-mixed');
  assert.equal(wet.lighting, 'dusk');
  assert.equal(wet.lightingLabel, 'wet');
  const glare = byId(first, 'glare-false');
  assert.equal(glare.lighting, 'dusk');
  assert.equal(glare.lightingLabel, 'wet');
  const day = byId(first, 'day-mixed');
  assert.equal(day.lighting, 'day');
  assert.equal(day.lightingLabel, 'day');
  const ids = first[0].spots.map((s) => s.id);
  assert.deepEqual(
    ids,
    Array.from({ length: 12 }, (_, i) => 's' + (i + 1)),
  );
  assert.deepEqual(
    first[0].spots.map((s) => s.index),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  );
});

test('scene occupied flags match manifest labels', () => {
  const labelled = ds.manifest().scenes;
  ds.scenes().forEach((scene) => {
    const flagged = scene.spots
      .filter((s) => s.occupied)
      .map((s) => s.index);
    assert.deepEqual(flagged, byId(labelled, scene.id).occupiedAt);
    scene.spots.forEach((spot) => {
      assert.equal(spot.cur.length, PATCH_BYTES);
      assert.equal(spot.empty.length, PATCH_BYTES);
      assert.equal(spot.emptyNight.length, PATCH_BYTES);
    });
  });
});

test('white-car spots are pale only where occupied', () => {
  const scene = byId(ds.scenes(), 'white-car-day');
  assert.equal(scene.spots.filter((s) => s.occupied).length, 2);
  const pale = [
    [208, 220],
    [212, 224],
    [218, 230],
  ];
  const asphalt = [
    [86, 98],
    [95, 107],
    [106, 118],
  ];
  assertPixelIn(scene.spots[1].cur, 2, 3, pale);
  assertPixelIn(scene.spots[4].cur, 2, 3, pale);
  assertPixelIn(scene.spots[0].cur, 2, 3, asphalt);
});

test('night-mixed headlight pixels differ from night-empty asphalt', () => {
  const scenes = ds.scenes();
  const mixed = byId(scenes, 'night-mixed');
  assertPixelIn(mixed.spots[0].cur, 4, 24, [
    [204, 216],
    [194, 206],
    [134, 146],
  ]);
  const empty = byId(scenes, 'night-empty');
  assertPixelIn(empty.spots[0].cur, 4, 24, [
    [20, 32],
    [22, 34],
    [25, 37],
  ]);
});

test('evaluateScene empty spot list yields null rate, unknown method', () => {
  const scene = {
    id: 'bare',
    lighting: 'day',
    lightingLabel: 'night',
    note: 'n',
    spots: [],
  };
  ['v2', 'legacy', 'normalized', undefined].forEach((mode) => {
    const r = ds.evaluateScene(scene, mode);
    assert.equal(r.id, 'bare');
    assert.equal(r.lighting, 'night');
    assert.equal(r.note, 'n');
    assert.equal(r.n, 0);
    assert.equal(r.agree, 0);
    assert.equal(r.rate, null);
    assert.equal(r.method, 'unknown');
    assert.deepEqual(r.spots, []);
  });
});

test('evaluateScene lighting falls back to scene lighting then undefined', () => {
  const base = { id: 'x', note: '', spots: [] };
  const labelled = ds.evaluateScene(
    { ...base, lighting: 'dusk', lightingLabel: 'wet' },
    'v2',
  );
  assert.equal(labelled.lighting, 'wet');
  const unlabelled = ds.evaluateScene({ ...base, lighting: 'dusk' }, 'v2');
  assert.equal(unlabelled.lighting, 'dusk');
  const blank = ds.evaluateScene(
    { ...base, lighting: 'dusk', lightingLabel: '' },
    'v2',
  );
  assert.equal(blank.lighting, 'dusk');
  const missing = ds.evaluateScene({ ...base }, 'v2');
  assert.equal(missing.lighting, undefined);
});

test('evaluateScene unknown or falsy mode behaves exactly like v2', () => {
  const mixed = byId(ds.scenes(), 'day-mixed');
  const v2 = ds.evaluateScene(mixed, 'v2');
  assert.deepEqual(ds.evaluateScene(mixed, 'bogus'), v2);
  assert.deepEqual(ds.evaluateScene(mixed, undefined), v2);
  assert.deepEqual(ds.evaluateScene(mixed, null), v2);
});

test('single shifted-empty spot agrees under v2 and fails under legacy', () => {
  const shifted = byId(ds.scenes(), 'day-shifted-empty');
  const scene = withSpot(shifted.spots[0]);
  const v2 = ds.evaluateScene(scene, 'v2');
  assert.equal(v2.n, 1);
  assert.equal(v2.agree, 1);
  assert.equal(v2.rate, 1);
  assert.equal(v2.method, 'bg-subtract-normalized');
  assert.equal(v2.spots[0].id, 's1');
  assert.equal(v2.spots[0].expected, false);
  assert.equal(v2.spots[0].predicted, false);
  assert.equal(v2.spots[0].agree, true);
  assert.equal(v2.spots[0].method, 'bg-subtract-normalized');
  assert.equal(v2.spots[0].lighting, 'day');
  assert.ok(v2.spots[0].score >= 0 && v2.spots[0].score <= 100);
  const legacy = ds.evaluateScene(scene, 'legacy');
  assert.equal(legacy.agree, 0);
  assert.equal(legacy.rate, 0);
  assert.equal(legacy.method, 'vs-empty-frame');
  assert.equal(legacy.spots[0].expected, false);
  assert.equal(legacy.spots[0].predicted, true);
  assert.equal(legacy.spots[0].agree, false);
  assert.equal(legacy.spots[0].method, 'vs-empty-frame');
  assert.equal(legacy.spots[0].lighting, undefined);
  assert.ok(legacy.spots[0].score >= 14);
  const normalized = ds.evaluateScene(scene, 'normalized');
  assert.equal(normalized.method, 'vs-empty-normalized');
  assert.equal(normalized.spots[0].expected, false);
  assert.equal(typeof normalized.spots[0].predicted, 'boolean');
  assert.equal(normalized.spots[0].lighting, 'day');
});

test('bare spot without patches judges as unoccupied empty stats', () => {
  const spot = { id: 'only-id', occupied: true };
  const v2 = ds.evaluateScene(withSpot(spot), 'v2');
  assert.equal(v2.n, 1);
  assert.equal(v2.agree, 0);
  assert.equal(v2.rate, 0);
  assert.equal(v2.spots[0].expected, true);
  assert.equal(v2.spots[0].predicted, false);
  assert.equal(v2.spots[0].agree, false);
  assert.equal(v2.spots[0].method, 'vs-empty-normalized');
  assert.equal(v2.spots[0].lighting, 'day');
  assert.equal(v2.spots[0].score, 0);
  const legacy = ds.evaluateScene(withSpot(spot), 'legacy');
  assert.equal(legacy.spots[0].predicted, false);
  assert.equal(legacy.spots[0].method, 'vs-empty-frame');
  assert.equal(legacy.spots[0].lighting, undefined);
  assert.equal(legacy.spots[0].score, 0);
  const noFlag = ds.evaluateScene(withSpot({ id: 'no-occ' }), 'v2');
  assert.equal(noFlag.spots[0].expected, undefined);
  assert.equal(noFlag.spots[0].predicted, false);
  assert.equal(noFlag.spots[0].agree, false);
});

test('evaluateScene malformed scenes throw TypeError', () => {
  assert.throws(() => ds.evaluateScene(null, 'v2'), TypeError);
  assert.throws(
    () => ds.evaluateScene({ id: 'x', lighting: 'day' }, 'v2'),
    TypeError,
  );
  assert.throws(
    () =>
      ds.evaluateScene(
        { id: 'x', lighting: 'day', lightingLabel: 'day', note: '', spots: [null] },
        'v2',
      ),
    TypeError,
  );
});

test('rollup of empty and non-array input is an empty rollup', () => {
  const empty = {
    n: 0, agree: 0, skipped: 0, rate: null, wilson: null, byLighting: {},
  };
  [[], undefined, null, 'day', 42, {}].forEach((input) => {
    assert.deepEqual(ds.rollup(input), empty);
  });
  assert.deepEqual(ds.rollup(), empty);
});

test('rollup skips invalid reports', () => {
  const invalid = [
    null, undefined, 42, 'day', [], true, {},
    { n: 2, agree: 5 },
    { n: 1.5, agree: 1 },
    { n: -1, agree: 0 },
    { n: '', agree: 0 },
    { n: '   ', agree: 0 },
    { n: 'abc', agree: 0 },
    { n: NaN, agree: 0 },
    { n: Infinity, agree: 0 },
    { agree: 1 },
    { n: 1 },
    { n: true, agree: false },
  ];
  assert.deepEqual(ds.rollup(invalid), {
    n: 0, agree: 0, skipped: 18, rate: null, wilson: null, byLighting: {},
  });
});

test('rollup accepts numeric strings and zero boundaries', () => {
  const r = ds.rollup([{ n: '12', agree: '9', lighting: 'day' }]);
  assert.equal(r.n, 12);
  assert.equal(r.agree, 9);
  assert.equal(r.skipped, 0);
  assert.equal(r.rate, 0.75);
  assert.deepEqual(r.byLighting.day, { n: 12, agree: 9, rate: 0.75 });
  assert.equal(r.wilson.n, 12);
  assert.equal(r.wilson.successes, 9);
  assert.equal(r.wilson.p, 0.75);
  assert.equal(r.wilson.z, 1.96);
  assert.ok(r.wilson.lo >= 0 && r.wilson.lo <= 0.75);
  assert.ok(r.wilson.hi <= 1 && r.wilson.hi >= 0.75);
  const padded = ds.rollup([{ n: ' 8 ', agree: '03', lighting: 'dusk' }]);
  assert.equal(padded.n, 8);
  assert.equal(padded.agree, 3);
  assert.equal(padded.rate, 0.375);
  assert.equal(padded.byLighting.dusk.rate, 0.375);
  assert.deepEqual(ds.rollup([{ n: 0, agree: 0, lighting: 'day' }]), {
    n: 0,
    agree: 0,
    skipped: 0,
    rate: null,
    wilson: null,
    byLighting: { day: { n: 0, agree: 0, rate: null } },
  });
  assert.deepEqual(ds.rollup([{ n: '12', agree: '13', lighting: 'day' }]), {
    n: 0, agree: 0, skipped: 1, rate: null, wilson: null, byLighting: {},
  });
});

test('rollup buckets missing and non-string lighting under day', () => {
  const r = ds.rollup([
    { n: 2, agree: 1 },
    { n: 2, agree: 2, lighting: 42 },
    { n: 2, agree: 0, lighting: null },
    { n: 1, agree: 1, lighting: '' },
    { n: 3, agree: 3, lighting: undefined },
  ]);
  assert.equal(r.n, 10);
  assert.equal(r.agree, 7);
  assert.equal(r.skipped, 0);
  assert.equal(r.rate, 0.7);
  assert.deepEqual(Object.keys(r.byLighting), ['day']);
  assert.deepEqual(r.byLighting.day, { n: 10, agree: 7, rate: 0.7 });
});

test('rollup aggregates by lighting string', () => {
  const r = ds.rollup([
    { n: 8, agree: 8, lighting: 'night' },
    { n: 4, agree: 2, lighting: 'night' },
    { n: 2, agree: 1, lighting: 'day', extra: 'ignored' },
  ]);
  assert.equal(r.n, 14);
  assert.equal(r.agree, 11);
  assert.equal(r.rate, 11 / 14);
  assert.deepEqual(r.byLighting.night, { n: 12, agree: 10, rate: 10 / 12 });
  assert.deepEqual(r.byLighting.day, { n: 2, agree: 1, rate: 0.5 });
});

test('rollup perfect and zero agreement wilson stays in range', () => {
  const perfect = ds.rollup([{ n: 5, agree: 5, lighting: 'wet' }]);
  assert.equal(perfect.rate, 1);
  assert.equal(perfect.byLighting.wet.rate, 1);
  assert.equal(perfect.wilson.p, 1);
  assert.ok(perfect.wilson.lo >= 0 && perfect.wilson.lo < perfect.wilson.hi);
  assert.ok(perfect.wilson.hi <= 1);
  const zero = ds.rollup([{ n: 5, agree: 0, lighting: 'wet' }]);
  assert.equal(zero.rate, 0);
  assert.equal(zero.wilson.p, 0);
  assert.ok(zero.wilson.lo >= 0 && zero.wilson.lo < zero.wilson.hi);
  assert.ok(zero.wilson.hi <= 1);
});

test('evaluate with empty scene list reports null rate', () => {
  const r = ds.evaluate('v2', []);
  assert.equal(r.kind, 'synthetic-demo');
  assert.equal(r.synthetic, true);
  assert.equal(r.fieldMeasured, false);
  assert.equal(r.mode, 'v2');
  assert.ok(r.note.includes('לא דיוק שדה'));
  assert.deepEqual(r.scenes, []);
  assert.equal(r.n, 0);
  assert.equal(r.agree, 0);
  assert.equal(r.skipped, 0);
  assert.equal(r.rate, null);
  assert.equal(r.wilson, null);
  assert.deepEqual(r.byLighting, {});
  const legacy = ds.evaluate('legacy', []);
  assert.equal(legacy.mode, 'legacy');
  assert.equal(legacy.rate, null);
});

test('evaluate falsy mode defaults to v2 and unknown echoes mode', () => {
  const mixed = byId(ds.scenes(), 'day-mixed');
  const expected = ds.evaluate('v2', [mixed]);
  [null, undefined, '', 0].forEach((mode) => {
    const r = ds.evaluate(mode, [mixed]);
    assert.equal(r.mode, 'v2');
    assert.deepEqual(r.scenes, expected.scenes);
    assert.equal(r.rate, expected.rate);
  });
  const bogus = ds.evaluate('bogus', [mixed]);
  assert.equal(bogus.mode, 'bogus');
  assert.deepEqual(bogus.scenes, expected.scenes);
});

test('evaluate non-array scene list falls back to all scenes', () => {
  [null, undefined, 'day-mixed', {}].forEach((list) => {
    const r = ds.evaluate('v2', list);
    assert.equal(r.scenes.length, 14);
    assert.equal(r.n, 168);
    assert.equal(r.rate, r.agree / r.n);
    assert.ok(r.rate >= 0 && r.rate <= 1);
  });
});

test('evaluate integrates empty-spot scenes as zero counts', () => {
  const bare = { id: 'bare', lighting: 'day', note: '', spots: [] };
  const r = ds.evaluate('v2', [bare]);
  assert.equal(r.scenes[0].n, 0);
  assert.equal(r.scenes[0].agree, 0);
  assert.equal(r.scenes[0].rate, null);
  assert.equal(r.scenes[0].method, 'unknown');
  assert.equal(r.scenes[0].lighting, 'day');
  assert.deepEqual(r.scenes[0].spots, []);
  assert.equal(r.n, 0);
  assert.equal(r.rate, null);
  assert.equal(r.wilson, null);
  assert.equal(r.skipped, 0);
});

test('compareMethods with no scenes has null rates, no improvement', () => {
  const c = ds.compareMethods([]);
  assert.equal(c.kind, 'synthetic-demo-compare');
  assert.equal(c.synthetic, true);
  assert.equal(c.fieldMeasured, false);
  assert.equal(c.v2.mode, 'v2');
  assert.equal(c.normalized.mode, 'normalized');
  assert.equal(c.legacy.mode, 'legacy');
  assert.equal(c.v2.n, 0);
  assert.equal(c.v2.rate, null);
  assert.equal(c.normalized.rate, null);
  assert.equal(c.legacy.rate, null);
  assert.equal(c.improved, null);
  const bare = { id: 'bare', lighting: 'day', note: '', spots: [] };
  const single = ds.compareMethods([bare]);
  assert.equal(single.v2.rate, null);
  assert.equal(single.improved, null);
});

test('compareMethods on one scene reports the exact rate difference', () => {
  const mixed = byId(ds.scenes(), 'day-mixed');
  const c = ds.compareMethods([mixed]);
  assert.equal(c.v2.n, 12);
  assert.equal(c.normalized.n, 12);
  assert.equal(c.legacy.n, 12);
  assert.equal(typeof c.improved, 'number');
  assert.equal(c.improved, c.v2.rate - c.legacy.rate);
});
