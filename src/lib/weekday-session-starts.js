"use strict";

function weekdaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = [0, 0, 0, 0, 0, 0, 0];

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		if (
			typeof session.spotId !== "string" ||
			session.spotId.trim().length === 0
		) {
			continue;
		}
		const weekday = session.startWeekday;
		if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
			continue;
		}
		counts[weekday] += 1;
	}

	const result = [];
	for (let weekday = 0; weekday <= 6; weekday += 1) {
		if (counts[weekday] > 0) {
			result.push({ weekday, starts: counts[weekday] });
		}
	}

	return result;
}

module.exports = { weekdaySessionStarts };
