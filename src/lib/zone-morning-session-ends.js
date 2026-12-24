/* eslint-disable strict */
// zone-morning-session-ends.js
// Counts morning session ends per parking zone.
// Morning is defined as endHour >= 6 and endHour < 12.
// The function is pure, deterministic and has no side‑effects.

"use strict";

/**
 * @param {Array} sessions - Array of session objects:
 *   { zone: string, endHour: number (0‑23), durationMinutes: number >= 0 }
 * @returns {Array<{zone:string, ends:number, totalMinutes:number}>}
 *   Sorted by zone ascending. Invalid entries are ignored.
 */
function zoneMorningSessionEnds(sessions) {
  if (!Array.isArray(sessions)) return [];

  const map = Object.create(null);

  sessions.forEach((s) => {
    if (!s || typeof s !== "object") return;

    // Validate zone
    const rawZone = typeof s.zone === "string" ? s.zone.trim() : "";
    if (!rawZone) return;
    const zone = rawZone;

    // Validate endHour
    const endHour = Number(s.endHour);
    if (!Number.isInteger(endHour) || endHour < 0 || endHour > 23) return;

    // Validate durationMinutes
    const duration = Number(s.durationMinutes);
    if (!Number.isFinite(duration) || duration < 0) return;

    // Morning window check
    if (endHour < 6 || endHour >= 12) return;

    if (!Object.prototype.hasOwnProperty.call(map, zone)) {
      map[zone] = { ends: 0, totalMinutes: 0 };
    }
    map[zone].ends += 1;
    map[zone].totalMinutes += duration;
  });

  // Build sorted result array
  return Object.keys(map)
    .sort()
    .map((zone) => ({
      zone,
      ends: map[zone].ends,
      totalMinutes: map[zone].totalMinutes,
    }));
}

module.exports = { zoneMorningSessionEnds };
