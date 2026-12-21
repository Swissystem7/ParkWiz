"use strict";

function zoneAfternoonSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byZone = new Map();

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
			continue;
		}

		const zone =
			typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const startHour = session.startHour;
		if (
			typeof startHour !== "number" ||
			!Number.isInteger(startHour) ||
			startHour < 0 ||
			startHour > 23
		) {
			continue;
		}

		const durationMinutes = session.durationMinutes;
		if (
			typeof durationMinutes !== "number" ||
			!Number.isFinite(durationMinutes) ||
			durationMinutes < 0
		) {
			continue;
		}

		if (startHour < 12 || startHour >= 17) {
			continue;
		}

		const entry = byZone.get(zone) || { zone, starts: 0, totalMinutes: 0 };
		entry.starts += 1;
		entry.totalMinutes += durationMinutes;
		byZone.set(zone, entry);
	}

	return Array.from(byZone.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneAfternoonSessionStarts };
