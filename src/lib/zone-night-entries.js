"use strict";

function zoneNightEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const zoneMap = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const hour = session.startHour;
		if (
			typeof hour !== "number" ||
			!Number.isInteger(hour) ||
			hour < 0 ||
			hour > 23
		) {
			continue;
		}

		if (!zoneMap.has(zone)) {
			zoneMap.set(zone, { zone, night: 0, day: 0 });
		}

		const entry = zoneMap.get(zone);
		if (hour >= 22 || hour < 6) {
			entry.night += 1;
		} else {
			entry.day += 1;
		}
	}

	return Array.from(zoneMap.values()).sort((a, b) =>
		a.zone.localeCompare(b.zone),
	);
}

module.exports = { zoneNightEntries };
