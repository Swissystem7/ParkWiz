"use strict";

function spotEveningSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let spot;
		if (typeof session.spot === "string") {
			const trimmed = session.spot.trim();
			if (!trimmed) {
				continue;
			}
			spot = trimmed;
		} else if (
			typeof session.spot === "number" &&
			Number.isFinite(session.spot)
		) {
			spot = String(session.spot);
		} else {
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

		let entry = bySpot.get(spot);
		if (!entry) {
			entry = { spot, evening: 0, other: 0 };
			bySpot.set(spot, entry);
		}

		if (endHour >= 17 && endHour < 21) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(bySpot.values()).sort((a, b) =>
		a.spot < b.spot ? -1 : a.spot > b.spot ? 1 : 0,
	);
}

module.exports = { spotEveningSessionEnds };
