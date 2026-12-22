"use strict";

function normalizeZone(rawZone) {
	if (typeof rawZone === "string") {
		const trimmed = rawZone.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (typeof rawZone === "number" && Number.isFinite(rawZone)) {
		return String(rawZone).trim();
	}
	return null;
}

function zoneEveningSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = normalizeZone(session.zone);
		if (zone === null) {
			continue;
		}

		const { startHour } = session;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			continue;
		}

		let entry = counts.get(zone);
		if (!entry) {
			entry = { evening: 0, other: 0 };
			counts.set(zone, entry);
		}

		if (startHour >= 17 && startHour < 21) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(counts.entries())
		.sort(([zoneA], [zoneB]) => (zoneA < zoneB ? -1 : 1))
		.map(([zone, entry]) => ({
			zone,
			evening: entry.evening,
			other: entry.other,
		}));
}

module.exports = { zoneEveningSessionStarts };
