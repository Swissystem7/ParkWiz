"use strict";

function levelEveningSessionEnds(sessions) {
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

		const endHour = session.endHour;
		if (
			typeof endHour !== "number" ||
			!Number.isInteger(endHour) ||
			endHour < 0 ||
			endHour > 23
		) {
			continue;
		}

		let entry = byLevel.get(level);
		if (!entry) {
			entry = { level, evening: 0, other: 0 };
			byLevel.set(level, entry);
		}

		if (endHour >= 17 && endHour < 21) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(byLevel.values()).sort((a, b) =>
		a.level < b.level ? -1 : a.level > b.level ? 1 : 0,
	);
}

module.exports = { levelEveningSessionEnds };
