"use strict";

function spotEveningExits(sessions) {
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

		const endHour = session.endHour;
		if (
			typeof endHour !== "number" ||
			!Number.isInteger(endHour) ||
			endHour < 0 ||
			endHour > 23
		) {
			continue;
		}

		let entry = bySpot.get(spotId);
		if (!entry) {
			entry = { spotId, evening: 0, other: 0 };
			bySpot.set(spotId, entry);
		}

		if (endHour >= 17 && endHour < 22) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(bySpot.values()).sort((a, b) =>
		a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0,
	);
}

module.exports = { spotEveningExits };
