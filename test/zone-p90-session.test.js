import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneP90Session } from '../src/lib/zone-p90-session.js';

test('basic multiple zones with correct sorting', () => {
  const sessions = [
    { zone: 'A', startMs: 0, endMs: 100 },
    { zone: 'A', startMs: 0, endMs: 200 },
    { zone: 'B', startMs: 0, endMs: 300 },
    { zone: 'B', startMs: 0, endMs: 400 },
    { zone: 'B', startMs: 0, endMs: 500 },
  ];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, [
    { zone: 'B', sessions: 3, p90Ms: 500 },
    { zone: 'A', sessions: 2, p90Ms: 200 },
  ]);
});

test('single session', () => {
  const sessions = [{ zone: 'C', startMs: 0, endMs: 123 }];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, [{ zone: 'C', sessions: 1, p90Ms: 123 }]);
});

test('zero‑length session is counted', () => {
  const sessions = [{ zone: 'D', startMs: 100, endMs: 100 }];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, [{ zone: 'D', sessions: 1, p90Ms: 0 }]);
});

test('session with end before start is ignored', () => {
  const sessions = [{ zone: 'E', startMs: 200, endMs: 100 }];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, []);
});

test('missing or empty zone is ignored', () => {
  const sessions = [
    { zone: '', startMs: 0, endMs: 10 },
    { startMs: 0, endMs: 20 },
    { zone: 'F', startMs: 0, endMs: 30 },
  ];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, [{ zone: 'F', sessions: 1, p90Ms: 30 }]);
});

test('nearest‑rank index for small counts (5 sessions)', () => {
  const sessions = [
    { zone: 'G', startMs: 0, endMs: 10 },
    { zone: 'G', startMs: 0, endMs: 20 },
    { zone: 'G', startMs: 0, endMs: 30 },
    { zone: 'G', startMs: 0, endMs: 40 },
    { zone: 'G', startMs: 0, endMs: 50 },
  ];
  const out = zoneP90Session(sessions);
  // 0.9*5 = 4.5 → ceil = 5 → index 4 → 50
  assert.deepEqual(out, [{ zone: 'G', sessions: 5, p90Ms: 50 }]);
});

test('ordering ties by zone name ascending', () => {
  const sessions = [
    { zone: 'X', startMs: 0, endMs: 100 },
    { zone: 'Y', startMs: 0, endMs: 100 },
  ];
  const out = zoneP90Session(sessions);
  assert.deepEqual(out, [
    { zone: 'X', sessions: 1, p90Ms: 100 },
    { zone: 'Y', sessions: 1, p90Ms: 100 },
  ]);
});

test('non‑array input returns empty array', () => {
  assert.deepEqual(zoneP90Session(null), []);
  assert.deepEqual(zoneP90Session(undefined), []);
  assert.deepEqual(zoneP90Session({}), []);
});

test('input array is not mutated', () => {
  const original = [{ zone: 'Z', startMs: 0, endMs: 10 }];
  const copy = JSON.parse(JSON.stringify(original));
  zoneP90Session(original);
  assert.deepEqual(original, copy);
});
