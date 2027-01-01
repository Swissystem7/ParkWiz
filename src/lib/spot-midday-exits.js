'use strict';

function spotMiddayExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = {};

	sessions.forEach((s) => {
		if (!s || typeof s !== 'object') {
			return;
		}

		if (s.spot === undefined || s.spot === null) {
			return;
		}

		const spotStr = String(s.spot).trim();
		if (!spotStr) {
			return;
		}

		if (typeof s.endHour !== 'number' || !Number.isInteger(s.endHour)) {
			return;
		}

		if (s.endHour < 0 || s.endHour > 23) {
			return;
		}

		if (!Object.hasOwn(counts, spotStr)) {
			counts[spotStr] = { midday: 0, other: 0 };
		}

		if (s.endHour >= 11 && s.endHour < 14) {
			counts[spotStr].midday += 1;
		} else {
			counts[spotStr].other += 1;
		}
	});

	const spots = Object.keys(counts).sort((a, b) => a.localeCompare(b));

	return spots.map((spot) => ({
		spot,
		midday: counts[spot].midday,
		other: counts[spot].other,
	}));
}

module.exports = { spotMiddayExits };
