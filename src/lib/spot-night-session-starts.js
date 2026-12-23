"use strict";

function spotNightSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const rawSpot = session.spot;
		if (
			typeof rawSpot !== "string" &&
			(typeof rawSpot !== "number" || !Number.isFinite(rawSpot))
		) {
			continue;
		}

		const spot = String(rawSpot).trim();
		if (!spot) {
			continue;
		}

		const startHour = session.startHour;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			continue;
		}

		let entry = bySpot.get(spot);
		if (!entry) {
			entry = { spot, night: 0, other: 0 };
			bySpot.set(spot, entry);
		}

		if (startHour >= 21 || startHour < 6) {
			entry.night += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(bySpot.values()).sort((a, b) => (a.spot < b.spot ? -1 : 1));
}

module.exports = { spotNightSessionStarts };
