"use strict";

function normalizeLevel(value) {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed ? trimmed : null;
	}
	if (typeof value === "number" && Number.isFinite(value)) {
		return String(value);
	}
	return null;
}

function isValidHour(value) {
	return (
		typeof value === "number" &&
		Number.isInteger(value) &&
		value >= 0 &&
		value <= 23
	);
}

function levelNightExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		const level = normalizeLevel(session.level);
		if (level === null || !isValidHour(session.endHour)) {
			continue;
		}

		let entry = counts.get(level);
		if (!entry) {
			entry = { level, night: 0, day: 0 };
			counts.set(level, entry);
		}

		if (session.endHour >= 22 || session.endHour < 6) {
			entry.night += 1;
		} else {
			entry.day += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.level < b.level ? -1 : a.level > b.level ? 1 : 0,
	);
}

module.exports = { levelNightExits };
