// Edge-branch coverage for src/lib/vision-occupancy.js: the invalid, empty,
// null and boundary inputs the happy-path tests in vision-occupancy.test.js
// never drive. Every assertion pins the real returned value (or thrown
// error) of the current module; nothing here is a placeholder.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const VO = require('../src/lib/vision-occupancy');

const ISO_TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
// Dyadic coordinates (multiples of 1/16) keep every score below exact in
// binary floating point, so equality assertions need no tolerance.
const SPOT = { id: 'A-01', x: 0.25, y: 0.25, w: 0.25, h: 0.25 };
const FULL_BOX = { x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score: 0.9 };
// Overlaps SPOT by 1/16 x 1/4 with its centroid outside: score exactly 0.25.
const PARTIAL_BOX = { x: 0.4375, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score: 0.9 };
// Centred on SPOT but larger: score exactly 9/16 = 0.5625.
const BIG_BOX = { x: 0.3125, y: 0.3125, w: 0.375, h: 0.375, cls: 'car', score: 0.9 };

function boxIn(over) {
  return { x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'car', ...(over || {}) };
}

function boxOut(score) {
  return { x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score };
}

test('exported constants match the geometry contract and stay frozen', () => {
  assert.deepEqual([...VO.VEHICLE_CLASSES], ['car', 'truck', 'bus', 'motorcycle']);
  assert.ok(Object.isFrozen(VO.VEHICLE_CLASSES));
  assert.equal(VO.MIN_SCORE, 0.4);
  assert.equal(VO.DEFAULT_OVERLAP, 0.3);
  assert.equal(VO.DEFAULT_DEBOUNCE, 3);
  assert.equal(VO.MAX_BOX_AREA, 0.45);
  assert.equal(VO.MIN_SPOT_SIZE, 0.02);
  assert.equal(VO.CENTROID_MIN_INSIDE, 0.5);
});

test('normalizeDetections returns [] for non-array predictions', () => {
  assert.deepEqual(VO.normalizeDetections(), []);
  for (const preds of [undefined, null, 'cars', 42, {}, true]) {
    assert.deepEqual(VO.normalizeDetections(preds), [], String(preds));
  }
});

test('normalizeDetections skips falsy and junk entries, keeps the valid one', () => {
  assert.deepEqual(
    VO.normalizeDetections([null, undefined, 0, false, '', boxIn({ score: 0.9 })]),
    [boxOut(0.9)],
  );
  assert.deepEqual(
    VO.normalizeDetections([42, 'text', true, {}, [], boxIn({ score: 0.9 })]),
    [boxOut(0.9)],
  );
});

test('normalizeDetections coerces frame size options and falls back to 1', () => {
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.9 })], null), [boxOut(0.9)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.9 })], 0), [boxOut(0.9)]);
  const pred = () => ({ bbox: [160, 180, 80, 60], class: 'car', score: 0.91 });
  const expected = [{ x: 0.25, y: 0.5, w: 0.125, h: 1 / 6, cls: 'car', score: 0.91 }];
  assert.deepEqual(
    VO.normalizeDetections([pred()], { frameWidth: '640', frameHeight: '360' }),
    expected,
  );
  for (const bad of [0, -640, NaN, 'abc', null]) {
    assert.deepEqual(
      VO.normalizeDetections([pred()], { frameWidth: bad, frameHeight: 360 }),
      [],
      String(bad),
    );
  }
  assert.deepEqual(VO.normalizeDetections([pred()], { frameWidth: 640, frameHeight: 0 }), []);
});

