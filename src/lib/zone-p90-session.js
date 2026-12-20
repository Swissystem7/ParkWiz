/* eslint-disable strict */
// ParkWiz — compute the 90th percentile of completed session lengths per zone.
//
// The function is pure, deterministic and does not mutate its inputs.
// It follows the same module style as other lib files (CommonJS, strict mode).

('use strict');

/**
 * Compute the nearest‑rank 90th percentile session duration for each zone.
 *
 * @param {Array<{zone:string,startMs:number,endMs:number}>} sessions
 * @returns {Array<{zone:string,sessions:number,p90Ms:number}>}
 *   Sorted by p90Ms descending, then zone ascending.
 */
function zoneP90Session(sessions) {
  if (!Array.isArray(sessions)) return [];

  // Group valid durations by zone without mutating the original array.
  const byZone = Object.create(null);

  sessions.forEach((s) => {
    if (
      s == null ||
      typeof s.zone !== 'string' ||
      !s.zone.trim() ||
      typeof s.startMs !== 'number' ||
      typeof s.endMs !== 'number' ||
      !Number.isFinite(s.startMs) ||
      !Number.isFinite(s.endMs) ||
      s.endMs < s.startMs
    ) {
      return; // ignore invalid session
    }

    const zone = s.zone.trim();
    const dur = s.endMs - s.startMs; // duration in ms (can be 0)

    if (!byZone[zone]) byZone[zone] = [];
    byZone[zone].push(dur);
  });

  const result = [];
  for (const zone of Object.keys(byZone)) {
    const durs = byZone[zone].slice().sort((a, b) => a - b);
    const n = durs.length;
    if (n === 0) continue; // should not happen, but guard anyway
    const idx = Math.ceil(0.9 * n) - 1; // nearest‑rank index (0‑based)
    const p90 = durs[idx];
    result.push({ zone, sessions: n, p90Ms: p90 });
  }

  // Sort by p90 descending, then zone ascending.
  result.sort((a, b) => {
    const diff = b.p90Ms - a.p90Ms;
    if (diff !== 0) return diff;
    return a.zone.localeCompare(b.zone);
  });

  return result;
}

module.exports = { zoneP90Session };
