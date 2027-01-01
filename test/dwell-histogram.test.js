const test = require('node:test');
const assert = require('node:assert/strict');
const { computeDwells, buildHistogram, medianDwell } = require('../src/lib/dwell-histogram');

test('1. pairing: paired occupied=true and occupied=false compute correct minutes', () => {
  const t0 = 1000000;
  const t1 = t0 + 30 * 60 * 1000; // 30 minutes later
  const events = [
    { spotId: 'A1', occupied: true, ts: t0 },
    { spotId: 'A1', occupied: false, ts: t1 },
  ];
  const dwells = computeDwells(events);
  assert.equal(dwells.length, 1);
  assert.equal(dwells[0].spotId, 'A1');
  assert.equal(dwells[0].startTs, t0);
  assert.equal(dwells[0].endTs, t1);
  assert.equal(dwells[0].minutes, 30);
});

test('2. unsorted input: events out of order are sorted by timestamp before pairing', () => {
  const t0 = 1000000;
  const t1 = t0 + 15 * 60 * 1000;
  const events = [
    { spotId: 'B1', occupied: false, ts: t1 },
    { spotId: 'B1', occupied: true, ts: t0 },
  ];
  const dwells = computeDwells(events);
  assert.equal(dwells.length, 1);
  assert.equal(dwells[0].minutes, 15);
});

test('3. interleaved spots: multiple spots interleaved work independently', () => {
  const t0 = 1000000;
  const events = [
    { spotId: 'S1', occupied: true, ts: t0 },
    { spotId: 'S2', occupied: true, ts: t0 + 1000 },
    { spotId: 'S1', occupied: false, ts: t0 + 10 * 60 * 1000 },
    { spotId: 'S2', occupied: false, ts: t0 + 20 * 60 * 1000 },
  ];
  const dwells = computeDwells(events);
  assert.equal(dwells.length, 2);
  const s1Dwell = dwells.find(d => d.spotId === 'S1');
  const s2Dwell = dwells.find(d => d.spotId === 'S2');
  assert.equal(s1Dwell.minutes, 10);
  assert.equal(s2Dwell.minutes, (20 * 60 * 1000 - 1000) / 60000);
});

test('4. unpaired events: unpaired starts, ends, and duplicate states are skipped', () => {
  const t0 = 1000000;
  const events = [
    { spotId: 'X1', occupied: false, ts: t0 }, // unpaired end
    { spotId: 'X2', occupied: true, ts: t0 + 100 },
    { spotId: 'X2', occupied: true, ts: t0 + 200 }, // duplicate occupied=true
    { spotId: 'X2', occupied: false, ts: t0 + 10 * 60 * 1000 }, // completes X2
    { spotId: 'X3', occupied: true, ts: t0 + 300 }, // unpaired start (never freed)
  ];
  const dwells = computeDwells(events);
  assert.equal(dwells.length, 1);
  assert.equal(dwells[0].spotId, 'X2');
});

test('5. ISO and numeric timestamps: both numeric ms and ISO strings parse correctly', () => {
  const isoStart = '2026-12-16T10:00:00.000Z';
  const isoEnd = '2026-12-16T10:45:00.000Z';
  const events = [
    { spotId: 'ISO1', occupied: true, ts: isoStart },
    { spotId: 'ISO1', occupied: false, ts: isoEnd },
  ];
  const dwells = computeDwells(events);
  assert.equal(dwells.length, 1);
  assert.equal(dwells[0].minutes, 45);
});

test('6. bucket boundaries: value equal to an edge goes to the upper bucket', () => {
  // Edges default: [15, 30, 60, 120, 240]
  // Buckets:
  // 0: <15 (0 to 15)
  // 1: 15-30 (15 to 30)
  // 2: 30-60 (30 to 60)
  const dwells = [
    { minutes: 14.9 }, // bucket 0 (<15)
    { minutes: 15 },   // edge 15 -> upper bucket (15-30)
    { minutes: 30 },   // edge 30 -> upper bucket (30-60)
    { minutes: 60 },   // edge 60 -> upper bucket (60-120)
  ];
  const hist = buildHistogram(dwells);
  assert.equal(hist[0].count, 1); // <15
  assert.equal(hist[1].count, 1); // 15-30 (contains 15)
  assert.equal(hist[2].count, 1); // 30-60 (contains 30)
  assert.equal(hist[3].count, 1); // 60-120 (contains 60)
});