test('normalizeDetections custom classes replace the vehicle defaults', () => {
  const car = boxIn({ score: 0.9 });
  const person = boxIn({ cls: 'person', score: 0.9 });
  assert.deepEqual(VO.normalizeDetections([car, person], { classes: ['person'] }), [
    { x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'person', score: 0.9 },
  ]);
  assert.deepEqual(VO.normalizeDetections([car], { classes: [] }), []);
  // Detection classes are lowercased, the allowlist is not.
  assert.deepEqual(VO.normalizeDetections([car], { classes: ['CAR'] }), []);
  // A string allowlist becomes a set of characters, matching nothing.
  assert.deepEqual(VO.normalizeDetections([car], { classes: 'car' }), []);
  // Null falls back to the default vehicle classes.
  assert.deepEqual(VO.normalizeDetections([person, car], { classes: null }), [boxOut(0.9)]);
  // A non-iterable allowlist throws, straight out of the Set constructor.
  assert.throws(() => VO.normalizeDetections([car], { classes: 42 }), TypeError);
});

test('normalizeDetections custom minScore replaces the default, boundary passes', () => {
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.4 })]), [boxOut(0.4)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.3999 })]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.5 })], { minScore: 0.6 }), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.6 })], { minScore: 0.6 }), [
    boxOut(0.6),
  ]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0 })], { minScore: 0 }), [boxOut(0)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.5 })], { minScore: '0.6' }), []);
  // Null means the default 0.4, so 0.39 still fails.
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0.39 })], { minScore: null }), []);
  // NaN threshold: score < NaN is false, so even a zero score passes.
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0 })], { minScore: NaN }), [boxOut(0)]);
});

test('normalizeDetections class wins over cls unless class is nullish', () => {
  // Uppercase COCO labels are lowercased before matching.
  assert.deepEqual(VO.normalizeDetections([boxIn({ class: 'CAR', score: 0.9 })]), [boxOut(0.9)]);
  // A present class wins even when empty, zero or numeric — cls is ignored.
  assert.deepEqual(VO.normalizeDetections([boxIn({ class: '', score: 0.9 })]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ class: 0, score: 0.9 })]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ class: 123, score: 0.9 })]), []);
  // Nullish class falls back to cls.
  assert.deepEqual(VO.normalizeDetections([boxIn({ class: null, score: 0.9 })]), [boxOut(0.9)]);
  assert.deepEqual(
    VO.normalizeDetections([boxIn({ class: undefined, score: 0.9 })]),
    [boxOut(0.9)],
  );
  // Nullish class with no cls at all yields an empty class, filtered out.
  const noCls = { x: 0.25, y: 0.25, w: 0.25, h: 0.25, class: null, score: 0.9 };
  assert.deepEqual(VO.normalizeDetections([noCls]), []);
});

test('normalizeDetections score wins over confidence unless score is nullish', () => {
  assert.deepEqual(VO.normalizeDetections([boxIn({ confidence: 0.9 })]), [boxOut(0.9)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: null, confidence: 0.9 })]), [
    boxOut(0.9),
  ]);
  // A present score of 0 or garbage wins over a good confidence.
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 0, confidence: 0.99 })]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: 'abc', confidence: 0.9 })]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({ confidence: 0.1 })]), []);
  // Neither score nor confidence: coerced to 0, filtered at the default.
  assert.deepEqual(VO.normalizeDetections([boxIn({})]), []);
  assert.deepEqual(VO.normalizeDetections([boxIn({})], { minScore: 0 }), [boxOut(0)]);
  // Numeric strings coerce; Infinity survives the `|| 0` and passes.
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: '0.9' })]), [boxOut(0.9)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ score: Infinity })]), [boxOut(Infinity)]);
});

