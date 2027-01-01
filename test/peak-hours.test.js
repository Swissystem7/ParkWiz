const test = require('node:test');
const assert = require('node:assert/strict');
const { hourlyProfile, findPeakHours } = require('../src/lib/peak-hours.js');

test('hourlyProfile computes single hour average', () => {
  const profile = hourlyProfile([{ hour: 8, occupied: 8, capacity: 10 }]);
  assert.equal(profile.length, 24);
  assert.deepEqual(profile[8], { hour: 8, samples: 1, avgRate: 0.8 });
  assert.deepEqual(profile[7], { hour: 7, samples: 0, avgRate: 0 });
});

test('hourlyProfile averages several samples per hour and rounds to 3 decimals', () => {
  const samples = [
    { hour: 10, occupied: 1, capacity: 3 },
    { hour: 10, occupied: 1, capacity: 2 },
    { hour: 11, occupied: 2, capacity: 3 },
  ];
  const profile = hourlyProfile(samples);
  assert.deepEqual(profile[10], { hour: 10, samples: 2, avgRate: 0.417 });
  assert.deepEqual(profile[11], { hour: 11, samples: 1, avgRate: 0.667 });
});

test('hourlyProfile skips invalid samples', () => {
  const samples = [
    { hour: -1, occupied: 5, capacity: 10 },
    { hour: 24, occupied: 5, capacity: 10 },
    { hour: 8.5, occupied: 5, capacity: 10 },
    { hour: '9', occupied: 5, capacity: 10 },
    { hour: null, occupied: 5, capacity: 10 },
    { hour: 9, occupied: 5, capacity: 0 },
    { hour: 9, occupied: 5, capacity: -2 },
    { hour: 9, occupied: -1, capacity: 10 },
    { hour: 9, occupied: 11, capacity: 10 },
    { hour: 9, occupied: Number.NaN, capacity: 10 },
    { hour: 9, occupied: null, capacity: 10 },
    null,
    undefined,
    {},
    { hour: 9, occupied: 5, capacity: 10 },
  ];
  const profile = hourlyProfile(samples);
  assert.equal(profile[0].samples, 0);
  assert.deepEqual(profile[9], { hour: 9, samples: 1, avgRate: 0.5 });
});

test('hourlyProfile always returns 24 entries in hour order 0..23', () => {
  const profile = hourlyProfile([]);
  assert.equal(profile.length, 24);
  for (let h = 0; h < 24; h += 1) {
    assert.deepEqual(profile[h], { hour: h, samples: 0, avgRate: 0 });
  }
});

test('findPeakHours respects threshold boundary', () => {
  const samples = [
    { hour: 12, occupied: 84, capacity: 100 },
    { hour: 13, occupied: 85, capacity: 100 },
    { hour: 14, occupied: 86, capacity: 100 },
  ];
  const res = findPeakHours(samples, 0.85);
  assert.deepEqual(res.peakHours, [13, 14]);
  assert.equal(res.busiest, 14);
});

test('findPeakHours defaults threshold to 0.85', () => {
  const samples = [
    { hour: 8, occupied: 849, capacity: 1000 },
    { hour: 9, occupied: 850, capacity: 1000 },
  ];
  const res = findPeakHours(samples);
  assert.deepEqual(res.peakHours, [9]);
  assert.equal(res.busiest, 9);
  assert.deepEqual(res.ranges, [{ from: 9, to: 9 }]);
});

test('findPeakHours busiest tie goes to earliest hour', () => {
  const samples = [
    { hour: 18, occupied: 90, capacity: 100 },
    { hour: 10, occupied: 90, capacity: 100 },
    { hour: 14, occupied: 90, capacity: 100 },
  ];
  const res = findPeakHours(samples, 0.8);
  assert.equal(res.busiest, 10);
  assert.deepEqual(res.peakHours, [10, 14, 18]);
});

test('findPeakHours merges consecutive peak hours into ranges', () => {
  const samples = [
    { hour: 8, occupied: 90, capacity: 100 },
    { hour: 9, occupied: 95, capacity: 100 },
    { hour: 11, occupied: 90, capacity: 100 },
    { hour: 14, occupied: 90, capacity: 100 },
    { hour: 15, occupied: 90, capacity: 100 },
    { hour: 16, occupied: 90, capacity: 100 },
  ];
  const res = findPeakHours(samples, 0.85);
  assert.deepEqual(res.peakHours, [8, 9, 11, 14, 15, 16]);
  assert.equal(res.busiest, 9);
  assert.deepEqual(res.ranges, [
    { from: 8, to: 9 },
    { from: 11, to: 11 },
    { from: 14, to: 16 },
  ]);
});

test('findPeakHours returns empty peakHours and ranges when no hour meets threshold', () => {
  const samples = [
    { hour: 8, occupied: 20, capacity: 100 },
    { hour: 12, occupied: 50, capacity: 100 },
  ];
  const res = findPeakHours(samples, 0.85);
  assert.deepEqual(res.peakHours, []);
  assert.equal(res.busiest, 12);
  assert.deepEqual(res.ranges, []);
});

test('hourlyProfile and findPeakHours handle non-array input', () => {
  for (const bad of [null, undefined, 'not-an-array', 42, { hour: 8 }]) {
    const profile = hourlyProfile(bad);
    assert.equal(profile.length, 24);
    assert.ok(profile.every((e, i) => e.hour === i && e.samples === 0 && e.avgRate === 0));

    const res = findPeakHours(bad);
    assert.deepEqual(res, { peakHours: [], busiest: null, ranges: [] });
  }
});
