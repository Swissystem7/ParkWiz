'use strict';

function spotWeekdayExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const spotMap = {};

	sessions.forEach((session) => {
		if (!session || typeof session !== 'object') {
			return;
		}

		const spotId =
			typeof session.spotId === 'string' ? session.spotId.trim() : '';
		if (!spotId) {
			return;
		}

		const endWeekday = session.endWeekday;
		if (
			typeof endWeekday !== 'number' ||
			!Number.isInteger(endWeekday) ||
			endWeekday < 0 ||
			endWeekday > 6
		) {
			return;
		}

		if (!Object.hasOwn(spotMap, spotId)) {
			spotMap[spotId] = [0, 0, 0, 0, 0, 0, 0];
		}

		spotMap[spotId][endWeekday] += 1;
	});

	const result = Object.keys(spotMap)
		.sort()
		.map((spotId) => {
			return {
				spotId,
				weekdays: spotMap[spotId],
			};
		});

	return result;
}

module.exports = { spotWeekdayExits };
