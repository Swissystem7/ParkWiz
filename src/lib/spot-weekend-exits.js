"use strict";

function spotWeekendExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = {};

	for (const session of sessions) {
		if (session === null || typeof session !== "object" || Array.isArray(session)) {
			continue;
		}

		const { spotId, endWeekday } = session;
		if (typeof spotId !== "string" || spotId === "") {
			continue;
		}

		if (
			typeof endWeekday !== "number" ||
			!Number.isInteger(endWeekday) ||
			endWeekday < 0 ||
			endWeekday > 6
		) {
			continue;
		}

		if (!Object.hasOwn(counts, spotId)) {
			counts[spotId] = { weekend: 0, weekday: 0 };
		}

		if (endWeekday === 5 || endWeekday === 6) {
			counts[spotId].weekend += 1;
		} else {
			counts[spotId].weekday += 1;
		}
	}

	const spotIds = Object.keys(counts).sort((a, b) => a.localeCompare(b));
	const result = [];

	for (const spotId of spotIds) {
		result.push({
			spotId,
			weekend: counts[spotId].weekend,
			weekday: counts[spotId].weekday,
		});
	}

	return result;
}

module.exports = { spotWeekendExits };
