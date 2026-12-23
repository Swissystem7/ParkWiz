"use strict";

function spotNightEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		const spotId =
			typeof session.spotId === "string" ? session.spotId.trim() : "";
		if (!spotId) {
			continue;
		}
		const { startHour } = session;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			continue;
		}

		let entry = counts.get(spotId);
		if (!entry) {
			entry = { spotId, night: 0, day: 0 };
			counts.set(spotId, entry);
		}

		if (startHour >= 22 || startHour < 6) {
			entry.night += 1;
		} else {
			entry.day += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0,
	);
}

module.exports = { spotNightEntries };
