'use strict';

function levelMiddaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const levelMap = {};

	sessions.forEach((session) => {
		if (session === null || typeof session !== 'object') {
			return;
		}

		if (session.level === undefined || session.level === null) {
			return;
		}

		const levelStr = String(session.level).trim();
		if (!levelStr) {
			return;
		}

		const startHour = Number(session.startHour);
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			return;
		}

		const durationMinutes = Number(session.durationMinutes);
		if (!Number.isFinite(durationMinutes) || durationMinutes < 0) {
			return;
		}

		if (startHour < 11 || startHour >= 14) {
			return;
		}

		if (!Object.hasOwn(levelMap, levelStr)) {
			levelMap[levelStr] = { level: levelStr, starts: 0, totalMinutes: 0 };
		}

		levelMap[levelStr].starts += 1;
		levelMap[levelStr].totalMinutes += durationMinutes;
	});

	return Object.values(levelMap).sort((a, b) => a.level.localeCompare(b.level));
}

module.exports = { levelMiddaySessionStarts };