test('normalizeDetections bbox must be an array, and then wins over direct coords', () => {
  // Non-array bbox values are ignored; the direct x/y/w/h fields are used.
  assert.deepEqual(VO.normalizeDetections([boxIn({ bbox: 'junk', score: 0.9 })]), [boxOut(0.9)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ bbox: null, score: 0.9 })]), [boxOut(0.9)]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ bbox: 123, score: 0.9 })]), [boxOut(0.9)]);
  // An array bbox wins outright — even empty or short, it starves the box.
  assert.deepEqual(VO.normalizeDetections([boxIn({ bbox: [], score: 0.9 })]), []);
  const short = { bbox: [160, 180], class: 'car', score: 0.9 };
  assert.deepEqual(
    VO.normalizeDetections([short], { frameWidth: 640, frameHeight: 360 }),
    [],
  );
  // String pixels coerce through division.
  const strings = { bbox: ['160', '180', '80', '60'], class: 'car', score: 0.91 };
  assert.deepEqual(
    VO.normalizeDetections([strings], { frameWidth: 640, frameHeight: 360 }),
    [{ x: 0.25, y: 0.5, w: 0.125, h: 1 / 6, cls: 'car', score: 0.91 }],
  );
  // Pixels outside the frame are cut off on every side: 64 of 128 stay visible.
  const left = { bbox: [-64, 0, 128, 180], class: 'car', score: 0.9 };
  assert.deepEqual(
    VO.normalizeDetections([left], { frameWidth: 640, frameHeight: 360 }),
    [{ x: 0, y: 0, w: 0.1, h: 0.5, cls: 'car', score: 0.9 }],
  );
  const right = { bbox: [480, 0, 320, 180], class: 'car', score: 0.9 };
  assert.deepEqual(
    VO.normalizeDetections([right], { frameWidth: 640, frameHeight: 360 }),
    [{ x: 0.75, y: 0, w: 0.25, h: 0.5, cls: 'car', score: 0.9 }],
  );
});

test('normalizeDetections clamps direct boxes and drops degenerate sizes', () => {
  const origin = { x: 0, y: 0, w: 0.125, h: 0.125, cls: 'car', score: 0.9 };
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: -0.125, y: -0.125, score: 0.9 })]), [origin]);
  // Entirely left of and above the frame: nothing is visible.
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: -0.5, y: -0.5, score: 0.9 })]), []);
  // Width past the right frame edge truncates to what remains: 1 - 0.75.
  const clipped = { x: 0.75, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score: 0.9 };
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: 0.75, w: 0.5, score: 0.9 })]), [clipped]);
  // NaN and infinities become 0 (the isFinite guard), not a clamp to 1.
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: NaN, y: 0, score: 0.9 })]), [
    { x: 0, y: 0, w: 0.25, h: 0.25, cls: 'car', score: 0.9 },
  ]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: Infinity, y: 0, score: 0.9 })]), [
    { x: 0, y: 0, w: 0.25, h: 0.25, cls: 'car', score: 0.9 },
  ]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: -Infinity, y: 0, score: 0.9 })]), [
    { x: 0, y: 0, w: 0.25, h: 0.25, cls: 'car', score: 0.9 },
  ]);
  // String coordinates coerce through Number() in clamp01.
  const strings = { x: '0.25', y: '0.25', w: '0.25', h: '0.25', cls: 'car', score: 0.9 };
  assert.deepEqual(VO.normalizeDetections([strings]), [boxOut(0.9)]);
  for (const over of [
    { w: 0 },
    { h: 0 },
    { w: -0.1 },
    { h: -0.1 },
    { w: Infinity },
    { x: 2 },
  ]) {
    assert.deepEqual(
      VO.normalizeDetections([boxIn({ score: 0.9, ...over })]),
      [],
      JSON.stringify(over),
    );
  }
});

test('normalizeDetections MAX_BOX_AREA boundary is inclusive', () => {
  const atMax = boxIn({ x: 0, y: 0, w: 0.45, h: 1, score: 0.9 });
  assert.deepEqual(VO.normalizeDetections([atMax]), [
    { x: 0, y: 0, w: 0.45, h: 1, cls: 'car', score: 0.9 },
  ]);
  assert.deepEqual(VO.normalizeDetections([boxIn({ x: 0, y: 0, w: 0.5, h: 1, score: 0.9 })]), []);
  const over = boxIn({ x: 0, y: 0, w: 0.75, h: 0.75, score: 0.9 });
  assert.deepEqual(VO.normalizeDetections([over]), []);
});

