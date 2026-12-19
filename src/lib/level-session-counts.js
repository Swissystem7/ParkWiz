"use strict";

function levelSessionCounts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const countsMap = {};

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
			continue;
		}

		const { level, startMs, endMs } = session;

		let validLevel = false;
		let normLevel = "";
		if (typeof level === "string") {
			if (level.length > 0) {
				validLevel = true;
				normLevel = level;
			}
		} else if (typeof level === "number" && Number.isFinite(level)) {
			validLevel = true;
			normLevel = String(level);
		}

		if (!validLevel) {
			continue;
		}

		if (
			typeof startMs !== "number" ||
			!Number.isFinite(startMs) ||
			typeof endMs !== "number" ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		if (!Object.hasOwn(countsMap, normLevel)) {
			countsMap[normLevel] = 0;
		}
		countsMap[normLevel] += 1;
	}

	const result = Object.keys(countsMap).map((level) => ({
		level,
		sessions: countsMap[level],
	}));

	result.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		return a.level.localeCompare(b.level);
	});

	return result;
}

module.exports = { levelSessionCounts };
