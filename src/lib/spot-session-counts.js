// Spot session counting utility.
//
// Provides a pure function that aggregates completed parking sessions per
// spot from either state transition events ({spotId, state}) or completed
// session records ({spotId, startMs, endMs}).

"use strict";

/**
 * Count completed parking sessions per spot.
 *
 * @param {Array} items - Array of state events ({spotId, state: "occupied" | "free"})
 *   or session objects ({spotId, startMs, endMs}).
 *   * spotId must be a non-empty string (after trimming).
 *   * For state events, a completed session is an "occupied" -> "free" transition.
 *   * For session objects, startMs and endMs must be finite numbers with endMs >= startMs.
 *   Invalid entries are ignored.
 *
 * @returns {Array<{spotId: string, sessions: number}>} Sorted list of spot
 *   counts. Sorted by descending session count, then ascending spotId.
 *   Returns an empty array for non-array input.
 */
function spotSessionCounts(items) {
	if (!Array.isArray(items)) {
		return [];
	}

	const spots = new Map();

	for (const item of items) {
		if (item === null || typeof item !== "object") {
			continue;
		}

		const spotId = typeof item.spotId === "string" ? item.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const state = item.state;
		if (state === "occupied" || state === "free") {
			const existing = spots.get(spotId);
			if (!existing) {
				spots.set(spotId, { state, sessions: 0 });
				continue;
			}

			if (existing.state === state) {
				continue;
			}

			if (existing.state === "occupied" && state === "free") {
				existing.sessions += 1;
			}

			existing.state = state;
			continue;
		}

		const start = Number(item.startMs);
		const end = Number(item.endMs);
		if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
			continue;
		}

		const existing = spots.get(spotId);
		if (!existing) {
			spots.set(spotId, { state: null, sessions: 1 });
		} else {
			existing.sessions += 1;
		}
	}

	const result = [];
	for (const [spotId, entry] of spots.entries()) {
		result.push({ spotId, sessions: entry.sessions });
	}

	result.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		if (a.spotId < b.spotId) {
			return -1;
		}
		if (a.spotId > b.spotId) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { spotSessionCounts };
