'use strict';

function levelMiddaySessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = {};

	sessions.forEach((session) => {
		if (session === null || typeof session !== 'object') {
			return;
		}

		const levelRaw = session.level;
		if (
			levelRaw === undefined ||
			levelRaw === null ||
			(typeof levelRaw === 'string' && !levelRaw.trim()) ||
			(typeof levelRaw === 'number' && !Number.isFinite(levelRaw))
		) {
			return;
		}

		const level = String(levelRaw).trim();
		if (!level) {
			return;
		}

		const endHour = session.endHour;
		if (typeof endHour !== 'number' || !Number.isInteger(endHour) || endHour < 0 || endHour > 23) {
			return;
		}

		if (!Object.hasOwn(counts, level)) {
			counts[level] = { level, midday: 0, other: 0 };
		}

		if (endHour >= 11 && endHour < 14) {
			counts[level].midday += 1;
		} else {
			counts[level].other += 1;
		}
	});

	return Object.values(counts).sort((a, b) => a.level.localeCompare(b.level));
}

module.exports = { levelMiddaySessionEnds };
