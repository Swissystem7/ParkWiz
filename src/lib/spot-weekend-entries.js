"use strict";

function spotWeekendEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		const spotId = item.spotId;
		if (typeof spotId !== "string" || spotId === "") {
			return;
		}

		const startWeekday = item.startWeekday;
		if (
			typeof startWeekday !== "number" ||
			!Number.isInteger(startWeekday) ||
			startWeekday < 0 ||
			startWeekday > 6
		) {
			return;
		}

		if (!map.has(spotId)) {
			map.set(spotId, { spotId, weekend: 0, weekday: 0 });
		}

		const entry = map.get(spotId);
		if (startWeekday === 5 || startWeekday === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	});

	const result = Array.from(map.values());
	result.sort((a, b) => a.spotId.localeCompare(b.spotId));
	return result;
}

module.exports = { spotWeekendEntries };
