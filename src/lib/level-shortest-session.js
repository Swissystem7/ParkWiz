"use strict";

function levelShortestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const shortestByLevel = {};

	for (const session of sessions) {
		if (!session || typeof session !== "object" || Array.isArray(session)) {
			continue;
		}

		const { level, startMs, endMs } = session;

		const isLevelValid =
			(typeof level === "number" && Number.isFinite(level)) ||
			(typeof level === "string" && level !== "");

		if (!isLevelValid) {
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

		const normLevel = String(level);
		const duration = endMs - startMs;

		if (
			!Object.hasOwn(shortestByLevel, normLevel) ||
			duration < shortestByLevel[normLevel]
		) {
			shortestByLevel[normLevel] = duration;
		}
	}

	const result = Object.keys(shortestByLevel).map((level) => ({
		level,
		shortestMs: shortestByLevel[level],
	}));

	result.sort((a, b) => {
		if (a.shortestMs !== b.shortestMs) {
			return a.shortestMs - b.shortestMs;
		}
		return a.level.localeCompare(b.level);
	});

	return result;
}

module.exports = { levelShortestSession };
