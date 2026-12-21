"use strict";

/**
 * Counts morning session ends for each parking level.
 *
 * @param {Array<Object>} sessions - Array of {level, endHour, durationMinutes}
 * @returns {Array<Object>} - [{level, ends, totalMinutes}] for morning ends only, per level, sorted by level ascending
 */
function levelMorningSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const levelMap = {};

	sessions.forEach((session) => {
		if (session === null || typeof session !== "object") {
			return;
		}

		const rawLevel = session.level;
		if (rawLevel === undefined || rawLevel === null || rawLevel === "") {
			return;
		}

		if (typeof rawLevel !== "string" && typeof rawLevel !== "number") {
			return;
		}

		const levelStr = String(rawLevel);
		if (!levelStr.trim()) {
			return;
		}

		const endHour = session.endHour;
		if (!Number.isInteger(endHour) || endHour < 0 || endHour > 23) {
			return;
		}

		// Morning is endHour >= 6 and endHour < 12
		if (endHour < 6 || endHour >= 12) {
			return;
		}

		const durationMinutes = session.durationMinutes;
		if (typeof durationMinutes !== "number" || !Number.isFinite(durationMinutes) || durationMinutes < 0) {
			return;
		}

		if (!Object.hasOwn(levelMap, levelStr)) {
			levelMap[levelStr] = { ends: 0, totalMinutes: 0 };
		}

		levelMap[levelStr].ends += 1;
		levelMap[levelStr].totalMinutes += durationMinutes;
	});

	const result = Object.keys(levelMap).map((level) => {
		return {
			level,
			ends: levelMap[level].ends,
			totalMinutes: levelMap[level].totalMinutes,
		};
	});

	// Sort by level ascending (string comparison or numerical/lexicographical order)
	result.sort((a, b) => {
		if (a.level < b.level) return -1;
		if (a.level > b.level) return 1;
		return 0;
	});

	return result;
}

module.exports = { levelMorningSessionEnds };