test('boxSpotScore returns 0 for falsy boxes and degenerate spots', () => {
  const box = { x: 0.25, y: 0.25, w: 0.25, h: 0.25 };
  for (const falsy of [null, undefined, 0, false, '']) {
    assert.equal(VO.boxSpotScore(falsy, SPOT), 0, String(falsy));
  }
  const spots = [
    null,
    undefined,
    {},
    { x: 0.25, y: 0.25, w: 0, h: 0.25 },
    { x: 0.25, y: 0.25, w: 0.25, h: 0 },
    { x: 0.25, y: 0.25, w: -0.25, h: 0.25 },
  ];
  for (const spot of spots) {
    assert.equal(VO.boxSpotScore(box, spot), 0, JSON.stringify(spot));
  }
});

test('boxSpotScore propagates NaN for boxes with missing coordinates', () => {
  // Missing fields make the overlap NaN, which compares false at every
  // guard and falls through the area check as a zero inside share.
  assert.ok(Number.isNaN(VO.boxSpotScore({}, SPOT)));
  assert.ok(Number.isNaN(VO.boxSpotScore({ x: 0.25, y: 0.25 }, SPOT)));
  const nanX = { x: NaN, y: 0.25, w: 0.25, h: 0.25 };
  assert.ok(Number.isNaN(VO.boxSpotScore(nanX, SPOT)));
});

test('boxSpotScore exact partial scores, touching edges and centroid bounds', () => {
  // Centroid outside, quarter of the spot covered: the coverage share.
  assert.equal(VO.boxSpotScore(PARTIAL_BOX, SPOT), 0.25);
  // Centroid on the spot edge but only a quarter of the box inside: the
  // coverage share 9/16, not the centroid shortcut to 1.
  assert.equal(VO.boxSpotScore(BIG_BOX, SPOT), 0.5625);
  // Exactly half the box inside and the centroid on the right edge: the
  // inclusive >= and <= bounds both claim the spot outright.
  const halfRight = { x: 0.375, y: 0.25, w: 0.25, h: 0.25 };
  assert.equal(VO.boxSpotScore(halfRight, SPOT), 1);
  const halfLeft = { x: 0.125, y: 0.25, w: 0.25, h: 0.25 };
  assert.equal(VO.boxSpotScore(halfLeft, SPOT), 1);
  // Sharing only an edge is not overlapping.
  const touchingLeft = { x: 0, y: 0.25, w: 0.25, h: 0.25 };
  assert.equal(VO.boxSpotScore(touchingLeft, SPOT), 0);
  const touchingTop = { x: 0.25, y: 0, w: 0.25, h: 0.25 };
  assert.equal(VO.boxSpotScore(touchingTop, SPOT), 0);
  // Zero-width and negative-width boxes intersect nothing.
  const flat = { x: 0.375, y: 0.25, w: 0, h: 0.25 };
  assert.equal(VO.boxSpotScore(flat, SPOT), 0);
  const negative = { x: 0.375, y: 0.25, w: -0.125, h: 0.25 };
  assert.equal(VO.boxSpotScore(negative, SPOT), 0);
});

test('boxSpotScore clamps the spot rectangle before scoring', () => {
  // Spot wider than the frame remainder truncates to [0.75, 1].
  const wideSpot = { x: 0.75, y: 0.25, w: 0.5, h: 0.25 };
  const insideWide = { x: 0.8125, y: 0.3125, w: 0.125, h: 0.125 };
  assert.equal(VO.boxSpotScore(insideWide, wideSpot), 1);
  // A spot drawn past the left edge keeps its visible part [0, 0.25], so a box
  // at [0.375, 0.5] is outside it and one at [0.125, 0.25] is inside.
  const negativeSpot = { x: -0.25, y: 0.25, w: 0.5, h: 0.25 };
  const rightBox = { x: 0.375, y: 0.25, w: 0.125, h: 0.25 };
  assert.equal(VO.boxSpotScore(rightBox, negativeSpot), 0);
  assert.equal(VO.boxSpotScore({ x: 0.125, y: 0.25, w: 0.125, h: 0.25 }, negativeSpot), 1);
  // String spot fields coerce through clamp01 like numbers do.
  const stringSpot = { x: '0.25', y: '0.25', w: '0.25', h: '0.25' };
  assert.equal(VO.boxSpotScore(FULL_BOX, stringSpot), 1);
});

