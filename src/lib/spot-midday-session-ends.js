'use strict';

function spotMiddaySessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const spotMap = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		if (item.spot === undefined || item.spot === null || item.spot === '') {
			return;
		}

		let spotStr;
		if (typeof item.spot === 'string') {
			spotStr = item.spot;
		} else if (typeof item.spot === 'number' && Number.isFinite(item.spot)) {
			spotStr = String(item.spot);
		} else {
			return;
		}

		const endHour = item.endHour;
		if (typeof endHour !== 'number' || !Number.isInteger(endHour)) {
			return;
		}

		if (endHour < 0 || endHour > 23) {
			return;
		}

		if (!Object.hasOwn(spotMap, spotStr)) {
			spotMap[spotStr] = { spot: spotStr, midday: 0, other: 0 };
		}

		if (endHour >= 11 && endHour < 14) {
			spotMap[spotStr].midday += 1;
		} else {
			spotMap[spotStr].other += 1;
		}
	});

	return Object.values(spotMap).sort((a, b) => a.spot.localeCompare(b.spot));
}

module.exports = { spotMiddaySessionEnds };
