'use strict';

function spotMorningSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const stats = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		let spot = '';
		if (typeof item.spot === 'string') {
			spot = item.spot.trim();
		} else if (typeof item.spot === 'number' && Number.isFinite(item.spot)) {
			spot = String(item.spot);
		}
		if (!spot) {
			return;
		}

		if (
			!Number.isInteger(item.endHour) ||
			item.endHour < 0 ||
			item.endHour > 23
		) {
			return;
		}

		if (!stats.has(spot)) {
			stats.set(spot, { spot, end: 0, other: 0 });
		}

		const entry = stats.get(spot);
		if (item.endHour >= 6 && item.endHour < 12) {
			entry.end += 1;
		} else {
			entry.other += 1;
		}
	});

	const result = Array.from(stats.values());
	result.sort((a, b) => a.spot.localeCompare(b.spot));

	return result;
}

module.exports = { spotMorningSessionEnds };
