"use strict";

function spotMorningEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const spotId =
			typeof session.spotId === "string" ? session.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const startHour = session.startHour;
		if (
			typeof startHour !== "number" ||
			!Number.isInteger(startHour) ||
			startHour < 0 ||
			startHour > 23
		) {
			continue;
		}

		let entry = bySpot.get(spotId);
		if (!entry) {
			entry = { spotId, morning: 0, other: 0 };
			bySpot.set(spotId, entry);
		}

		if (startHour >= 6 && startHour < 12) {
			entry.morning += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(bySpot.values()).sort((a, b) =>
		a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0,
	);
}

module.exports = { spotMorningEntries };
