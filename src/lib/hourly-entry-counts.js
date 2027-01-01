'use strict';

function hourlyEntryCounts(events, offsetMinutes) {
	const counts = new Array(24).fill(0);
	if (!Array.isArray(events)) {
		return counts;
	}

	const offsetMs = (typeof offsetMinutes === 'number' && Number.isFinite(offsetMinutes) ? offsetMinutes : 0) * 60 * 1000;

	for (const event of events) {
		if (!event || typeof event !== 'object') {
			continue;
		}
		const state = typeof event.state === 'string' ? event.state.trim().toLowerCase() : '';
		if (state !== 'occupied') {
			continue;
		}

		const at = event.at;
		if (typeof at !== 'number' || !Number.isFinite(at)) {
			continue;
		}

		const localTimeMs = at + offsetMs;
		const d = new Date(localTimeMs);
		if (isNaN(d)) {
			continue;
		}
		const h = d.getUTCHours();
		if (Number.isInteger(h) && h >= 0 && h < 24) {
			counts[h] += 1;
		}
	}

	return counts;
}

function busiestHour(counts) {
	if (!Array.isArray(counts) || counts.length !== 24) {
		return null;
	}

	let maxCount = -1;
	let bestHour = null;

	for (let h = 0; h < 24; h++) {
		const c = counts[h];
		if (typeof c !== 'number' || !Number.isFinite(c)) {
			return null;
		}
		if (c > maxCount) {
			maxCount = c;
			bestHour = h;
		}
	}

	if (maxCount <= 0 || bestHour === null) {
		return null;
	}

	return bestHour;
}

module.exports = {
	hourlyEntryCounts,
	busiestHour,
};
