// ParkWiz — sensor flapping detection.
// Pure functions, zero dependencies, UMD pattern.
//
// A parking stall sensor that flips between 'occupied' and 'free' repeatedly
// within a short window is usually noisy (shadow, glare, loose mount, bad loop)
// rather than seeing real cars come and go. detectFlapping() flags spots whose
// state changes hit a threshold inside any sliding time window.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizSpotFlapping = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const DEFAULT_WINDOW_MS = 600000;
  const DEFAULT_MIN_CHANGES = 4;

  function isValidState(state) {
    return state === 'occupied' || state === 'free';
  }

  function isValidSpotId(spotId) {
    return typeof spotId === 'string' && spotId.trim().length > 0;
  }

  function resolveWindowMs(opts) {
    if (!opts || opts.windowMs === undefined) return DEFAULT_WINDOW_MS;
    const value = Number(opts.windowMs);
    return Number.isFinite(value) && value >= 0 ? value : DEFAULT_WINDOW_MS;
  }

  function resolveMinChanges(opts) {
    if (!opts || opts.minChanges === undefined) return DEFAULT_MIN_CHANGES;
    const value = Math.trunc(Number(opts.minChanges));
    return Number.isFinite(value) && value >= 1 ? value : DEFAULT_MIN_CHANGES;
  }

  function maxChangesInWindow(changeTimes, windowMs) {
    let left = 0;
    let maxChanges = 0;
    for (let right = 0; right < changeTimes.length; right += 1) {
      while (changeTimes[right] - changeTimes[left] > windowMs) {
        left += 1;
      }
      const count = right - left + 1;
      if (count > maxChanges) maxChanges = count;
    }
    return maxChanges;
  }

  /**
   * Detect spots whose sensor state flaps too often within a sliding window.
   *
   * @param {Array<{spotId: string, state: 'occupied'|'free', ts: number}>} events
   * @param {{windowMs?: number, minChanges?: number}} [opts]
   * @returns {Array<{spotId: string, maxChanges: number}>}
   */
  function detectFlapping(events, opts) {
    if (!Array.isArray(events) || events.length === 0) return [];

    const options = opts && typeof opts === 'object' ? opts : {};
    const windowMs = resolveWindowMs(options);
    const minChanges = resolveMinChanges(options);

    const bySpot = new Map();
    for (const ev of events) {
      if (!ev || typeof ev !== 'object') continue;
      if (!isValidSpotId(ev.spotId)) continue;
      if (!isValidState(ev.state)) continue;
      if (typeof ev.ts !== 'number' || !Number.isFinite(ev.ts)) continue;

      let list = bySpot.get(ev.spotId);
      if (!list) {
        list = [];
        bySpot.set(ev.spotId, list);
      }
      list.push({ state: ev.state, ts: ev.ts });
    }

    const flapping = [];
    for (const [spotId, list] of bySpot.entries()) {
      if (list.length < 2) continue;
      list.sort((a, b) => a.ts - b.ts);

      const changeTimes = [];
      let prevState = list[0].state;
      for (let i = 1; i < list.length; i += 1) {
        const cur = list[i];
        if (cur.state === prevState) continue;
        changeTimes.push(cur.ts);
        prevState = cur.state;
      }

      if (changeTimes.length < minChanges) continue;
      const maxChanges = maxChangesInWindow(changeTimes, windowMs);
      if (maxChanges >= minChanges) {
        flapping.push({ spotId, maxChanges });
      }
    }

    flapping.sort((a, b) => {
      if (b.maxChanges !== a.maxChanges) return b.maxChanges - a.maxChanges;
      if (a.spotId < b.spotId) return -1;
      if (a.spotId > b.spotId) return 1;
      return 0;
    });

    return flapping;
  }

  return {
    DEFAULT_WINDOW_MS,
    DEFAULT_MIN_CHANGES,
    detectFlapping,
  };
});
