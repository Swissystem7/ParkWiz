"use strict";

function zoneEveningEntries(sessions) {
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

		const hour = session.startHour;
		if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
			continue;
		}

		let entry = counts.get(zone);
		if (!entry) {
			entry = { zone, evening: 0, other: 0 };
			counts.set(zone, entry);
		}

		if (hour >= 17 && hour < 22) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneEveningEntries };
