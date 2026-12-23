'use strict';

/**
 * hourlyExitCounts(events, offsetMinutes?)
 * Counts parking exits (free events) per hour of day (0 to 23).
 *
 * @param {Array} events - Array of { state, at } objects with finite numeric epoch ms 'at'.
 * @param {number} [offsetMinutes=0] - Timezone offset in minutes to shift local time.
 * @returns {number[]} Array of 24 numbers counting free events per local hour.
 */
function hourlyExitCounts(events, offsetMinutes) {
	const counts = new Array(24).fill(0);

	if (!Array.isArray(events)) {
		return counts;
	}

	const offsetMs = (Number.isFinite(offsetMinutes) ? offsetMinutes : 0) * 60 * 1000;

	events.forEach((event) => {
		if (event === null || typeof event !== 'object') {
			return;
		}

		const state = typeof event.state === 'string' ? event.state.trim().toLowerCase() : '';
		if (state !== 'free') {
			return;
		}

		const at = event.at;
		if (typeof at !== 'number' || !Number.isFinite(at)) {
			return;
		}

		// Apply offset to epoch milliseconds
		const localMs = at + offsetMs;
		const d = new Date(localMs);
		if (isNaN(d)) {
			return;
		}

		// Use getUTCHours since we shifted epoch ms by offsetMs (representing local time shift)
		const h = d.getUTCHours();
		if (Number.isInteger(h) && h >= 0 && h < 24) {
			counts[h] += 1;
		}
	});

	return counts;
}

module.exports = { hourlyExitCounts };
