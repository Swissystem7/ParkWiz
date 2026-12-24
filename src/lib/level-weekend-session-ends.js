"use strict";

function levelWeekendSessionEnds(sessions) {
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
			level = String(session.level).trim();
			if (!level) {
				continue;
			}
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
			entry = { level, weekend: 0, weekday: 0 };
			byLevel.set(level, entry);
		}

		if (endDay === 0 || endDay === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	return Array.from(byLevel.values()).sort((a, b) =>
		a.level < b.level ? -1 : a.level > b.level ? 1 : 0,
	);
}

module.exports = { levelWeekendSessionEnds };
