const test = require('node:test');
const assert = require('node:assert/strict');
const h = require('../src/lib/heuristic');

const EMPTY_STATS = { mean: 0, variance: 0, n: 0, median: 0, mad: 0, p10: 0, p90: 0 };
const SPOT = { x: 0.0625, y: 0.075, w: 0.135, h: 0.35 };
const SPOT_RECT = { x: 50, y: 36, w: 108, h: 168 };

test('classifyLighting honours the exact luma thresholds and junk input', () => {
  assert.equal(h.DUSK_LUMA_MIN, 35);
  assert.equal(h.DAY_LUMA_MIN, 70);
  assert.equal(h.classifyLighting(34), 'night');
  assert.equal(h.classifyLighting(35), 'dusk');
  assert.equal(h.classifyLighting(69), 'dusk');
  assert.equal(h.classifyLighting(70), 'day');
  assert.equal(h.classifyLighting(0), 'night');
  assert.equal(h.classifyLighting(-10), 'night');
  assert.equal(h.classifyLighting(NaN), 'day');
  assert.equal(h.classifyLighting(Infinity), 'day');
  assert.equal(h.classifyLighting(-Infinity), 'day');
  assert.equal(h.classifyLighting(undefined), 'day');
  assert.equal(h.classifyLighting('x'), 'day');
  assert.equal(h.classifyLighting(null), 'night');
  assert.equal(h.classifyLighting('50'), 'dusk');
});

test('luma coerces channel inputs through Number()', () => {
  assert.ok(Math.abs(h.luma('255', '255', '255') - 255) < 1e-9);
  assert.equal(h.luma(null, null, null), 0);
  assert.equal(h.luma('', 0, 0), 0);
  assert.ok(Number.isNaN(h.luma(undefined, 0, 0)));
  assert.ok(Number.isNaN(h.luma('x', 0, 0)));
});

test('percentile tolerates empty input and clamps the percentile', () => {
  assert.equal(h.percentile([], 0.5), 0);
  assert.equal(h.percentile(null, 0.5), 0);
  assert.equal(h.percentile(undefined), 0);
  assert.equal(h.percentile([7], 0.9), 7);
  assert.equal(h.percentile([10, 20, 30], 0), 10);
  assert.equal(h.percentile([10, 20, 30], 1), 30);
  assert.equal(h.percentile([10, 20, 30], -0.5), 10);
  assert.equal(h.percentile([10, 20, 30], 1.5), 30);
  assert.equal(h.percentile([10, 20], 0.5), 15);
  assert.equal(h.percentile([0, 100], 0.25), 25);
  assert.equal(h.percentile([10, 20, 30], '0.5'), 20);
});

test('lightingGain guards non-finite and near-zero current means', () => {
  assert.equal(h.lightingGain(50, 100), 2);
  assert.equal(h.lightingGain(100, 50), 0.5);
  assert.equal(h.lightingGain(100, 0), 0);
  assert.equal(h.lightingGain('50', '100'), 2);
  assert.equal(h.lightingGain(1, 100), 1);
  assert.equal(h.lightingGain(0, 100), 1);
  assert.equal(h.lightingGain(0.5, 100), 1);
  assert.equal(h.lightingGain(-5, 100), 1);
  assert.equal(h.lightingGain(NaN, 100), 1);
  assert.equal(h.lightingGain(50, NaN), 1);
  assert.equal(h.lightingGain(undefined, 100), 1);
  assert.equal(h.lightingGain(Infinity, 100), 1);
  assert.equal(h.lightingGain(50, Infinity), 1);
});

test('statsFromSamples rejects non-arrays and summarises tiny inputs', () => {
  for (const junk of [null, undefined, 'x', 42, {}]) {
    assert.deepEqual(h.statsFromSamples(junk), EMPTY_STATS);
  }
  assert.deepEqual(h.statsFromSamples([]), EMPTY_STATS);
  assert.deepEqual(h.statsFromSamples([42]), {
    mean: 42, variance: 0, n: 1, median: 42, mad: 0, p10: 42, p90: 42,
  });
  const pair = h.statsFromSamples([0, 100]);
  assert.equal(pair.mean, 50);
  assert.equal(pair.variance, 2500);
  assert.equal(pair.n, 2);
  assert.equal(pair.median, 50);
  assert.equal(pair.mad, 50);
  assert.equal(pair.p10, 10);
  assert.equal(pair.p90, 90);
});

test('lumaSamples tolerates junk buffers, bad strides and non-finite pixels', () => {
  assert.deepEqual(h.lumaSamples(null), []);
  assert.deepEqual(h.lumaSamples(undefined), []);
  assert.deepEqual(h.lumaSamples([]), []);
  assert.deepEqual(h.lumaSamples({}), []);
  assert.deepEqual(h.lumaSamples(new Uint8ClampedArray(3)), []);
  assert.equal(h.statsFromRgba(new Uint8ClampedArray(3)).n, 0);
  assert.deepEqual(h.lumaSamples([NaN, 0, 0, 255, Infinity, 0, 0, 255, 100, 100, 100, 255], 4), [100]);
  const data = new Uint8ClampedArray(64).fill(10);
  for (const stride of [0, -8, NaN, Infinity, undefined]) {
    assert.equal(h.lumaSamples(data, stride).length, 4);
  }
  assert.equal(h.lumaSamples(data, 5.5).length, 16);
  assert.equal(h.lumaSamples(data, '8').length, 8);
  assert.equal(h.lumaSamples(data, 1000).length, 1);
});

test('spotPixelRect floors fractional dimensions and coerces numeric strings', () => {
  assert.deepEqual(h.spotPixelRect(SPOT, 800.9, 480.9), SPOT_RECT);
  assert.deepEqual(h.spotPixelRect(SPOT, '800', '480'), SPOT_RECT);
  assert.equal(h.spotPixelRect(SPOT, -800, 480), null);
  assert.equal(h.spotPixelRect(SPOT, 800, -1), null);
});

test('spotPixelRect rejects spots ending on the frame edge or lacking fields', () => {
  assert.equal(h.spotPixelRect({ x: -0.2, y: 0.1, w: 0.2, h: 0.2 }, 800, 480), null);
  assert.equal(h.spotPixelRect({ x: 0.1, y: -0.2, w: 0.2, h: 0.2 }, 800, 480), null);
  assert.equal(h.spotPixelRect({ x: 0.1, y: 0.1 }, 800, 480), null);
  assert.equal(h.spotPixelRect({}, 800, 480), null);
  assert.equal(h.spotPixelRect({ x: 0.1, y: 0.1, w: Infinity, h: 0.1 }, 800, 480), null);
  assert.equal(h.spotPixelRect(0, 800, 480), null);
  assert.equal(h.spotPixelRect(undefined, 800, 480), null);
});

test('normalizedContrastScore estimates a missing mad and range from std', () => {
  const flat = { mean: 100, variance: 0, mad: 0, p10: 100, p90: 100 };
  const r = h.normalizedContrastScore({ mean: 100, variance: 100 }, flat);
  assert.equal(r.gain, 1);
  assert.equal(r.dStd, 10);
  assert.equal(r.dMad, 8);
  assert.equal(r.dRange, 20);
  assert.ok(Math.abs(r.score - 11.8) < 1e-9);
  const noP10 = h.normalizedContrastScore({ mean: 100, variance: 100, mad: 5, p90: 130 }, flat);
  assert.equal(noP10.dMad, 5);
  assert.equal(noP10.dRange, 20);
  assert.ok(Math.abs(noP10.score - 10.75) < 1e-9);
  const noP90 = h.normalizedContrastScore({ mean: 100, variance: 100, mad: 5, p10: 70 }, flat);
  assert.equal(noP90.dRange, 20);
});

test('normalizedContrastScore tolerates empty stats and throws on null stats', () => {
  assert.deepEqual(h.normalizedContrastScore({}, {}), {
    score: 0, gain: 1, dStd: 0, dMad: 0, dRange: 0,
  });
  assert.throws(() => h.normalizedContrastScore(null, { mean: 100, variance: 1 }), TypeError);
  assert.throws(() => h.normalizedContrastScore({ mean: 100, variance: 1 }, null), TypeError);
});

