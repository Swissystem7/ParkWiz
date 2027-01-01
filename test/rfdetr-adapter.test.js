// RF-DETR-S output is corner boxes with labels or class ids; the parking
// model wants normalized {x, y, w, h, cls, score}. These tests pin the
// translation, the vehicle/score filtering and the tracker hand-off so a
// future detector swap cannot silently change what a spot sees.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const RF = require('../src/lib/rfdetr-adapter');
const VO = require('../src/lib/vision-occupancy');

test('array form: label/class entries become normalized vehicle boxes', () => {
  const boxes = RF.normalizeRfDetrOutput([
    { label: 'car', score: 0.9, box: [0.25, 0.5, 0.75, 1] },
    { class: 'Truck', confidence: 0.8, box: [0, 0, 0.5, 0.25] },
    { cls: 'bus', score: 0.7, box: [0.5, 0.75, 1, 1] },
  ]);
  assert.deepEqual(boxes, [
    { x: 0.25, y: 0.5, w: 0.5, h: 0.5, cls: 'car', score: 0.9 },
    { x: 0, y: 0, w: 0.5, h: 0.25, cls: 'truck', score: 0.8 },
    { x: 0.5, y: 0.75, w: 0.5, h: 0.25, cls: 'bus', score: 0.7 },
  ]);
});

test('parallel-array form: {boxes, scores, labels} becomes normalized boxes', () => {
  const boxes = RF.normalizeRfDetrOutput({
    boxes: [[0, 0, 0.25, 0.5], [0.5, 0.5, 1, 1]],
    scores: [0.9, 0.95],
    labels: ['car', 'person'],
  });
  assert.deepEqual(boxes, [{ x: 0, y: 0, w: 0.25, h: 0.5, cls: 'car', score: 0.9 }]);
});

test('object boxes {xmin, ymin, xmax, ymax} are accepted in both forms', () => {
  const fromArray = RF.normalizeRfDetrOutput([
    { label: 'car', score: 0.9, box: { xmin: 0, ymin: 0, xmax: 0.5, ymax: 0.5 } },
  ]);
  assert.deepEqual(fromArray, [{ x: 0, y: 0, w: 0.5, h: 0.5, cls: 'car', score: 0.9 }]);
  const fromParallel = RF.normalizeRfDetrOutput({
    boxes: [{ xmin: 0.25, ymin: 0.25, xmax: 0.75, ymax: 0.75 }],
    scores: [0.6],
    labels: ['motorcycle'],
  });
  assert.deepEqual(fromParallel, [{ x: 0.25, y: 0.25, w: 0.5, h: 0.5, cls: 'motorcycle', score: 0.6 }]);
});

test('pixel boxes are normalized with frameWidth and frameHeight', () => {
  const boxes = RF.normalizeRfDetrOutput(
    [{ label: 'car', score: 0.9, box: [160, 120, 320, 240] }],
    { frameWidth: 640, frameHeight: 480 },
  );
  assert.deepEqual(boxes, [{ x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score: 0.9 }]);
  // Without frame dimensions the same numbers are not treated as pixels.
  const parallel = RF.normalizeRfDetrOutput(
    { boxes: [[64, 48, 128, 96]], scores: [0.9], labels: ['truck'] },
    { frameWidth: 640, frameHeight: 480 },
  );
  assert.deepEqual(parallel, [{ x: 0.1, y: 0.1, w: 0.1, h: 0.1, cls: 'truck', score: 0.9 }]);
});

test('boxes are clamped to the frame instead of escaping it', () => {
  const boxes = RF.normalizeRfDetrOutput([
    { label: 'car', score: 0.9, box: [-0.25, 0.25, 1.25, 0.75] },
    { label: 'car', score: 0.9, box: [0.75, 0.75, 2, 2] },
  ]);
  assert.deepEqual(boxes, [
    { x: 0, y: 0.25, w: 1, h: 0.5, cls: 'car', score: 0.9 },
    { x: 0.75, y: 0.75, w: 0.25, h: 0.25, cls: 'car', score: 0.9 },
  ]);
});

test('non-vehicle classes and low scores are filtered', () => {
  const boxes = RF.normalizeRfDetrOutput([
    { label: 'person', score: 0.99, box: [0, 0, 0.25, 0.25] },
    { label: 'bicycle', score: 0.99, box: [0, 0, 0.25, 0.25] },
    { label: 'car', score: 0.39, box: [0, 0, 0.25, 0.25] },
    { label: 'car', score: 0.4, box: [0, 0, 0.25, 0.25] },
    { label: 'motorcycle', score: 0.9, box: [0.5, 0.5, 0.75, 0.75] },
  ]);
  assert.deepEqual(boxes.map((b) => b.cls), ['car', 'motorcycle']);
  assert.deepEqual([...RF.VEHICLE_CLASSES], ['car', 'truck', 'bus', 'motorcycle']);
  // A caller-raised threshold applies on top of the default.
  const strict = RF.normalizeRfDetrOutput(
    [{ label: 'car', score: 0.85, box: [0, 0, 0.25, 0.25] }, { label: 'car', score: 0.95, box: [0, 0, 0.25, 0.25] }],
    { minScore: 0.9 },
  );
  assert.equal(strict.length, 1);
  assert.equal(strict[0].score, 0.95);
});

test('inverted and empty boxes are dropped', () => {
  const boxes = RF.normalizeRfDetrOutput([
    { label: 'car', score: 0.9, box: [0.75, 0.25, 0.25, 0.75] },
    { label: 'car', score: 0.9, box: [0.25, 0.75, 0.75, 0.25] },
    { label: 'car', score: 0.9, box: [0.5, 0.5, 0.5, 0.75] },
    { label: 'car', score: 0.9, box: [0.5, 0.5, 0.75, 0.5] },
    { label: 'car', score: 0.9, box: [0, 0, 0.25, 0.25] },
  ]);
  assert.deepEqual(boxes, [{ x: 0, y: 0, w: 0.25, h: 0.25, cls: 'car', score: 0.9 }]);
});

test('malformed entries are skipped and invalid input returns []', () => {
  assert.deepEqual(RF.normalizeRfDetrOutput(null), []);
  assert.deepEqual(RF.normalizeRfDetrOutput(undefined), []);
  assert.deepEqual(RF.normalizeRfDetrOutput('car'), []);
  assert.deepEqual(RF.normalizeRfDetrOutput(42), []);
  assert.deepEqual(RF.normalizeRfDetrOutput({}), []);
  assert.deepEqual(RF.normalizeRfDetrOutput({ boxes: 'nope', scores: [], labels: [] }), []);
  const boxes = RF.normalizeRfDetrOutput([
    null,
    7,
    'car',
    {},
    { label: 'car', score: 0.9 },
    { label: 'car', score: 0.9, box: 'nope' },
    { label: 'car', score: 0.9, box: [0, 0, 1] },
    { label: 'car', score: 'high', box: [0, 0, 0.5, 0.5] },
    { score: 0.9, box: [0, 0, 0.5, 0.5] },
    { label: 'car', score: 0.9, box: [0, 0, 0.5, 0.5] },
  ]);
  assert.deepEqual(boxes, [{ x: 0, y: 0, w: 0.5, h: 0.5, cls: 'car', score: 0.9 }]);
});

test('numeric class ids map to names through classMap', () => {
  const classMap = { 0: 'person', 2: 'car', 7: 'truck' };
  const boxes = RF.normalizeRfDetrOutput(
    [
      { class_id: 2, score: 0.9, box: [0, 0, 0.5, 0.5] },
      { class_id: 0, score: 0.9, box: [0, 0, 0.5, 0.5] },
      { class_id: 5, score: 0.9, box: [0, 0, 0.5, 0.5] },
    ],
    { classMap },
  );
  assert.deepEqual(boxes, [{ x: 0, y: 0, w: 0.5, h: 0.5, cls: 'car', score: 0.9 }]);
  // Without a map an id cannot be trusted and fails closed.
  assert.deepEqual(RF.normalizeRfDetrOutput([{ class_id: 2, score: 0.9, box: [0, 0, 0.5, 0.5] }]), []);
  // Array-style maps and parallel numeric labels work too.
  const parallel = RF.normalizeRfDetrOutput(
    { boxes: [[0, 0, 0.5, 0.5]], scores: [0.9], labels: [7] },
    { classMap: ['person', 'bicycle', 'car', 'x', 'x', 'x', 'x', 'truck'] },
  );
  assert.deepEqual(parallel, [{ x: 0, y: 0, w: 0.5, h: 0.5, cls: 'truck', score: 0.9 }]);
});

test('mock detector feeds a createTracker tracker through detectSpots', async () => {
  const spot = { id: 'A-01', x: 0.05, y: 0.40, w: 0.20, h: 0.25 };
  const tracker = VO.createTracker([spot], { debounceFrames: 1 });
  let seenFrame = null;
  const detector = {
    detect: async (frame) => {
      seenFrame = frame;
      return [{ label: 'car', score: 0.95, box: [0.0625, 0.4375, 0.25, 0.625] }];
    },
  };
  const adapter = RF.createDetectorAdapter(detector);
  const frame = { id: 'frame-1' };
  const state = await adapter.detectSpots(frame, tracker);
  assert.equal(seenFrame, frame);
  assert.equal(state.total, 1);
  assert.equal(state.occupied, 1);
  assert.equal(state.free, 0);
  assert.deepEqual(state.taken, ['A-01']);
  assert.equal(state.spots[0].occupied, true);
  // Without a tracker the normalized boxes themselves come back.
  const boxes = await adapter.detectSpots(frame);
  assert.deepEqual(boxes, [{ x: 0.0625, y: 0.4375, w: 0.1875, h: 0.1875, cls: 'car', score: 0.95 }]);
});

test('adapter opts (frame size, minScore) reach the normalization', async () => {
  const detector = {
    detect: async () => [{ label: 'car', score: 0.9, box: [160, 120, 320, 240] }],
  };
  const adapter = RF.createDetectorAdapter(detector, { frameWidth: 640, frameHeight: 480 });
  assert.deepEqual(await adapter.detectSpots(null), [
    { x: 0.25, y: 0.25, w: 0.25, h: 0.25, cls: 'car', score: 0.9 },
  ]);
});

test('detector errors return {ok: false, error} instead of throwing', async () => {
  const failing = { detect: async () => { throw new Error('model boom'); } };
  const res = await RF.createDetectorAdapter(failing).detectSpots({});
  assert.equal(res.ok, false);
  assert.ok(res.error);
  assert.equal(res.error.message, 'model boom');
  // A tracker does not change the error contract.
  const tracker = VO.createTracker([{ id: 'A-01', x: 0, y: 0, w: 0.2, h: 0.2 }]);
  const res2 = await RF.createDetectorAdapter(failing).detectSpots({}, tracker);
  assert.equal(res2.ok, false);
  assert.equal(res2.error.message, 'model boom');
  // A detector without a detect method fails the same way, not with a throw.
  const res3 = await RF.createDetectorAdapter(null).detectSpots({});
  assert.equal(res3.ok, false);
  assert.ok(res3.error);
  // A synchronously throwing detector is caught too.
  const syncFailing = { detect: () => { throw new Error('sync boom'); } };
  const res4 = await RF.createDetectorAdapter(syncFailing).detectSpots({});
  assert.equal(res4.ok, false);
  assert.equal(res4.error.message, 'sync boom');
});

test('numeric-string labels are mapped through classMap; unusable maps fail closed', () => {
  const mapped = RF.normalizeRfDetrOutput(
    [{ label: '2', score: 0.9, box: [0, 0, 0.5, 0.5] }],
    { classMap: { 2: ' Car ' } },
  );
  assert.deepEqual(mapped, [{ x: 0, y: 0, w: 0.5, h: 0.5, cls: 'car', score: 0.9 }]);
  // A classMap that is neither an array nor an object maps nothing, so a
  // numeric id is dropped instead of guessed.
  const numeric = RF.normalizeRfDetrOutput(
    [{ label: 2, score: 0.9, box: [0, 0, 0.5, 0.5] }],
    { classMap: 'car' },
  );
  assert.deepEqual(numeric, []);
});
