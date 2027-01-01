// ParkWiz - parking lot fill rate and time-to-full estimator.
//
// Estimates occupancy velocity from recent { tMs, occupied } samples,
// projects minutes until full capacity, and classifies the fill trend.
// Malformed samples are skipped rather than poisoning the calculation.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const MS_PER_MINUTE = 60_000;
  const TREND_THRESHOLD = 0.1;

  function isWellFormedSample(sample) {
    return (
      !!sample &&
      typeof sample === 'object' &&
      Number.isFinite(sample.tMs) &&
      Number.isFinite(sample.occupied)
    );
  }

  function getSortedValidSamples(samples) {
    if (!Array.isArray(samples)) return [];
    return samples.filter(isWellFormedSample).sort((a, b) => a.tMs - b.tMs);
  }

  function fillRatePerMinute(samples) {
    const valid = getSortedValidSamples(samples);
    if (valid.length < 2) return null;
    const first = valid[0];
    const last = valid[valid.length - 1];
    const elapsedMs = last.tMs - first.tMs;
    if (elapsedMs <= 0) return null;
    const rawRate = ((last.occupied - first.occupied) * MS_PER_MINUTE) / elapsedMs;
    const rounded = Number(rawRate.toFixed(3));
    return rounded === 0 ? 0 : rounded;
  }

  function minutesToFull(samples, capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) return null;
    const valid = getSortedValidSamples(samples);
    if (valid.length < 2) return null;
    const first = valid[0];
    const last = valid[valid.length - 1];
    const elapsedMs = last.tMs - first.tMs;
    if (elapsedMs <= 0) return null;
    if (last.occupied >= capacity) return 0;
    const deltaOccupied = last.occupied - first.occupied;
    const roundedRate = Number(((deltaOccupied * MS_PER_MINUTE) / elapsedMs).toFixed(3));
    if (roundedRate <= 0) return null;
    const remaining = capacity - last.occupied;
    return Math.ceil((remaining * elapsedMs) / (deltaOccupied * MS_PER_MINUTE));
  }

  function fillTrend(rate) {
    if (rate === null || !Number.isFinite(rate)) return 'unknown';
    if (rate > TREND_THRESHOLD) return 'filling';
    if (rate < -TREND_THRESHOLD) return 'draining';
    return 'steady';
  }

  return { fillRatePerMinute, minutesToFull, fillTrend };
});