test('backgroundSubtract requires eight paired samples', () => {
  assert.equal(h.backgroundSubtract([1, 2, 3], [1, 2, 3], 'day'), null);
  assert.equal(h.backgroundSubtract(Array(7).fill(100), Array(7).fill(100), 'day'), null);
  assert.equal(h.backgroundSubtract(Array(8).fill(100), Array(3).fill(100), 'day'), null);
  assert.equal(h.backgroundSubtract(null, null, 'day'), null);
  assert.equal(h.backgroundSubtract('x', Array(8).fill(100), 'day'), null);
  assert.deepEqual(h.backgroundSubtract(Array(8).fill(100), Array(8).fill(100), 'day'), {
    n: 8, changed: 0, fraction: 0, gain: 1,
    delta: h.BG_PIXEL_DELTA, cutoff: h.BG_FRACTION_DAY, occupied: false,
  });
});

test('backgroundSubtract picks its delta and cutoff per lighting', () => {
  const emp = Array(10).fill(100);
  const cur = [118, 118, 118, 118, 118, 82, 82, 82, 82, 82];
  const night = h.backgroundSubtract(cur, emp, 'night');
  assert.equal(night.delta, h.BG_PIXEL_DELTA_NIGHT);
  assert.equal(night.cutoff, h.BG_FRACTION_NIGHT);
  assert.equal(night.changed, 10);
  assert.equal(night.fraction, 1);
  assert.equal(night.gain, 1);
  assert.equal(night.occupied, true);
  const day = h.backgroundSubtract(cur, emp, 'day');
  assert.equal(day.delta, h.BG_PIXEL_DELTA);
  assert.equal(day.changed, 0);
  assert.equal(day.occupied, false);
  assert.equal(h.backgroundSubtract(cur, emp, 'dusk').cutoff, 0.2);
  assert.equal(h.backgroundSubtract(cur, emp, 'dusk').delta, h.BG_PIXEL_DELTA);
  const weird = h.backgroundSubtract(cur, emp, 'weird');
  assert.equal(weird.cutoff, h.BG_FRACTION_DAY);
  assert.equal(weird.delta, h.BG_PIXEL_DELTA);
});

test('backgroundSubtract flags a run sitting exactly on the day cutoff', () => {
  const run = (changed) => {
    const emp = Array(100).fill(100);
    const cur = Array(100).fill(100);
    for (let i = 0; i < changed; i++) cur[i] = 200;
    return h.backgroundSubtract(cur, emp, 'day');
  };
  const at = run(18);
  assert.equal(at.changed, 18);
  assert.equal(at.fraction, 0.18);
  assert.equal(at.occupied, true);
  assert.equal(run(17).occupied, false);
});

test('estimateOccupied rejects stats missing a finite mean or variance', () => {
  for (const cur of [undefined, { mean: 100 }, { variance: 10 }, { mean: 100, variance: NaN }, { mean: NaN, variance: 10 }]) {
    assert.equal(h.estimateOccupied(cur), null);
  }
});

test('estimateOccupied infers lighting when opts omit it', () => {
  const night = h.estimateOccupied({ mean: 20, variance: 10, mad: 2 }, null);
  assert.equal(night.lighting, 'night');
  assert.equal(night.method, 'absolute-threshold');
  assert.equal(night.confidence, h.CONF_ABSOLUTE_NIGHT);
  assert.equal(night.occupied, false);
  const day = h.estimateOccupied({ mean: 130, variance: 40, mad: 4 }, null);
  assert.equal(day.lighting, 'day');
  assert.equal(day.confidence, h.CONF_ABSOLUTE);
  assert.equal(day.occupied, false);
});

test('estimateOccupied dusk absolute fallback honours mean and variance cutoffs', () => {
  const hit = h.estimateOccupied({ mean: 50, variance: 100, mad: 5 }, null, { lighting: 'dusk' });
  assert.equal(hit.method, 'absolute-threshold');
  assert.equal(hit.lighting, 'dusk');
  assert.equal(hit.confidence, h.CONF_ABSOLUTE);
  assert.equal(hit.occupied, true);
  assert.equal(hit.score, 7.5);
  assert.equal(h.estimateOccupied({ mean: 80, variance: 100, mad: 5 }, null, { lighting: 'dusk' }).occupied, false);
  assert.equal(h.estimateOccupied({ mean: 55, variance: 700, mad: 5 }, null, { lighting: 'dusk' }).occupied, false);
  assert.equal(h.estimateOccupied({ mean: 80, variance: 701, mad: 5 }, null, { lighting: 'dusk' }).occupied, true);
});

