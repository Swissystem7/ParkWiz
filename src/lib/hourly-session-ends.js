"use strict";

function isValidSession(session) {
	if (session === null || typeof session !== "object") {
		return false;
	}

	if (
		typeof session.spotId !== "string" ||
		session.spotId.trim().length === 0
	) {
		return false;
	}

	const { endHour } = session;
	return Number.isInteger(endHour) && endHour >= 0 && endHour <= 23;
}

function hourlySessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Array(24).fill(0);

	for (const session of sessions) {
		if (!isValidSession(session)) {
			continue;
		}
		counts[session.endHour] += 1;
	}

	const result = [];
	for (let hour = 0; hour < 24; hour += 1) {
		if (counts[hour] > 0) {
			result.push({ hour, ends: counts[hour] });
		}
	}

	return result;
}

module.exports = { hourlySessionEnds };
