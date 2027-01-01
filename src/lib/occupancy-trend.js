// ParkWiz — occupancy trend, moving average and forecast-full logic.
//
// Pure, zero-dependency, UMD like the rest of src/lib: samples are passed in
// as { ts, occupied, total } (ts in milliseconds or as an ISO string), so this
// file reads no clock, no DOM and no network.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizOccupancyTrend = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MS_PER_HOUR = 60 * 60 * 1000;
  const DEFAULT_STABLE_DELTA = 0.05;
  const DEFAULT_FULL_RATIO = 0.95;

  // Only numbers and non-blank numeric strings count. Number('') and
  // Number(true) are 0 and 1, so a blank or boolean count must not read as a
  // real occupancy count.
  function num(value) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function tsMs(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string' && value.trim() !== '') {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }

  // Drop invalid samples and sort the rest by timestamp. A sample needs a
  // parseable timestamp, a positive total and a non-negative occupied count;
  // a zero total has no ratio, so it is invalid here rather than a crash.
  function normalizeSamples(samples) {
    if (!Array.isArray(samples)) return [];
    const points = [];
    for (const sample of samples) {
      if (!sample || typeof sample !== 'object' || Array.isArray(sample)) continue;
      const ts = tsMs(sample.ts);
      const occupied = num(sample.occupied);
      const total = num(sample.total);
      if (ts == null || occupied == null || total == null) continue;
      if (total <= 0 || occupied < 0) continue;
      points.push({ ts, occupied, total, ratio: occupied / total });
    }
    points.sort((a, b) => a.ts - b.ts);
    return points;
  }

  // Least-squares slope of the ratio per hour, with time measured from the
  // first point. Identical timestamps have no spread, so the slope is 0.
  function slopePerHourOf(points) {
    if (points.length < 2) return 0;
    const origin = points[0].ts;
    const xs = points.map((point) => (point.ts - origin) / MS_PER_HOUR);
    const meanX = xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const meanY = points.reduce((sum, point) => sum + point.ratio, 0) / points.length;
    let numerator = 0;
    let denominator = 0;
    for (let i = 0; i < points.length; i++) {
      const dx = xs[i] - meanX;
      numerator += dx * (points[i].ratio - meanY);
      denominator += dx * dx;
    }
    return denominator === 0 ? 0 : numerator / denominator;
  }

  function stableDeltaOf(opts) {
    const raw = opts && typeof opts === 'object' ? num(opts.stableDelta) : null;
    return raw != null && raw >= 0 ? raw : DEFAULT_STABLE_DELTA;
  }

  function fullRatioOf(opts) {
    const raw = opts && typeof opts === 'object' ? num(opts.fullRatio) : null;
    return raw != null ? raw : DEFAULT_FULL_RATIO;
  }

  function occupancyTrend(samples, opts) {
    const points = normalizeSamples(samples);
    if (points.length < 2) {
      const only = points.length === 1 ? points[0].ratio : null;
      return {
        direction: 'unknown',
        slopePerHour: 0,
        first: only,
        last: only,
        change: 0,
        points,
      };
    }
    const first = points[0].ratio;
    const last = points[points.length - 1].ratio;
    const change = last - first;
    const stableDelta = stableDeltaOf(opts);
    let direction = 'stable';
    if (Math.abs(change) >= stableDelta) direction = change > 0 ? 'rising' : 'falling';
    return {
      direction,
      slopePerHour: slopePerHourOf(points),
      first,
      last,
      change,
      points,
    };
  }

  function movingAverage(samples, windowSize) {
    if (!Number.isInteger(windowSize) || windowSize <= 0) return [];
    const points = normalizeSamples(samples);
    const ratios = points.map((point) => point.ratio);
    const out = [];
    for (let i = 0; i < ratios.length; i++) {
      const start = Math.max(0, i - windowSize + 1);
      let sum = 0;
      for (let j = start; j <= i; j++) sum += ratios[j];
      out.push(sum / (i - start + 1));
    }
    return out;
  }

  function forecastFull(samples, opts) {
    const points = normalizeSamples(samples);
    if (points.length < 2) return null;
    const fullRatio = fullRatioOf(opts);
    if (!Number.isFinite(fullRatio) || fullRatio > 1) return null;
    const last = points[points.length - 1].ratio;
    if (last >= fullRatio) return 0;
    const slopePerHour = slopePerHourOf(points);
    if (!(slopePerHour > 0)) return null;
    const minutes = ((fullRatio - last) / slopePerHour) * 60;
    return Number.isFinite(minutes) && minutes >= 0 ? minutes : null;
  }

  return { occupancyTrend, movingAverage, forecastFull };
});
