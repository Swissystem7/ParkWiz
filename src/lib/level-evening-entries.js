"use strict";

function levelEveningEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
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

		let entry = counts.get(level);
		if (!entry) {
			entry = { level, evening: 0, other: 0 };
			counts.set(level, entry);
		}

		if (startHour >= 17 && startHour < 22) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) => {
		if (a.level < b.level) {
			return -1;
		}
		if (a.level > b.level) {
			return 1;
		}
		return 0;
	});
}

module.exports = { levelEveningEntries };
