"use strict";

function levelPeakHour(sessions) {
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
			(typeof rawLevel !== "number" || !Number.isFinite(rawLevel))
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

		let counts = byLevel.get(level);
		if (!counts) {
			counts = new Array(24).fill(0);
			byLevel.set(level, counts);
		}
		counts[startHour] += 1;
	}

	const result = [];
	for (const [level, counts] of byLevel.entries()) {
		let peakHour = 0;
		let starts = counts[0];
		for (let hour = 1; hour < 24; hour += 1) {
			if (counts[hour] > starts) {
				starts = counts[hour];
				peakHour = hour;
			}
		}
		result.push({ level, peakHour, starts });
	}

	return result.sort((a, b) => (a.level < b.level ? -1 : 1));
}

module.exports = { levelPeakHour };
