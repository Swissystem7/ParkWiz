/* eslint-disable strict */
// Level night entries utility – counts night vs day entries per parking level.
// Pure function, no side‑effects, suitable for unit testing.

"use strict";

/**
 * Determine whether a given hour (0‑23) falls in the night period.
 * Night is defined as hours >= 22 or < 6.
 *
 * @param {number} hour - Integer hour of the day.
 * @returns {boolean} true if the hour is considered night.
 */
function isNightHour(hour) {
  return hour >= 22 || hour < 6;
}

/**
 * Count night and day entries per parking level.
 *
 * @param {Array} sessions - Array of objects { level, startHour }.
 *   * level – non‑empty string or finite number (will be stringified).
 *   * startHour – integer in the range 0‑23. Invalid entries are ignored.
 * @returns {Array} Sorted array of objects { level, night, day }.
 *   Returns an empty array for non‑array input.
 */
function levelNightEntries(sessions) {
  if (!Array.isArray(sessions)) return [];

  const map = new Map(); // level string -> { night: 0, day: 0 }

  for (const s of sessions) {
    if (!s || typeof s !== "object") continue;

    // Validate and normalize level
    let rawLevel = s.level;
    if (typeof rawLevel === "number") {
      if (!Number.isFinite(rawLevel)) continue;
      rawLevel = String(rawLevel);
    } else if (typeof rawLevel === "string") {
      rawLevel = rawLevel.trim();
      if (!rawLevel) continue;
    } else {
      continue; // invalid level type
    }
    const level = rawLevel;

    // Validate startHour
    const hour = s.startHour;
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) continue;

    const night = isNightHour(hour) ? 1 : 0;
    const day = night ? 0 : 1;

    if (!map.has(level)) {
      map.set(level, { night: 0, day: 0 });
    }
    const cnt = map.get(level);
    cnt.night += night;
    cnt.day += day;
  }

  // Convert map to sorted array
  const result = Array.from(map.entries())
    .map(([level, { night, day }]) => ({ level, night, day }))
    .sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : 0));

  return result;
}

module.exports = { levelNightEntries };
