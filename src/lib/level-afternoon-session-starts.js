"use strict";

function levelAfternoonSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byLevel = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const rawLevel = session.level;
		if (
			typeof rawLevel !== "string" &&
			!(typeof rawLevel === "number" && Number.isFinite(rawLevel))
		) {
			continue;
		}

		const level = String(rawLevel).trim();
		if (!level) {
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

		let entry = byLevel.get(level);
		if (!entry) {
			entry = { level, afternoon: 0, other: 0 };
			byLevel.set(level, entry);
		}

		if (startHour >= 14 && startHour < 17) {
			entry.afternoon += 1;
		} else {
			entry.other += 1;
		}
	}

	return Array.from(byLevel.values()).sort((a, b) =>
		a.level < b.level ? -1 : 1,
	);
}

module.exports = { levelAfternoonSessionStarts };
