import test from 'node:test';
import assert from 'node:assert/strict';
import sensorHealth from '../src/lib/sensor-health.js';

const { heartbeatGaps, sensorStatus, fleetHealth } = sensorHealth;

test('heartbeatGaps sorts and computes gaps', () => {
  const input = [3000, 1000, 2000];
  const expected = [1000, 1000];
  assert.deepEqual(heartbeatGaps(input), expected);
});

test('heartbeatGaps skips invalid timestamps', () => {
  const input = [1000, NaN, Infinity, 'a', 2000];
  const expected = [1000];
  assert.deepEqual(heartbeatGaps(input), expected);
});

test('heartbeatGaps with single timestamp returns empty array', () => {
  assert.deepEqual(heartbeatGaps([1234]), []);
});

test('sensorStatus ok when within interval', () => {
  const now = 5000;
  const timestamps = [4000];
  const interval = 2000;
  assert.equal(sensorStatus(timestamps, now, interval), 'ok');
});

test('sensorStatus late when >1.5× interval but ≤3×', () => {
  const now = 8000;
  const timestamps = [4000];
  const interval = 2000; // 1.5× = 3000, 3× = 6000
  // delta = 4000 > 3000 (late) and <= 6000
  assert.equal(sensorStatus(timestamps, now, interval), 'late');
});

test('sensorStatus offline when >3× interval', () => {
  const now = 13000;
  const timestamps = [4000];
  const interval = 2000; // 3× = 6000, delta = 9000
  assert.equal(sensorStatus(timestamps, now, interval), 'offline');
});

test('sensorStatus unknown for empty or invalid input', () => {
  assert.equal(sensorStatus([], 1000, 500), 'unknown');
  assert.equal(sensorStatus([1000], NaN, 500), 'unknown');
  assert.equal(sensorStatus([1000], 1000, 0), 'unknown');
});

test('fleetHealth aggregates counts and sorts offlineIds', () => {
  const now = 10000;
  const interval = 2000;
  const sensors = {
    A: [8000], // delta 2000 -> ok
    B: [3000], // delta 7000 -> offline
    C: [6000], // delta 4000 -> late (1.5×=3000, 3×=6000)
    D: [],     // unknown
  };
  const result = fleetHealth(sensors, now, interval);
  assert.equal(result.ok, 1);
  assert.equal(result.late, 1);
  assert.equal(result.offline, 1);
  assert.equal(result.unknown, 1);
  assert.deepEqual(result.offlineIds, ['B']);
});

test('fleetHealth handles non‑object sensors gracefully', () => {
  const result = fleetHealth(null, 1000, 500);
  assert.deepEqual(result, {
    ok: 0,
    late: 0,
    offline: 0,
    unknown: 0,
    offlineIds: [],
  });
});
