"use strict";

function zoneNightExits(sessions) {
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
		const endHour = session.endHour;
		if (!Number.isInteger(endHour) || endHour < 0 || endHour > 23) {
			continue;
		}
		let entry = counts.get(zone);
		if (!entry) {
			entry = { night: 0, day: 0 };
			counts.set(zone, entry);
		}
		if (endHour >= 22 || endHour < 6) {
			entry.night += 1;
		} else {
			entry.day += 1;
		}
	}

	return Array.from(counts.entries(), ([zone, { night, day }]) => ({
		zone,
		night,
		day,
	})).sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0));
}

module.exports = { zoneNightExits };
