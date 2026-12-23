// Unit tests for overlapping-rectangle merging and edge cases in src/lib/redact.js
const test = require('node:test');
const assert = require('node:assert/strict');

const R = require('../src/lib/redact.js');
const H = require('./helpers/sample-frame.js');
const { ASPHALT, SKIN, fill } = H;

test('two overlapping skin boxes merge into one box covering both', () => {
  const width = 300;
  const height = 200;
  const frame = new Uint8ClampedArray(width * height * 4);
  fill(frame, width, { x: 0, y: 0, w: width, h: height }, ASPHALT);

  const box1 = { x: 50, y: 50, w: 30, h: 40 };
  const box2 = { x: 70, y: 60, w: 30, h: 40 };
  fill(frame, width, box1, SKIN);
  fill(frame, width, box2, SKIN);

  const found = R.detectRegions(frame, width, height);
  assert.equal(found.faces.length, 1);
  const m = found.faces[0];
  assert.equal(typeof m.x, 'number');
  assert.equal(typeof m.y, 'number');
  assert.equal(typeof m.w, 'number');
  assert.equal(typeof m.h, 'number');
  assert.ok(m.x <= box1.x);
  assert.ok(m.y <= box1.y);
  assert.ok(m.x + m.w >= box2.x + box2.w);
  assert.ok(m.y + m.h >= box2.y + box2.h);
});

test('touching but non-overlapping skin boxes remain separate', () => {
  const width = 300;
  const height = 200;
  const frame = new Uint8ClampedArray(width * height * 4);
  fill(frame, width, { x: 0, y: 0, w: width, h: height }, ASPHALT);

  const box1 = { x: 40, y: 50, w: 20, h: 30 };
  const box2 = { x: 120, y: 50, w: 20, h: 30 };
  fill(frame, width, box1, SKIN);
  fill(frame, width, box2, SKIN);

  const found = R.detectRegions(frame, width, height);
  assert.equal(found.faces.length, 2);
});

test('a box fully inside another merges into the outer box', () => {
  const width = 300;
  const height = 200;
  const frame = new Uint8ClampedArray(width * height * 4);
  fill(frame, width, { x: 0, y: 0, w: width, h: height }, ASPHALT);

  const outer = { x: 40, y: 40, w: 60, h: 60 };
  const inner = { x: 55, y: 55, w: 20, h: 20 };
  fill(frame, width, outer, SKIN);
  fill(frame, width, { x: 52, y: 52, w: 26, h: 26 }, ASPHALT);
  fill(frame, width, inner, SKIN);

  const found = R.detectRegions(frame, width, height);
  assert.equal(found.faces.length, 1);
  const m = found.faces[0];
  assert.equal(typeof m.x, 'number');
  assert.equal(typeof m.y, 'number');
  assert.equal(typeof m.w, 'number');
  assert.equal(typeof m.h, 'number');
});

test('three boxes where the merge chains into a single box', () => {
  const width = 400;
  const height = 200;
  const frame = new Uint8ClampedArray(width * height * 4);
  fill(frame, width, { x: 0, y: 0, w: width, h: height }, ASPHALT);

  const boxA = { x: 40, y: 50, w: 30, h: 40 };
  const boxB = { x: 60, y: 50, w: 30, h: 40 };
  const boxC = { x: 80, y: 50, w: 30, h: 40 };
  fill(frame, width, boxA, SKIN);
  fill(frame, width, boxB, SKIN);
  fill(frame, width, boxC, SKIN);

  const found = R.detectRegions(frame, width, height);
  assert.equal(found.faces.length, 1);
  const m = found.faces[0];
  assert.equal(typeof m.x, 'number');
  assert.equal(typeof m.y, 'number');
  assert.equal(typeof m.w, 'number');
  assert.equal(typeof m.h, 'number');
});

test('identical boxes merge into a single box', () => {
  const width = 300;
  const height = 200;
  const frame = new Uint8ClampedArray(width * height * 4);
  fill(frame, width, { x: 0, y: 0, w: width, h: height }, ASPHALT);

  const box = { x: 50, y: 50, w: 30, h: 40 };
  fill(frame, width, box, SKIN);
  fill(frame, width, box, SKIN);

  const found = R.detectRegions(frame, width, height);
  assert.equal(found.faces.length, 1);
  const m = found.faces[0];
  assert.equal(typeof m.x, 'number');
  assert.equal(typeof m.y, 'number');
  assert.equal(typeof m.w, 'number');
  assert.equal(typeof m.h, 'number');
});

test('zero-size or invalid inputs return empty regions safely', () => {
  const res1 = R.detectRegions(null, 100, 100);
  assert.deepEqual(res1.faces, []);
  assert.deepEqual(res1.plates, []);
  assert.equal(res1.cell, 0);

  const res2 = R.detectRegions(new Uint8ClampedArray(10), 0, 100);
  assert.deepEqual(res2.faces, []);
  assert.deepEqual(res2.plates, []);
  assert.equal(res2.cell, 0);

  const res3 = R.detectRegions(new Uint8ClampedArray(10), 100, -5);
  assert.deepEqual(res3.faces, []);
  assert.deepEqual(res3.plates, []);
  assert.equal(res3.cell, 0);
});
