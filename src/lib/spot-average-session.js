/* eslint-disable strict */
// Spot average session length calculator.
// Returns an array of { spotId, sessions, averageMs } objects.
// Pure function – no side effects.

"use strict";

/**
 * Compute the average completed session length per parking spot.
 *
 * @param {Array} sessions - Array of session objects:
 *   { spotId: string, startMs: number, endMs: number }
 *   Only sessions with a non‑empty string spotId and finite numeric
 *   startMs/endMs where endMs >= startMs are considered.
 * @returns {Array} Sorted array of results:
 *   [{ spotId, sessions, averageMs }], sorted by averageMs descending,
 *   then spotId ascending. Returns [] for non‑array input.
 */
function spotAverageSession(sessions) {
  if (!Array.isArray(sessions)) {
    return [];
  }

  const data = Object.create(null); // map spotId -> { sum, count }

  sessions.forEach((s) => {
    if (
      s == null ||
      typeof s.spotId !== "string" ||
      s.spotId === "" ||
      typeof s.startMs !== "number" ||
      typeof s.endMs !== "number" ||
      !Number.isFinite(s.startMs) ||
      !Number.isFinite(s.endMs) ||
      s.endMs < s.startMs
    ) {
      return; // ignore invalid session
    }

    const length = s.endMs - s.startMs;
    if (!data[s.spotId]) {
      data[s.spotId] = { sum: 0, count: 0 };
    }
    data[s.spotId].sum += length;
    data[s.spotId].count += 1;
  });

  const result = Object.keys(data).map((spotId) => {
    const { sum, count } = data[spotId];
    return {
      spotId,
      sessions: count,
      averageMs: Math.round(sum / count),
    };
  });

  result.sort((a, b) => {
    if (b.averageMs !== a.averageMs) {
      return b.averageMs - a.averageMs; // descending average
    }
    return a.spotId.localeCompare(b.spotId); // ascending spotId
  });

  return result;
}

module.exports = { spotAverageSession };
