/* eslint-disable no-var */
"use strict";

/**
 * Count parking entries per weekday for each parking level.
 *
 * @param {Array} sessions - Array of objects { level, startWeekday }.
 *   * level – non‑empty string or finite number (will be normalised with String).
 *   * startWeekday – integer in the range 0..6 (0 = Sunday). Invalid values are ignored.
 * @returns {Array} Sorted array of objects { level, weekdays } where `weekdays`
 *   is an array of 7 numbers (counts for Sunday … Saturday). Returns [] for
 *   non‑array input.
 */
function levelWeekdayEntries(sessions) {
  if (!Array.isArray(sessions)) {
    return [];
  }

  // Map from level string to a 7‑element counter array.
  const map = Object.create(null);

  sessions.forEach((s) => {
    if (!s || typeof s !== "object") {
      return;
    }

    // Normalise and validate level.
    const rawLevel = s.level;
    if (rawLevel === undefined || rawLevel === null) {
      return;
    }
    const level = String(rawLevel);
    if (level === "") {
      return;
    }

    // Validate weekday.
    const w = s.startWeekday;
    if (!Number.isInteger(w) || w < 0 || w > 6) {
      return;
    }

    if (!Object.prototype.hasOwnProperty.call(map, level)) {
      map[level] = [0, 0, 0, 0, 0, 0, 0];
    }
    map[level][w] += 1;
  });

  // Convert map to sorted array.
  const result = Object.keys(map)
    .sort()
    .map((lvl) => ({
      level: lvl,
      weekdays: map[lvl].slice(), // copy to avoid external mutation
    }));

  return result;
}

module.exports = { levelWeekdayEntries };
