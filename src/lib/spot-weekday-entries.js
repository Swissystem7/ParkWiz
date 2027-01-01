'use strict';

function spotWeekdayEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	sessions.forEach((session) => {
		if (session === null || typeof session !== 'object') {
			return;
		}

		const spotId = typeof session.spotId === 'string' ? session.spotId.trim() : '';
		if (!spotId) {
			return;
		}

		const weekdayVal = session.startWeekday;
		if (typeof weekdayVal !== 'number' || !Number.isInteger(weekdayVal)) {
			return;
		}

		if (weekdayVal < 0 || weekdayVal > 6) {
			return;
		}

		if (!map.has(spotId)) {
			map.set(spotId, [0, 0, 0, 0, 0, 0, 0]);
		}

		const weekdays = map.get(spotId);
		weekdays[weekdayVal] += 1;
	});

	const result = [];
	map.forEach((weekdays, spotId) => {
		result.push({ spotId, weekdays });
	});

	result.sort((a, b) => a.spotId.localeCompare(b.spotId));

	return result;
}

module.exports = { spotWeekdayEntries };