test('spotFromDrag treats nullish, missing, NaN and infinite corners as 0', () => {
  assert.equal(VO.spotFromDrag(null, null, 'N1'), null);
  assert.equal(VO.spotFromDrag(undefined, undefined, 'N2'), null);
  assert.equal(VO.spotFromDrag({}, {}, 'N3'), null);
  // A null corner is the origin, so the drag still spans a real rectangle.
  assert.deepEqual(VO.spotFromDrag(null, { x: 0.3, y: 0.4 }, 'N4'), {
    id: 'N4', x: 0, y: 0, w: 0.3, h: 0.4,
  });
  assert.deepEqual(VO.spotFromDrag({ x: 0.3, y: 0.4 }, null, 'N5'), {
    id: 'N5', x: 0, y: 0, w: 0.3, h: 0.4,
  });
  // A missing field is 0 on that axis only.
  assert.deepEqual(VO.spotFromDrag({ x: 0.1 }, { x: 0.4, y: 0.3 }, 'N6'), {
    id: 'N6', x: 0.1, y: 0, w: 0.3, h: 0.3,
  });
  assert.deepEqual(VO.spotFromDrag({ x: NaN, y: 0.1 }, { x: 0.4, y: 0.5 }, 'N7'), {
    id: 'N7', x: 0, y: 0.1, w: 0.4, h: 0.4,
  });
  // Infinity hits the isFinite guard and becomes 0, not a clamp to 1.
  assert.deepEqual(VO.spotFromDrag({ x: Infinity, y: Infinity }, { x: 0.5, y: 0.5 }, 'N8'), {
    id: 'N8', x: 0, y: 0, w: 0.5, h: 0.5,
  });
  const strings = VO.spotFromDrag({ x: '0.1', y: '0.2' }, { x: '0.4', y: '0.6' }, 'N9');
  assert.deepEqual(strings, { id: 'N9', x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
});

test('spotFromDrag MIN_SPOT_SIZE boundary per axis, with 4dp rounding first', () => {
  // Exactly 0.02 in both axes passes (the comparison is strict <).
  assert.deepEqual(VO.spotFromDrag({ x: 0.1, y: 0.1 }, { x: 0.12, y: 0.12 }, 'E1'), {
    id: 'E1', x: 0.1, y: 0.1, w: 0.02, h: 0.02,
  });
  // Width alone too small, then height alone too small.
  assert.equal(VO.spotFromDrag({ x: 0.1, y: 0.1 }, { x: 0.1199, y: 0.3 }, 'E2'), null);
  assert.equal(VO.spotFromDrag({ x: 0.1, y: 0.1 }, { x: 0.3, y: 0.1199 }, 'E3'), null);
  // 0.01996 rounds to 0.02 at 4dp before the size check, so it passes.
  assert.deepEqual(VO.spotFromDrag({ x: 0.1, y: 0.1 }, { x: 0.11996, y: 0.3 }, 'E4'), {
    id: 'E4', x: 0.1, y: 0.1, w: 0.02, h: 0.2,
  });
  assert.equal(VO.spotFromDrag({ x: 0.2, y: 0.2 }, { x: 0.2, y: 0.2 }, 'E5'), null);
});

test('spotFromDrag stringifies any id and rounds coordinates to 4dp', () => {
  const a = { x: 0.12341, y: 0.2 };
  const b = { x: 0.5, y: 0.6 };
  assert.deepEqual(VO.spotFromDrag(a, b, 42), {
    id: '42', x: 0.1234, y: 0.2, w: 0.3766, h: 0.4,
  });
  const ids = [
    [0, '0'],
    [null, 'null'],
    [undefined, 'undefined'],
    ['', ''],
    [false, 'false'],
    [true, 'true'],
  ];
  for (const [id, expected] of ids) {
    assert.equal(VO.spotFromDrag(a, b, id).id, expected, String(id));
  }
});

test('createTracker coerces options and exposes defaults, clamps and rounding', () => {
  const fallback = VO.createTracker([]);
  assert.equal(fallback.threshold, 0.3);
  assert.equal(fallback.debounceFrames, 3);
  assert.equal(VO.createTracker([], null).threshold, 0.3);
  assert.equal(VO.createTracker([], null).debounceFrames, 3);
  assert.equal(VO.createTracker([], {}).threshold, 0.3);
  const custom = VO.createTracker([], { threshold: 0.5, debounceFrames: 2 });
  assert.equal(custom.threshold, 0.5);
  assert.equal(custom.debounceFrames, 2);
  for (const [value, expected] of [[0, 0], [0.5, 0.5], [null, 0.3], ['0.5', 0.5]]) {
    assert.equal(VO.createTracker([], { threshold: value }).threshold, expected, String(value));
  }
  assert.ok(Number.isNaN(VO.createTracker([], { threshold: NaN }).threshold));
  const debounces = [
    [0, 1], [-5, 1], [0.4, 1], [1.5, 2], [2.4, 2], [2.5, 3], ['2', 2], [null, 3],
  ];
  for (const [value, expected] of debounces) {
    const got = VO.createTracker([], { debounceFrames: value }).debounceFrames;
    assert.equal(got, expected, String(value));
  }
  assert.ok(Number.isNaN(VO.createTracker([], { debounceFrames: NaN }).debounceFrames));
  // The clamp is behavioural: debounce 0 reports on the very first frame.
  const clamped = VO.createTracker([SPOT], { debounceFrames: 0 });
  assert.deepEqual(clamped.update([FULL_BOX], 't').taken, ['A-01']);
});

test('createTracker and setSpots treat non-array spot lists as empty', () => {
  for (const spots of [undefined, null, 'nope', 42, {}, []]) {
    const snap = VO.createTracker(spots).snapshot('t0');
    assert.equal(snap.total, 0, String(spots));
    assert.equal(snap.occupied, 0);
    assert.equal(snap.free, 0);
    assert.equal(snap.rate, 0);
    assert.deepEqual(snap.spots, []);
    assert.equal(snap.ts, 't0');
  }
  const empty = VO.createTracker([]).update([FULL_BOX], 't1');
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.taken, []);
  assert.deepEqual(empty.freed, []);
  const tracker = VO.createTracker([SPOT], { debounceFrames: 1 });
  assert.equal(tracker.snapshot('t').total, 1);
  for (const bad of [null, undefined, 'x', 42, {}]) {
    tracker.setSpots(bad);
    assert.equal(tracker.snapshot('t').total, 0, String(bad));
  }
  tracker.setSpots([SPOT]);
  assert.equal(tracker.snapshot('t').total, 1);
});

test('setSpots falls back to s<n> ids and zero boxes for falsy spots', () => {
  const tracker = VO.createTracker([], { debounceFrames: 1 });
  const geo = { x: 0.25, y: 0.25, w: 0.25, h: 0.25 };
  tracker.setSpots([
    geo,
    { id: null, ...geo },
    { id: 0, ...geo },
    { id: '', ...geo },
    { id: false, ...geo },
    null,
    undefined,
    0,
    false,
  ]);
  const snap = tracker.snapshot('t');
  assert.deepEqual(snap.spots.map((s) => s.id), ['s1', 's2', '0', '', 'false', 's6', 's7', 's8', 's9']);
  assert.deepEqual(snap.spots[0], {
    id: 's1', occupied: false, score: 0, observations: 0, x: 0.25, y: 0.25, w: 0.25, h: 0.25,
  });
  assert.deepEqual(snap.spots[5], {
    id: 's6', occupied: false, score: 0, observations: 0, x: 0, y: 0, w: 0, h: 0,
  });
  tracker.setSpots([{ id: 'STR', x: '0.25', y: '0.25', w: '0.25', h: '0.25' }]);
  assert.deepEqual(tracker.snapshot('t').spots[0], {
    id: 'STR', occupied: false, score: 0, observations: 0, x: 0.25, y: 0.25, w: 0.25, h: 0.25,
  });
});

test('snapshot stringifies any present ts, generates one only when nullish', () => {
  const tracker = VO.createTracker([SPOT]);
  assert.equal(tracker.snapshot('keep-me').ts, 'keep-me');
  assert.equal(tracker.snapshot(123).ts, '123');
  assert.equal(tracker.snapshot(0).ts, '0');
  assert.equal(tracker.snapshot('').ts, '');
  assert.equal(tracker.snapshot(false).ts, 'false');
  assert.match(tracker.snapshot().ts, ISO_TS);
  assert.match(tracker.snapshot(null).ts, ISO_TS);
  assert.match(tracker.snapshot(undefined).ts, ISO_TS);
});

test('tracker threshold boundary is inclusive; zero and NaN thresholds pin down', () => {
  // PARTIAL_BOX scores exactly 0.25 against SPOT.
  const atThreshold = VO.createTracker([SPOT], { threshold: 0.25, debounceFrames: 1 });
  const hit = atThreshold.update([PARTIAL_BOX], 't');
  assert.deepEqual(hit.taken, ['A-01']);
  assert.equal(hit.occupied, 1);
  const above = VO.createTracker([SPOT], { threshold: 0.26, debounceFrames: 1 });
  assert.deepEqual(above.update([PARTIAL_BOX], 't').taken, []);
  assert.equal(above.update([PARTIAL_BOX], 't').occupied, 0);
  const onlyFull = VO.createTracker([SPOT], { threshold: 1, debounceFrames: 1 });
  assert.deepEqual(onlyFull.update([PARTIAL_BOX], 't').taken, []);
  assert.deepEqual(onlyFull.update([FULL_BOX], 't').taken, ['A-01']);
  // Threshold 0: even an empty frame reads as seen (0 >= 0).
  const zero = VO.createTracker([SPOT], { threshold: 0, debounceFrames: 1 });
  const zeroHit = zero.update([], 't');
  assert.deepEqual(zeroHit.taken, ['A-01']);
  assert.equal(zeroHit.occupied, 1);
  // NaN threshold: best >= NaN is always false, nothing is ever seen.
  const nan = VO.createTracker([SPOT], { threshold: NaN, debounceFrames: 1 });
  assert.deepEqual(nan.update([FULL_BOX], 't').taken, []);
  assert.equal(nan.update([FULL_BOX], 't').occupied, 0);
  // NaN debounce: streak >= NaN is always false, transitions never report.
  const stuck = VO.createTracker([SPOT], { debounceFrames: NaN });
  for (let i = 0; i < 3; i++) assert.equal(stuck.update([FULL_BOX], 't').occupied, 0);
});

test('tracker update treats non-array boxes as empty frames, still observing', () => {
  const tracker = VO.createTracker([SPOT], { debounceFrames: 1 });
  for (const bad of [null, undefined, 'car', 42, {}]) {
    assert.deepEqual(tracker.update([FULL_BOX], 'occ').taken, ['A-01'], String(bad));
    const freed = tracker.update(bad, 'free');
    assert.deepEqual(freed.freed, ['A-01'], String(bad));
    assert.equal(freed.occupied, 0);
  }
  assert.equal(tracker.snapshot('t').spots[0].observations, 10);
});

test('tracker keeps the best box score in any order and rounds it to 3dp', () => {
  const tracker = VO.createTracker([SPOT], { debounceFrames: 5 });
  const first = tracker.update([PARTIAL_BOX, BIG_BOX], 't1');
  assert.equal(first.spots[0].score, 0.563);
  assert.equal(first.spots[0].observations, 1);
  const second = tracker.update([BIG_BOX, PARTIAL_BOX], 't2');
  assert.equal(second.spots[0].score, 0.563);
  assert.equal(second.spots[0].observations, 2);
  assert.equal(tracker.update([PARTIAL_BOX], 't3').spots[0].score, 0.25);
  // A NaN-scoring box never beats the initial best of 0.
  const junk = tracker.update([{}], 't4');
  assert.equal(junk.spots[0].score, 0);
  assert.equal(junk.spots[0].observations, 4);
});

test('tracker update applies the same ts coercion as snapshot', () => {
  const tracker = VO.createTracker([SPOT], { debounceFrames: 1 });
  assert.equal(tracker.update([], 0).ts, '0');
  assert.equal(tracker.update([], 123).ts, '123');
  assert.equal(tracker.update([], 'keep').ts, 'keep');
  assert.match(tracker.update([]).ts, ISO_TS);
  assert.match(tracker.update([], null).ts, ISO_TS);
});

test('toRecord defaults every field for missing or null state and options', () => {
  const defaults = { street: 'מצלמה מקומית', total: 0, occupied: 0, source: 'camera', confidence: 0 };
  for (const args of [[], [null, null], [undefined, undefined], [{}, {}]]) {
    const record = VO.toRecord(...args);
    assert.match(record.ts, ISO_TS);
    assert.deepEqual({ ...record, ts: 'TS' }, { ts: 'TS', ...defaults });
  }
  const blank = VO.toRecord(
    { ts: '', total: 0, occupied: 0 },
    { street: '', source: '', confidence: null },
  );
  assert.match(blank.ts, ISO_TS);
  assert.deepEqual({ ...blank, ts: 'TS' }, { ts: 'TS', ...defaults });
});

test('toRecord coerces counts, street, source and confidence exactly as coded', () => {
  const full = VO.toRecord(
    { ts: '2026-01-01T00:00:00Z', total: 4, occupied: 1 },
    { street: 'S', source: 'lidar', confidence: 0.75 },
  );
  assert.deepEqual(full, {
    ts: '2026-01-01T00:00:00Z', street: 'S', total: 4, occupied: 1, source: 'lidar', confidence: 0.75,
  });
  assert.equal(VO.toRecord({ ts: 'T', total: '4', occupied: '1' }).total, 4);
  assert.equal(VO.toRecord({ ts: 'T', total: '4', occupied: '1' }).occupied, 1);
  assert.equal(VO.toRecord({ total: 'abc', occupied: NaN }).total, 0);
  assert.equal(VO.toRecord({ total: 'abc', occupied: NaN }).occupied, 0);
  assert.equal(VO.toRecord({ total: null, occupied: undefined }).total, 0);
  assert.equal(VO.toRecord({ total: 4.6, occupied: 1.2 }).total, 4.6);
  assert.equal(VO.toRecord({ total: 4.6, occupied: 1.2 }).occupied, 1.2);
  // Negative and boolean counts survive Number() || 0 unchanged in kind.
  assert.equal(VO.toRecord({ total: -2, occupied: -1 }).total, -2);
  assert.equal(VO.toRecord({ total: -2, occupied: -1 }).occupied, -1);
  assert.equal(VO.toRecord({ total: true, occupied: false }).total, 1);
  assert.equal(VO.toRecord({ total: true, occupied: false }).occupied, 0);
  for (const falsy of ['', 0, false, null, undefined]) {
    const record = VO.toRecord({ ts: 'T' }, { street: falsy, source: falsy });
    assert.equal(record.street, 'מצלמה מקומית', String(falsy));
    assert.equal(record.source, 'camera', String(falsy));
  }
  assert.equal(VO.toRecord({ ts: 'T' }, { confidence: '0.7' }).confidence, 0.7);
  assert.equal(VO.toRecord({ ts: 'T' }, { confidence: 0 }).confidence, 0);
  assert.ok(Number.isNaN(VO.toRecord({ ts: 'T' }, { confidence: NaN }).confidence));
  // Any falsy ts is regenerated; a truthy ts is kept verbatim.
  assert.match(VO.toRecord({ ts: 0 }).ts, ISO_TS);
  assert.match(VO.toRecord({ ts: false }).ts, ISO_TS);
  assert.match(VO.toRecord({ ts: null }).ts, ISO_TS);
  assert.equal(VO.toRecord({ ts: 'keep-me' }).ts, 'keep-me');
});
