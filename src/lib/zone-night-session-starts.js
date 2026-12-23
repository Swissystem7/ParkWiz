"use strict";

function zoneNightSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const { startHour, durationMinutes } = session;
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

		// Night is startHour >= 22 or startHour < 6
		if (startHour >= 22 || startHour < 6) {
			let entry = counts.get(zone);
			if (!entry) {
				entry = { starts: 0, totalMinutes: 0 };
				counts.set(zone, entry);
			}

			entry.starts += 1;
			entry.totalMinutes += durationMinutes;
		}
	}

	return Array.from(counts.entries())
		.sort(([zoneA], [zoneB]) => (zoneA < zoneB ? -1 : zoneA > zoneB ? 1 : 0))
		.map(([zone, { starts, totalMinutes }]) => ({
			zone,
			starts,
			totalMinutes,
		}));
}

module.exports = { zoneNightSessionStarts };
