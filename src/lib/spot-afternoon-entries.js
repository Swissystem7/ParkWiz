"use strict";

function spotAfternoonEntries(sessions) {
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
			entry = { spotId, afternoon: 0, other: 0 };
			counts.set(spotId, entry);
		}

		if (startHour >= 12 && startHour < 17) {
			entry.afternoon += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0,
	);
}

module.exports = { spotAfternoonEntries };
