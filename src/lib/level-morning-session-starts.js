"use strict";

function levelMorningSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byLevel = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let level;
		if (typeof session.level === "string") {
			const trimmed = session.level.trim();
			if (!trimmed) {
				continue;
			}
			level = trimmed;
		} else if (
			typeof session.level === "number" &&
			Number.isFinite(session.level)
		) {
			level = String(session.level);
		} else {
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

		if (startHour < 6 || startHour >= 12) {
			continue;
		}

		let entry = byLevel.get(level);
		if (!entry) {
			entry = { level, starts: 0, totalMinutes: 0 };
			byLevel.set(level, entry);
		}

		entry.starts += 1;
		entry.totalMinutes += durationMinutes;
	}

	return Array.from(byLevel.values()).sort((a, b) =>
		a.level < b.level ? -1 : a.level > b.level ? 1 : 0,
	);
}

module.exports = { levelMorningSessionStarts };