test('estimateOccupied night absolute fallback honours variance and MAD cutoffs', () => {
  const madOnly = h.estimateOccupied({ mean: 20, variance: 100, mad: 12 }, null, { lighting: 'night' });
  assert.equal(madOnly.occupied, true);
  assert.equal(madOnly.score, 14.5);
  assert.equal(madOnly.confidence, h.CONF_ABSOLUTE_NIGHT);
  assert.equal(h.estimateOccupied({ mean: 20, variance: 100, mad: 11 }, null, { lighting: 'night' }).occupied, false);
  assert.equal(h.estimateOccupied({ mean: 20, variance: 380, mad: 2 }, null, { lighting: 'night' }).occupied, false);
  assert.equal(h.estimateOccupied({ mean: 20, variance: 381, mad: 2 }, null, { lighting: 'night' }).occupied, true);
  assert.equal(h.estimateOccupied({ mean: 20, variance: 300 }, null, { lighting: 'night' }).occupied, true);
});

test('estimateOccupied night normalized cutoff is looser than the day cutoff', () => {
  const emp = { mean: 100, variance: 100, mad: 10, p10: 90, p90: 110 };
  const cur = { mean: 100, variance: 289, mad: 17, p10: 83, p90: 117 };
  const night = h.estimateOccupied(cur, emp, { lighting: 'night' });
  const day = h.estimateOccupied(cur, emp, { lighting: 'day' });
  assert.equal(night.method, 'vs-empty-normalized');
  assert.ok(Math.abs(night.score - 8.75) < 1e-9);
  assert.equal(night.occupied, true);
  assert.equal(day.occupied, false);
});

test('estimateOccupied falls back when the preferred empty reference is invalid', () => {
  const stats = { mean: 30, variance: 100, mad: 5, p10: 25, p90: 35 };
  const r = h.estimateOccupied(stats, stats, { lighting: 'night', emptyNight: { mean: 'x', variance: 1 } });
  assert.equal(r.method, 'vs-empty-normalized');
  assert.equal(r.occupied, false);
  const abs = h.estimateOccupied({ mean: 130, variance: 40, mad: 4 }, { mean: NaN, variance: 1 }, { lighting: 'day' });
  assert.equal(abs.method, 'absolute-threshold');
  assert.equal(abs.confidence, h.CONF_ABSOLUTE);
  assert.equal(abs.occupied, false);
});

test('estimateOccupied falls through to normalized contrast when samples are too few', () => {
  const stats = { mean: 100, variance: 100, mad: 10, p10: 90, p90: 110 };
  const r = h.estimateOccupied(stats, stats, {
    lighting: 'day', curSamples: [100, 100, 100, 100], emptySamples: [100, 100, 100, 100],
  });
  assert.equal(r.method, 'vs-empty-normalized');
  assert.equal(r.occupied, false);
});

test('estimateOccupied at night prefers emptyNightSamples over emptySamples', () => {
  const r = h.estimateOccupied(
    { mean: 30, variance: 10, mad: 2, p10: 28, p90: 32 },
    { mean: 200, variance: 10, mad: 2, p10: 198, p90: 202 },
    {
      lighting: 'night',
      curSamples: Array(16).fill(30),
      emptySamples: Array(16).fill(200),
      emptyNightSamples: Array(16).fill(30),
    },
  );
  assert.equal(r.method, 'bg-subtract-normalized');
  assert.equal(r.confidence, h.CONF_BG_SUBTRACT);
  assert.equal(r.occupied, false);
});

test('estimateOccupiedLegacy returns null for invalid current stats', () => {
  const emp = { mean: 100, variance: 100 };
  const invalid = [null, undefined, {}, { mean: 100 }, { variance: 10 }, { mean: 'x', variance: 1 },
    { mean: 100, variance: NaN }, { mean: Infinity, variance: 1 }, { mean: 100, variance: Infinity }];
  for (const cur of invalid) assert.equal(h.estimateOccupiedLegacy(cur, emp), null);
});

