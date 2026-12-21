"use strict";

function spotEveningEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
			continue;
		}

		const spotId =
			typeof session.spotId === "string" ? session.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const startHour = session.startHour;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			continue;
		}

		let entry = bySpot.get(spotId);
		if (!entry) {
			entry = { spotId, evening: 0, other: 0 };
			bySpot.set(spotId, entry);
		}

		if (startHour >= 17 && startHour < 22) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(bySpot.values()).sort((a, b) => {
		if (a.spotId < b.spotId) {
			return -1;
		}
		if (a.spotId > b.spotId) {
			return 1;
		}
		return 0;
	});
}

module.exports = { spotEveningEntries };
