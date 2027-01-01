'use strict';

/**
 * ParkWiz — listing spots whose current session exceeds a time limit.
 *
 * @param {Array} spots - Array of spot objects { id, occupied, sinceMs }
 * @param {number} nowMs - Current time in milliseconds
 * @param {number} limitMs - Time limit in milliseconds
 * @returns {Array} Array of { id, parkedMs } sorted by parkedMs descending then id ascending
 */
function longStaySpots(spots, nowMs, limitMs) {
	if (!Array.isArray(spots)) {
		return [];
	}

	if (typeof nowMs !== 'number' || !Number.isFinite(nowMs)) {
		return [];
	}

	if (typeof limitMs !== 'number' || !Number.isFinite(limitMs)) {
		return [];
	}

	const results = [];

	for (const spot of spots) {
		if (!spot || typeof spot !== 'object') {
			continue;
		}

		if (spot.occupied !== true) {
			continue;
		}

		const sinceMs = spot.sinceMs;
		if (typeof sinceMs !== 'number' || !Number.isFinite(sinceMs)) {
			continue;
		}

		// future sinceMs ignored
		if (sinceMs > nowMs) {
			continue;
		}

		const parkedMs = nowMs - sinceMs;

		// exactly at limit excluded (must be > limitMs)
		if (parkedMs > limitMs) {
			const id = typeof spot.id === 'string' ? spot.id : (spot.id != null ? String(spot.id) : '');
			results.push({ id, parkedMs });
		}
	}

	results.sort((a, b) => {
		if (b.parkedMs !== a.parkedMs) {
			return b.parkedMs - a.parkedMs;
		}
		return a.id.localeCompare(b.id);
	});

	return results;
}

module.exports = { longStaySpots };
