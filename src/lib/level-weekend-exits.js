/* eslint-disable no-var */
/* eslint-disable strict */
// Splits parking exits into weekend and weekday counts per level.
// Pure function, no side‑effects, suitable for Node/CommonJS.

/** 
 * Compute weekend vs. weekday exit counts per parking level.
 *
 * @param {Array<{level:any, endWeekday:any}>} sessions - Array of exit records.
 *   Each record must contain a `level` (string or finite number) and an
 *   `endWeekday` integer in the range 0‑6 where 0 = Sunday.
 *   Friday (5) and Saturday (6) are considered weekend days.
 * @returns {Array<{level:string, weekend:number, weekday:number}>}
 *   Sorted by `level` ascending (lexicographically).
 *   Invalid records are ignored. Non‑array input yields an empty array.
 */
function levelWeekendExits(sessions) {
  if (!Array.isArray(sessions)) return [];

  const map = new Map(); // level string -> { weekend:0, weekday:0 }

  for (const rec of sessions) {
    if (!rec || typeof rec !== 'object') continue;

    // Normalise level to a non‑empty string.
    let lvl = rec.level;
    if (typeof lvl === 'number' && Number.isFinite(lvl)) {
      lvl = String(lvl);
    } else if (typeof lvl === 'string') {
      lvl = lvl.trim();
    } else {
      continue; // invalid level
    }
    if (!lvl) continue; // empty after trim

    // Validate endWeekday.
    const wd = rec.endWeekday;
    if (!Number.isInteger(wd) || wd < 0 || wd > 6) continue;

    const isWeekend = wd === 5 || wd === 6;
    if (!map.has(lvl)) map.set(lvl, { weekend: 0, weekday: 0 });
    const cnt = map.get(lvl);
    if (isWeekend) cnt.weekend += 1; else cnt.weekday += 1;
  }

  // Convert map to sorted array.
  const result = Array.from(map.entries()).map(([level, { weekend, weekday }]) => ({
    level,
    weekend,
    weekday,
  }));
  result.sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : 0));
  return result;
}

module.exports = { levelWeekendExits };
