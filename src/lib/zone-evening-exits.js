'use strict';

function zoneEveningExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	sessions.forEach((session) => {
		if (session === null || typeof session !== "object") {
			return;
		}

		const zone =
			typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			return;
		}

		const endHour = session.endHour;
		if (!Number.isInteger(endHour) || endHour < 0 || endHour > 23) {
			return;
		}

		if (!counts.has(zone)) {
			counts.set(zone, { zone, evening: 0, other: 0 });
		}

		const entry = counts.get(zone);
		if (endHour >= 17 && endHour < 22) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	});

	return Array.from(counts.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneEveningExits };
