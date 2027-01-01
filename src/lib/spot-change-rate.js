/* eslint-disable no-var */
// Spot change rate computation module.
// Returns the number of state changes per parking spot.

"use strict";

/**
 * Compute how many state changes each parking spot had per hour.
 *
 * @param {Array} events - Array of event objects { spotId, state, at }.
 *   - spotId: non‑empty string identifying the spot.
 *   - state: either "free" or "occupied".
 *   - at: finite numeric timestamp (seconds, ms, etc.).
 * @returns {Array} Sorted array of { spotId, changes } objects.
 *   Sorted by changes descending, then spotId ascending.
 *   Returns [] for non‑array input.
 */
function spotChangeRate(events) {
  if (!Array.isArray(events)) {
    return [];
  }

  // Group valid events by spotId.
  const groups = Object.create(null);
  for (const ev of events) {
    if (
      ev &&
      typeof ev.spotId === "string" &&
      ev.spotId.length > 0 &&
      (ev.state === "free" || ev.state === "occupied") &&
      typeof ev.at === "number" &&
      Number.isFinite(ev.at)
    ) {
      if (!Object.prototype.hasOwnProperty.call(groups, ev.spotId)) {
        groups[ev.spotId] = [];
      }
      // Store a shallow copy to avoid mutating the original objects.
      groups[ev.spotId].push({ state: ev.state, at: ev.at });
    }
  }

  const result = [];
  for (const spotId of Object.keys(groups)) {
    const list = groups[spotId].slice(); // copy before sorting
    list.sort((a, b) => a.at - b.at);
    let changes = 0;
    let prevState = null;
    for (const { state } of list) {
      if (prevState !== null && state !== prevState) {
        changes += 1;
      }
      prevState = state;
    }
    result.push({ spotId, changes });
  }

  // Sort by changes descending, then spotId ascending.
  result.sort((a, b) => {
    if (b.changes !== a.changes) return b.changes - a.changes;
    return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
  });

  return result;
}

module.exports = { spotChangeRate };
