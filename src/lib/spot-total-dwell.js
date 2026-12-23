// Spot total dwell time calculator.
// Returns an array of { spotId, totalMs } objects.
// Input: sessions – array of { spotId, startMs, endMs }.
// Invalid entries are ignored.
// Output is sorted by totalMs descending, then spotId ascending.

"use strict";

/**
 * Compute total occupied time per parking spot.
 *
 * @param {Array} sessions - Array of session objects.
 * @returns {Array<{spotId:string,totalMs:number}>}
 */
function spotTotalDwell(sessions) {
    if (!Array.isArray(sessions)) {
        return [];
    }

    const totals = Object.create(null); // map spotId -> totalMs

    for (const s of sessions) {
        // Validate spotId
        if (typeof s !== "object" || s === null) continue;
        const spotId = typeof s.spotId === "string" ? s.spotId.trim() : "";
        if (!spotId) continue;

        // Validate startMs and endMs
        const start = Number(s.startMs);
        const end = Number(s.endMs);
        if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
        if (end < start) continue; // ignore negative durations

        const dur = end - start;
        totals[spotId] = (totals[spotId] || 0) + dur;
    }

    // Convert map to array
    const result = Object.keys(totals).map((id) => ({
        spotId: id,
        totalMs: totals[id],
    }));

    // Sort: totalMs descending, then spotId ascending
    result.sort((a, b) => {
        if (b.totalMs !== a.totalMs) {
            return b.totalMs - a.totalMs;
        }
        return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
    });

    return result;
}

module.exports = { spotTotalDwell };
