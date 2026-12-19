// Spot session counting utility.
//
// Provides a pure function that aggregates completed parking sessions per
// spot. The implementation follows the same coding style as the other
// library files (CommonJS, tabs for indentation, double‑quoted strings, no
// semicolons).

"use strict";

/**
 * Count completed parking sessions per spot.
 *
 * @param {Array} sessions – Array of objects {spotId, startMs, endMs}.
 *   * spotId must be a non‑empty string (after trimming).
 *   * startMs and endMs must be finite numbers, with endMs >= startMs.
 *   Invalid entries are ignored.
 *
 * @returns {Array<{spotId:string, sessions:number}>} – Sorted list of spot
 *   counts. Sorted by descending session count, then ascending spotId.
 *   Returns an empty array for non‑array input.
 */
function spotSessionCounts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map(); // spotId → count

	sessions.forEach((s) => {
		if (!s || typeof s !== "object") {
			return;
		}

		const spotIdRaw = typeof s.spotId === "string" ? s.spotId : "";
		const spotId = spotIdRaw.trim();
		if (!spotId) {
			return;
		}

		const start = Number(s.startMs);
		const end = Number(s.endMs);
		if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
			return;
		}

		const prev = counts.get(spotId) || 0;
		counts.set(spotId, prev + 1);
	});

	// Convert map to array of objects.
	const result = Array.from(counts, ([spotId, sessions]) => ({
		spotId,
		sessions,
	}));

	// Sort: descending sessions, then ascending spotId.
	result.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
	});

	return result;
}

module.exports = { spotSessionCounts };
