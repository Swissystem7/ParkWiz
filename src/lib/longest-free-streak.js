/* eslint-disable no-var */
"use strict";

/**
 * Compute the longest completed free period for each parking spot.
 *
 * @param {Array} events - Array of event objects { spotId, state, at }.
 *   - spotId: non‑empty string identifying the spot.
 *   - state: either "free" or "occupied".
 *   - at: finite numeric timestamp (milliseconds).
 * @returns {Array} Sorted array of { spotId, longestMs } objects.
 *   longestMs is 0 when the spot never had a completed free period.
 *   The result is sorted by spotId in ascending lexical order.
 *   Malformed events are ignored. Non‑array input returns [].
 */
function longestFreeStreak(events) {
  if (!Array.isArray(events)) {
    return [];
  }

  // Group valid events by spotId without mutating the original array.
  const groups = Object.create(null);

  events.forEach((e) => {
    if (
      e &&
      typeof e.spotId === "string" &&
      e.spotId !== "" &&
      (e.state === "free" || e.state === "occupied") &&
      typeof e.at === "number" &&
      Number.isFinite(e.at)
    ) {
      const id = e.spotId;
      if (!Object.prototype.hasOwnProperty.call(groups, id)) {
        groups[id] = [];
      }
      // Store a shallow copy to avoid mutating the original event objects.
      groups[id].push({ spotId: id, state: e.state, at: e.at });
    }
  });

  const results = [];

  Object.keys(groups)
    .sort() // sort spotIds lexicographically
    .forEach((spotId) => {
      const evs = groups[spotId];
      // Sort events for this spot by timestamp ascending.
      evs.sort((a, b) => a.at - b.at);

      let longest = 0;
      let freeStart = null;

      evs.forEach((ev) => {
        if (ev.state === "free") {
          // Start (or restart) a free period.
          freeStart = ev.at;
        } else if (ev.state === "occupied") {
          if (freeStart !== null) {
            const duration = ev.at - freeStart;
            if (duration > longest) {
              longest = duration;
            }
            freeStart = null; // close the period
          }
        }
      });

      results.push({ spotId, longestMs: longest });
    });

  return results;
}

module.exports = { longestFreeStreak };
