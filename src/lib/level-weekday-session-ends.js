"use strict";

function levelWeekdaySessionEnds(sessions) {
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
			level = String(session.level).trim();
		} else {
			continue;
		}

		const endDay = session.endDay;
		if (
			typeof endDay !== "number" ||
			!Number.isInteger(endDay) ||
			endDay < 0 ||
			endDay > 6
		) {
			continue;
		}

		let entry = byLevel.get(level);
		if (!entry) {
			entry = { level, weekday: 0, weekend: 0 };
			byLevel.set(level, entry);
		}

		if (endDay >= 1 && endDay <= 5) {
			entry.weekday += 1;
		} else {
			entry.weekend += 1;
		}
	}

	return Array.from(byLevel.values()).sort((a, b) =>
		a.level < b.level ? -1 : 1,
	);
}

module.exports = { levelWeekdaySessionEnds };