test('estimateOccupiedLegacy brackets its cutoffs and absolute boundaries', () => {
  const emp = { mean: 100, variance: 100 };
  const below = h.estimateOccupiedLegacy({ mean: 100, variance: 2401 }, emp);
  assert.equal(below.method, 'vs-empty-frame');
  assert.equal(below.occupied, false);
  assert.ok(Math.abs(below.score - 13.65) < 1e-9);
  const above = h.estimateOccupiedLegacy({ mean: 100, variance: 2601 }, emp);
  assert.equal(above.occupied, true);
  assert.ok(Math.abs(above.score - 14.35) < 1e-9);
  const edge = h.estimateOccupiedLegacy({ mean: 95, variance: 900 }, null);
  assert.equal(edge.method, 'absolute-threshold');
  assert.equal(edge.confidence, h.CONF_ABSOLUTE);
  assert.equal(edge.occupied, false);
  assert.equal(edge.score, 7.5);
  assert.equal(h.estimateOccupiedLegacy({ mean: 94, variance: 900 }, null).occupied, true);
  assert.equal(h.estimateOccupiedLegacy({ mean: 120, variance: 901 }, null).occupied, true);
});

test('estimateLot tolerates empty and junk item lists', () => {
  for (const items of [[], null, undefined, 'junk', 42, {}]) {
    const lot = h.estimateLot(items);
    assert.equal(lot.total, 0);
    assert.equal(lot.occupied, 0);
    assert.equal(lot.confidence, 0);
    assert.equal(lot.lighting, 'day');
    assert.equal(lot.source, 'heuristic-occupancy');
    assert.deepEqual(lot.estimates, []);
  }
});

test('estimateLot honours globalMean only when no spot mean is valid', () => {
  assert.equal(h.estimateLot([], { globalMean: 20 }).lighting, 'night');
  assert.equal(h.estimateLot([], { globalMean: 0 }).lighting, 'night');
  assert.equal(h.estimateLot([], { globalMean: 50 }).lighting, 'dusk');
  assert.equal(h.estimateLot([{ id: 'a', cur: null }], { globalMean: 20 }).lighting, 'night');
});

test('estimateLot reports null and cur-less items as unknown', () => {
  const lot = h.estimateLot([null], { lighting: 'day' });
  assert.deepEqual(lot.estimates[0], {
    occupied: false, method: 'unknown', confidence: 0, heuristic: true, lighting: 'day',
  });
  const ghost = h.estimateLot([{ id: 'ghost' }], { lighting: 'dusk' });
  assert.deepEqual(ghost.estimates[0], {
    id: 'ghost', occupied: false, score: 0, method: 'unknown', confidence: 0, lighting: 'dusk', heuristic: true,
  });
});

test('estimateLot averages confidences including unknown spots', () => {
  const lot = h.estimateLot([
    { id: 'a', cur: { mean: 130, variance: 40, mad: 4 } },
    { id: 'b', cur: null },
  ], { lighting: 'day' });
  assert.equal(lot.total, 2);
  assert.equal(lot.occupied, 0);
  assert.equal(lot.confidence, 0.125);
  assert.equal(lot.estimates[0].method, 'absolute-threshold');
  assert.equal(lot.estimates[1].method, 'unknown');
});

test('methodLabelHe labels every known method and unknown junk', () => {
  assert.equal(h.methodLabelHe('bg-subtract-normalized'), 'חיסור רקע מנורמל-תאורה');
  assert.equal(h.methodLabelHe('vs-empty-normalized'), 'השוואה לפריים ריק אחרי נרמול תאורה');
  assert.equal(h.methodLabelHe('vs-empty-frame'), 'השוואת בהירות לפריים ריק (v1)');
  assert.equal(h.methodLabelHe('absolute-threshold'), 'סף מוחלט לפי תאורה');
  for (const junk of ['neural-net', '', null, undefined]) {
    assert.equal(h.methodLabelHe(junk), 'לא ידוע');
  }
});

test('confidenceLabel buckets sit on the documented thresholds', () => {
  assert.equal(h.confidenceLabel(0.58), 'high');
  assert.equal(h.confidenceLabel(0.57), 'medium');
  assert.equal(h.confidenceLabel(0.449), 'low');
  assert.equal(h.confidenceLabel(Infinity), 'low');
  assert.equal(h.confidenceLabel('0.9'), 'high');
});
