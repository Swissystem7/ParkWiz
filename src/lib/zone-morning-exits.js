"use strict";

function zoneMorningExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byZone = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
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

		let entry = byZone.get(zone);
		if (!entry) {
			entry = { zone, morning: 0, other: 0 };
			byZone.set(zone, entry);
		}

		if (endHour >= 6 && endHour < 12) {
			entry.morning += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(byZone.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneMorningExits };
