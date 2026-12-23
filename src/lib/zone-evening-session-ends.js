"use strict";

function zoneEveningSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byZone = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let zone;
		if (typeof session.zone === "string") {
			const trimmed = session.zone.trim();
			if (!trimmed) {
				continue;
			}
			zone = trimmed;
		} else if (
			typeof session.zone === "number" &&
			Number.isFinite(session.zone)
		) {
			zone = String(session.zone);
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

		let entry = byZone.get(zone);
		if (!entry) {
			entry = { zone, evening: 0, other: 0 };
			byZone.set(zone, entry);
		}

		if (endHour >= 17 && endHour < 21) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(byZone.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneEveningSessionEnds };
