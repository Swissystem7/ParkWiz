// A car cut off by the frame edge keeps only its visible part. Refs #784:
// a false "taken" on the bay next to it is a wrong free-spot count.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const VO = require('../src/lib/vision-occupancy');
const RF = require('../src/lib/rfdetr-adapter');

const FRAME = { frameWidth: 1024, frameHeight: 512 };
const car = (bbox) => [{ class: 'car', score: 0.9, bbox }];
const size = (b) => ({ x: b.x, y: b.y, w: b.w, h: b.h });

test('a box starting left of or above the frame is cut, not moved inward', () => {
  const [left] = VO.normalizeDetections(car([-128, 128, 256, 128]), FRAME);
  assert.deepEqual(size(left), { x: 0, y: 0.25, w: 0.125, h: 0.25 });
  const [top] = VO.normalizeDetections(car([256, -64, 256, 128]), FRAME);
  assert.deepEqual(size(top), { x: 0.25, y: 0, w: 0.25, h: 0.125 });
});

test('a car half outside the frame does not take the bay next to it', () => {
  const tracker = VO.createTracker([
    { id: 'edge', x: 0, y: 0.25, w: 0.125, h: 0.25 },
    { id: 'next', x: 0.125, y: 0.25, w: 0.125, h: 0.25 },
  ], { debounceFrames: 1 });
  const state = tracker.update(VO.normalizeDetections(car([-128, 128, 256, 128]), FRAME), 't1');
  assert.deepEqual(state.taken, ['edge']);
  assert.equal(state.free, 1);
});

test('a box entirely outside the frame is dropped', () => {
  assert.deepEqual(VO.normalizeDetections(car([-256, 128, 128, 128]), FRAME), []);
  assert.deepEqual(VO.normalizeDetections(car([256, -256, 128, 128]), FRAME), []);
});

test('boxes inside the frame, or cut at the right and bottom, are unchanged', () => {
  const [inside] = VO.normalizeDetections(car([256, 128, 256, 128]), FRAME);
  assert.deepEqual(size(inside), { x: 0.25, y: 0.25, w: 0.25, h: 0.25 });
  const [corner] = VO.normalizeDetections(car([896, 384, 256, 256]), FRAME);
  assert.deepEqual(size(corner), { x: 0.875, y: 0.75, w: 0.125, h: 0.25 });
});

test('both detector paths give the same box for the same car at the edge', () => {
  const [coco] = VO.normalizeDetections(car([-128, -64, 256, 128]), FRAME);
  const [rfdetr] = RF.normalizeRfDetrOutput([{ label: 'car', score: 0.9, box: [-128, -64, 128, 64] }], FRAME);
  assert.deepEqual(size(coco), size(rfdetr));
});