"use strict";

function spotAfternoonSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const stats = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let spot;
		if (typeof session.spot === "string") {
			if (session.spot.length === 0) {
				continue;
			}
			spot = session.spot;
		} else if (
			typeof session.spot === "number" &&
			Number.isFinite(session.spot)
		) {
			spot = String(session.spot);
		} else {
			continue;
		}

		const { endHour, durationMinutes } = session;
		if (
			typeof endHour !== "number" ||
			!Number.isInteger(endHour) ||
			endHour < 0 ||
			endHour > 23
		) {
			continue;
		}
		if (
			typeof durationMinutes !== "number" ||
			!Number.isFinite(durationMinutes) ||
			durationMinutes < 0
		) {
			continue;
		}
		if (endHour < 12 || endHour >= 17) {
			continue;
		}

		const existing = stats.get(spot);
		if (existing) {
			existing.ends += 1;
			existing.totalMinutes += durationMinutes;
		} else {
			stats.set(spot, { ends: 1, totalMinutes: durationMinutes });
		}
	}

	return Array.from(stats.entries())
		.sort(([spotA], [spotB]) => (spotA < spotB ? -1 : spotA > spotB ? 1 : 0))
		.map(([spot, entry]) => ({
			spot,
			ends: entry.ends,
			averageMinutes:
				Math.round((entry.totalMinutes / entry.ends) * 100) / 100,
		}));
}

module.exports = { spotAfternoonSessionEnds };
