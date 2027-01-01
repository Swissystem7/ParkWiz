const test = require('node:test');
const assert = require('node:assert/strict');

const { computeTurnover, busiestSpots } = require('../src/lib/spot-turnover');

const MIN = 60000;

test('single stay counts one turnover with its duration', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'free', ts: 30 * MIN },
  ]);
  assert.deepEqual(result, {
    perSpot: { 'A-01': { turnovers: 1, avgStayMin: 30, maxStayMin: 30 } },
    totalTurnovers: 1,
    avgStayMin: 30,
  });
});

test('multiple stays average durations and track the maximum', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'free', ts: 10 * MIN },
    { spotId: 'A-01', state: 'occupied', ts: 20 * MIN },
    { spotId: 'A-01', state: 'free', ts: 50 * MIN },
    { spotId: 'B-02', state: 'occupied', ts: 0 },
    { spotId: 'B-02', state: 'free', ts: 60 * MIN },
  ]);
  assert.deepEqual(result.perSpot['A-01'], { turnovers: 2, avgStayMin: 20, maxStayMin: 30 });
  assert.deepEqual(result.perSpot['B-02'], { turnovers: 1, avgStayMin: 60, maxStayMin: 60 });
  assert.equal(result.totalTurnovers, 3);
  assert.equal(result.avgStayMin, (10 + 30 + 60) / 3);
});

test('unsorted events are sorted by ts per spot', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'free', ts: 40 * MIN },
    { spotId: 'A-01', state: 'occupied', ts: 10 * MIN },
  ]);
  assert.deepEqual(result.perSpot['A-01'], { turnovers: 1, avgStayMin: 30, maxStayMin: 30 });
  assert.equal(result.totalTurnovers, 1);
});

test('duplicate states in a row are ignored', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'occupied', ts: 5 * MIN },
    { spotId: 'A-01', state: 'free', ts: 20 * MIN },
    { spotId: 'A-01', state: 'free', ts: 25 * MIN },
  ]);
  assert.deepEqual(result.perSpot['A-01'], { turnovers: 1, avgStayMin: 20, maxStayMin: 20 });
});

test('free before any occupied does not count as a turnover', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'free', ts: 0 },
    { spotId: 'A-01', state: 'occupied', ts: 10 * MIN },
  ]);
  assert.deepEqual(result.perSpot['A-01'], { turnovers: 0, avgStayMin: 0, maxStayMin: 0 });
  assert.equal(result.totalTurnovers, 0);
  assert.equal(result.avgStayMin, 0);
});

test('invalid events are skipped', () => {
  const result = computeTurnover([
    null,
    'occupied',
    {},
    { spotId: '', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'taken', ts: 0 },
    { spotId: 'A-01', state: 'occupied', ts: 'not-a-date' },
    { spotId: 'A-01', state: 'occupied', ts: Number.NaN },
    { spotId: 'A-01', state: 'occupied' },
    { state: 'free', ts: 10 * MIN },
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'free', ts: 15 * MIN },
  ]);
  assert.deepEqual(result, {
    perSpot: { 'A-01': { turnovers: 1, avgStayMin: 15, maxStayMin: 15 } },
    totalTurnovers: 1,
    avgStayMin: 15,
  });
});

test('empty and non-array input returns zeros', () => {
  const expected = { perSpot: {}, totalTurnovers: 0, avgStayMin: 0 };
  assert.deepEqual(computeTurnover([]), expected);
  assert.deepEqual(computeTurnover(), expected);
  assert.deepEqual(computeTurnover(null), expected);
});

test('busiestSpots orders by turnovers and honours n', () => {
  const result = computeTurnover([
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'free', ts: 10 * MIN },
    { spotId: 'B-02', state: 'occupied', ts: 0 },
    { spotId: 'B-02', state: 'free', ts: 10 * MIN },
    { spotId: 'B-02', state: 'occupied', ts: 20 * MIN },
    { spotId: 'B-02', state: 'free', ts: 30 * MIN },
    { spotId: 'C-03', state: 'occupied', ts: 0 },
    { spotId: 'C-03', state: 'free', ts: 10 * MIN },
    { spotId: 'C-03', state: 'occupied', ts: 20 * MIN },
    { spotId: 'C-03', state: 'free', ts: 30 * MIN },
    { spotId: 'C-03', state: 'occupied', ts: 40 * MIN },
    { spotId: 'C-03', state: 'free', ts: 50 * MIN },
  ]);
  assert.deepEqual(busiestSpots(result), ['C-03', 'B-02', 'A-01']);
  assert.deepEqual(busiestSpots(result, 2), ['C-03', 'B-02']);
  assert.deepEqual(busiestSpots(result, 1), ['C-03']);
});

test('busiestSpots breaks ties by spotId', () => {
  const result = computeTurnover([
    { spotId: 'B-02', state: 'occupied', ts: 0 },
    { spotId: 'B-02', state: 'free', ts: 10 * MIN },
    { spotId: 'A-01', state: 'occupied', ts: 0 },
    { spotId: 'A-01', state: 'free', ts: 10 * MIN },
    { spotId: 'C-03', state: 'occupied', ts: 0 },
    { spotId: 'C-03', state: 'free', ts: 10 * MIN },
  ]);
  assert.deepEqual(busiestSpots(result), ['A-01', 'B-02', 'C-03']);
  assert.deepEqual(busiestSpots({ perSpot: {} }), []);
  assert.deepEqual(busiestSpots(null), []);
});

test('inputs are not mutated', () => {
  const events = [
    { spotId: 'A-01', state: 'free', ts: 20 * MIN },
    { spotId: 'A-01', state: 'occupied', ts: 0 },
  ];
  const snapshot = JSON.parse(JSON.stringify(events));
  const frozen = Object.freeze(events.map((e) => Object.freeze({ ...e })));
  computeTurnover(events);
  assert.deepEqual(events, snapshot);
  assert.equal(computeTurnover(frozen).totalTurnovers, 1);
});

test('Date timestamps are accepted and invalid Dates are ignored', () => {
  const base = Date.UTC(2026, 0, 1, 8, 0, 0);
  const withDates = computeTurnover([
    { spotId: 'A', state: 'occupied', ts: new Date(base) },
    { spotId: 'A', state: 'free', ts: new Date(base + 30 * 60000) },
    { spotId: 'A', state: 'occupied', ts: new Date('not a date') },
  ]);
  const withNumbers = computeTurnover([
    { spotId: 'A', state: 'occupied', ts: base },
    { spotId: 'A', state: 'free', ts: base + 30 * 60000 },
  ]);
  assert.deepEqual(withDates, withNumbers);
});
