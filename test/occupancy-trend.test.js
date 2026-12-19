const test = require('node:test');
const assert = require('node:assert/strict');
const { occupancyTrend, movingAverage, forecastFull } = require('../src/lib/occupancy-trend');

const HOUR = 60 * 60 * 1000;
const T0 = 1700000000000;

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' should be close to ' + expected);
}

test('rising series reports rising with a positive least-squares slope', () => {
  const result = occupancyTrend([
    { ts: T0, occupied: 10, total: 100 },
    { ts: T0 + HOUR, occupied: 30, total: 100 },
    { ts: T0 + 2 * HOUR, occupied: 50, total: 100 },
  ]);
  assert.equal(result.direction, 'rising');
  close(result.slopePerHour, 0.2);
  close(result.first, 0.1);
  close(result.last, 0.5);
  close(result.change, 0.4);
  assert.equal(result.points.length, 3);
  close(result.points[1].ratio, 0.3);
});

test('falling series reports falling with a negative slope', () => {
  const result = occupancyTrend([
    { ts: T0, occupied: 80, total: 100 },
    { ts: T0 + HOUR, occupied: 50, total: 100 },
    { ts: T0 + 2 * HOUR, occupied: 20, total: 100 },
  ]);
  assert.equal(result.direction, 'falling');
  close(result.slopePerHour, -0.3);
  close(result.change, -0.6);
});

test('small end-to-end change is stable and opts.stableDelta is honoured', () => {
  const samples = [
    { ts: T0, occupied: 50, total: 100 },
    { ts: T0 + HOUR, occupied: 52, total: 100 },
    { ts: T0 + 2 * HOUR, occupied: 51, total: 100 },
  ];
  assert.equal(occupancyTrend(samples).direction, 'stable');
  close(occupancyTrend(samples).change, 0.01);
  assert.equal(occupancyTrend(samples, { stableDelta: 0.005 }).direction, 'rising');
});

test('unsorted input is sorted by timestamp before the trend is read', () => {
  const result = occupancyTrend([
    { ts: T0 + 2 * HOUR, occupied: 50, total: 100 },
    { ts: T0, occupied: 10, total: 100 },
    { ts: T0 + HOUR, occupied: 30, total: 100 },
  ]);
  assert.equal(result.direction, 'rising');
  assert.deepEqual(result.points.map((point) => point.ts), [T0, T0 + HOUR, T0 + 2 * HOUR]);
  close(result.first, 0.1);
  close(result.last, 0.5);
});

test('invalid samples are dropped and never reach points', () => {
  const result = occupancyTrend([
    null,
    'junk',
    {},
    { ts: 'not-a-date', occupied: 10, total: 100 },
    { ts: T0, occupied: NaN, total: 100 },
    { ts: T0, occupied: 10, total: 0 },
    { ts: T0, occupied: -1, total: 100 },
    { ts: T0, occupied: 10, total: 100 },
    { ts: T0 + HOUR, occupied: 60, total: 100 },
  ]);
  assert.equal(result.points.length, 2);
  assert.equal(result.direction, 'rising');
  close(result.change, 0.5);
});

test('fewer than two valid samples reports unknown', () => {
  assert.equal(occupancyTrend([]).direction, 'unknown');
  assert.equal(occupancyTrend(null).direction, 'unknown');
  const single = occupancyTrend([{ ts: T0, occupied: 10, total: 100 }]);
  assert.equal(single.direction, 'unknown');
  assert.equal(single.slopePerHour, 0);
  assert.equal(single.points.length, 1);
  close(single.first, 0.1);
  close(single.last, 0.1);
});

test('ISO string timestamps are parsed and ordered like milliseconds', () => {
  const result = occupancyTrend([
    { ts: '2026-01-01T02:00:00.000Z', occupied: 50, total: 100 },
    { ts: '2026-01-01T00:00:00.000Z', occupied: 10, total: 100 },
    { ts: '2026-01-01T01:00:00.000Z', occupied: 30, total: 100 },
  ]);
  assert.equal(result.direction, 'rising');
  close(result.slopePerHour, 0.2);
  assert.equal(result.points[0].ts, Date.parse('2026-01-01T00:00:00.000Z'));
});

test('movingAverage smooths ratios with a trailing window', () => {
  const samples = [
    { ts: T0, occupied: 0, total: 100 },
    { ts: T0 + HOUR, occupied: 50, total: 100 },
    { ts: T0 + 2 * HOUR, occupied: 100, total: 100 },
  ];
  const smoothed = movingAverage(samples, 2);
  assert.equal(smoothed.length, 3);
  close(smoothed[0], 0);
  close(smoothed[1], 0.25);
  close(smoothed[2], 0.75);
  const wider = movingAverage(samples, 3);
  close(wider[2], 0.5);
});

test('movingAverage returns an empty array for an invalid window', () => {
  const samples = [{ ts: T0, occupied: 10, total: 100 }];
  for (const bad of [0, -1, 1.5, NaN, '2', undefined, null]) {
    assert.deepEqual(movingAverage(samples, bad), []);
  }
  assert.deepEqual(movingAverage(null, 2), []);
});

test('forecastFull estimates minutes to the full ratio when rising', () => {
  const samples = [
    { ts: T0, occupied: 50, total: 100 },
    { ts: T0 + HOUR, occupied: 60, total: 100 },
  ];
  close(forecastFull(samples), 210);
  close(forecastFull(samples, { fullRatio: 0.7 }), 60);
});

test('forecastFull is null when not rising and zero once already full', () => {
  const falling = [
    { ts: T0, occupied: 60, total: 100 },
    { ts: T0 + HOUR, occupied: 50, total: 100 },
  ];
  assert.equal(forecastFull(falling), null);
  const flat = [
    { ts: T0, occupied: 50, total: 100 },
    { ts: T0 + HOUR, occupied: 50, total: 100 },
  ];
  assert.equal(forecastFull(flat), null);
  const full = [
    { ts: T0, occupied: 90, total: 100 },
    { ts: T0 + HOUR, occupied: 96, total: 100 },
  ];
  assert.equal(forecastFull(full), 0);
});

test('zero total never divides by zero in any export', () => {
  const onlyZero = [{ ts: T0, occupied: 0, total: 0 }];
  assert.equal(occupancyTrend(onlyZero).direction, 'unknown');
  assert.equal(forecastFull(onlyZero), null);
  assert.deepEqual(movingAverage(onlyZero, 2), []);
  const mixed = [
    { ts: T0, occupied: 0, total: 0 },
    { ts: T0, occupied: 50, total: 100 },
    { ts: T0 + HOUR, occupied: 60, total: 100 },
  ];
  close(forecastFull(mixed), 210);
});
