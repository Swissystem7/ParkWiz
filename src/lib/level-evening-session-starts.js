'use strict';

function levelEveningSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		let level = '';
		if (typeof item.level === 'string') {
			level = item.level.trim();
		} else if (
			typeof item.level === 'number' &&
			Number.isFinite(item.level)
		) {
			level = String(item.level).trim();
		}

		if (!level) {
			return;
		}

		if (
			!Number.isInteger(item.startHour) ||
			item.startHour < 0 ||
			item.startHour > 23
		) {
			return;
		}

		if (!counts.has(level)) {
			counts.set(level, { level, evening: 0, other: 0 });
		}

		const entry = counts.get(level);
		if (item.startHour >= 17 && item.startHour < 21) {
			entry.evening += 1;
		} else {
			entry.other += 1;
		}
	});

	const result = Array.from(counts.values());
	result.sort((a, b) => (a.level < b.level ? -1 : 1));

	return result;
}

module.exports = { levelEveningSessionStarts };
