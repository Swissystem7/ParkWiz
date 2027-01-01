(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function noShowRate(reservations) {
    if (!Array.isArray(reservations)) {
      return { rate: 0, counted: 0, noShows: 0 };
    }

    let counted = 0;
    let noShows = 0;

    for (const r of reservations) {
      if (!r || typeof r.status !== 'string') continue;
      if (r.status === 'used' || r.status === 'noshow') {
        counted += 1;
        if (r.status === 'noshow') noShows += 1;
      }
    }

    const rate = counted === 0 ? 0 : Number((noShows / counted).toFixed(3));
    return { rate, counted, noShows };
  }

  function penaltyTier(noShowCount) {
    if (!Number.isInteger(noShowCount) || noShowCount < 0) return 'none';
    if (noShowCount === 0) return 'none';
    if (noShowCount === 1) return 'warning';
    if (noShowCount <= 3) return 'fee';
    return 'suspended';
  }

  function penaltyAmount(noShowCount, baseFee) {
    if (penaltyTier(noShowCount) !== 'fee') return 0;
    if (typeof baseFee !== 'number' || !Number.isFinite(baseFee) || baseFee < 0) return 0;
    return Number((baseFee * noShowCount).toFixed(2));
  }

  return { noShowRate, penaltyTier, penaltyAmount };
});
