"use strict";

const MS_PER_MINUTE = 60000;

function weekdayEntryCounts(events, offsetMinutes = 0) {
	const counts = [0, 0, 0, 0, 0, 0, 0];

	if (!Array.isArray(events)) {
		return counts;
	}

	const offsetMs =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes * MS_PER_MINUTE
			: 0;

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "occupied") {
			continue;
		}
		if (typeof event.at !== "number" || !Number.isFinite(event.at)) {
			continue;
		}

		const shifted = event.at + offsetMs;
		if (!Number.isFinite(shifted)) {
			continue;
		}

		const day = new Date(shifted).getUTCDay();
		if (day >= 0 && day <= 6) {
			counts[day] += 1;
		}
	}

	return counts;
}

module.exports = { weekdayEntryCounts };
