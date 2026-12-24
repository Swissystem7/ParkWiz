'use strict';

function spotMiddaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const spotMap = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		const rawSpot = item.spot;
		if (rawSpot === null || rawSpot === undefined || rawSpot === '') {
			return;
		}
		if (typeof rawSpot !== 'string' && typeof rawSpot !== 'number') {
			return;
		}
		const spot = String(rawSpot).trim();
		if (!spot) {
			return;
		}

		const startHour = item.startHour;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			return;
		}

		if (startHour < 11 || startHour >= 14) {
			return;
		}

		const durationMinutes = item.durationMinutes;
		if (typeof durationMinutes !== 'number' || !Number.isFinite(durationMinutes) || durationMinutes < 0) {
			return;
		}

		if (!Object.hasOwn(spotMap, spot)) {
			spotMap[spot] = { spot, starts: 0, totalMinutes: 0 };
		}

		spotMap[spot].starts += 1;
		spotMap[spot].totalMinutes += durationMinutes;
	});

	return Object.values(spotMap).sort((a, b) => a.spot.localeCompare(b.spot));
}

module.exports = { spotMiddaySessionStarts };
