'use strict';

function levelWeekendSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byLevel = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		const rawLevel = item.level;
		const isValidLevel =
			typeof rawLevel === "string" ||
			(typeof rawLevel === "number" && Number.isFinite(rawLevel));
		if (!isValidLevel) {
			return;
		}

		const level = String(rawLevel).trim();
		if (!level) {
			return;
		}

		const startDay = item.startDay;
		if (!Number.isInteger(startDay) || startDay < 0 || startDay > 6) {
			return;
		}

		if (!byLevel.has(level)) {
			byLevel.set(level, { level, weekend: 0, weekday: 0 });
		}

		const entry = byLevel.get(level);
		if (startDay === 0 || startDay === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	});

	return [...byLevel.values()].sort((a, b) => (a.level < b.level ? -1 : 1));
}

module.exports = { levelWeekendSessionStarts };
