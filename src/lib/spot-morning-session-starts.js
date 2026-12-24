"use strict";

function spotMorningSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const { spot, startHour, durationMinutes } = session;

		const isValidSpot =
			(typeof spot === "string" && spot.length > 0) ||
			(typeof spot === "number" && Number.isFinite(spot));
		if (!isValidSpot) {
			continue;
		}

		if (
			typeof startHour !== "number" ||
			!Number.isInteger(startHour) ||
			startHour < 0 ||
			startHour > 23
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

		if (startHour < 6 || startHour >= 12) {
			continue;
		}

		const spotKey = String(spot);
		if (!bySpot.has(spotKey)) {
			bySpot.set(spotKey, { spot: spotKey, starts: 0, totalMinutes: 0 });
		}
		const entry = bySpot.get(spotKey);
		entry.starts += 1;
		entry.totalMinutes += durationMinutes;
	}

	return Array.from(bySpot.values()).sort((a, b) =>
		a.spot.localeCompare(b.spot),
	);
}

module.exports = { spotMorningSessionStarts };