test('7. custom and invalid edges: accepts array of numbers or {edges}, and falls back on invalid', () => {
  const dwells = [{ minutes: 5 }, { minutes: 15 }, { minutes: 25 }];
  
  // Custom edges as array
  const histCustomArr = buildHistogram(dwells, [10, 20]);
  assert.equal(histCustomArr[0].label, '<10');
  assert.equal(histCustomArr[1].label, '10-20');
  assert.equal(histCustomArr[2].label, '20+');
  assert.equal(histCustomArr[0].count, 1); // 5
  assert.equal(histCustomArr[1].count, 1); // 15
  assert.equal(histCustomArr[2].count, 1); // 25

  // Custom edges as object
  const histCustomObj = buildHistogram(dwells, { edges: [10, 20] });
  assert.equal(histCustomObj[1].count, 1);

  // Invalid edges (non-ascending, non-numeric) falls back to default [15, 30, 60, 120, 240]
  const histInvalid = buildHistogram(dwells, [30, 10]);
  assert.equal(histInvalid[0].label, '<15');
});

test('8. median odd/even/empty: median calculation for odd, even, and empty arrays', () => {
  // Odd length: [10, 20, 30] -> median 20
  assert.equal(medianDwell([10, 20, 30]), 20);
  assert.equal(medianDwell([{ minutes: 10 }, { minutes: 20 }, { minutes: 30 }]), 20);

  // Even length: [10, 20, 30, 40] -> median (20+30)/2 = 25
  assert.equal(medianDwell([10, 20, 30, 40]), 25);

  // Rounded to 1 decimal: [10, 15] -> 12.5
  assert.equal(medianDwell([10, 15]), 12.5);

  // Empty or invalid input -> 0
  assert.equal(medianDwell([]), 0);
  assert.equal(medianDwell(null), 0);
  assert.equal(medianDwell([{ minutes: 'invalid' }]), 0);
});

test('9. malformed input: non-array, missing fields, non-finite timestamps handled safely', () => {
  assert.deepEqual(computeDwells(null), []);
  assert.deepEqual(computeDwells('not-an-array'), []);
  assert.deepEqual(computeDwells([{ spotId: 'A', occupied: true, ts: 'bad' }, null, {}]), []);

  const histMalformed = buildHistogram('not-an-array');
  assert.ok(Array.isArray(histMalformed));
  assert.equal(histMalformed.length, 6); // default fallback has 5 edges -> 6 buckets
});

test('9. Date timestamps, same-time ordering and unusable timestamps', () => {
  const t0 = new Date('2026-01-01T10:00:00Z');
  const t1 = new Date('2026-01-01T10:30:00Z');
  const dwells = computeDwells([
    { spotId: 'A', occupied: true, ts: t0 },
    // Same timestamp as the next event: original order decides (end first, then a new start).
    { spotId: 'A', occupied: false, ts: t1 },
    { spotId: 'A', occupied: true, ts: t1 },
    { spotId: 'B', occupied: true, ts: new Date('not a date') },
    { spotId: 'B', occupied: true, ts: true },
    { spotId: 'B', occupied: true, ts: null },
  ]);
  assert.equal(dwells.length, 1);
  assert.equal(dwells[0].spotId, 'A');
  assert.equal(dwells[0].minutes, 30);
});

test('10. histogram takes plain numbers, skips junk, and falls back on empty edges', () => {
  const hist = buildHistogram([5, 45, 'x', null, { minutes: NaN }], []);
  assert.equal(hist[0].label, '<15');
  assert.equal(hist[0].count, 1);
  assert.equal(hist[2].count, 1); // 45 -> 30-60
  const total = hist.reduce((s, b) => s + b.count, 0);
  assert.equal(total, 2);
});

test('11. a non-numeric edge falls back to the default edges', () => {
  const hist = buildHistogram([5], [10, 'abc']);
  assert.equal(hist[0].label, '<15');
});
