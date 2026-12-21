"use strict";

function zoneMorningSessionStarts(sessions) {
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
		if (
			!Number.isInteger(session.startHour) ||
			session.startHour < 0 ||
			session.startHour > 23
		) {
			continue;
		}
		if (
			typeof session.durationMinutes !== "number" ||
			!Number.isFinite(session.durationMinutes) ||
			session.durationMinutes < 0
		) {
			continue;
		}
		if (session.startHour < 6 || session.startHour >= 12) {
			continue;
		}

		const entry = byZone.get(zone) || { zone, starts: 0, totalMinutes: 0 };
		entry.starts += 1;
		entry.totalMinutes += session.durationMinutes;
		byZone.set(zone, entry);
	}

	return Array.from(byZone.values()).sort((a, b) => {
		return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
	});
}

module.exports = { zoneMorningSessionStarts };
