"use strict";

function weekdaySessionDuration(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
			continue;
		}

		const { startWeekday, startMs, endMs } = session;

		if (
			typeof startWeekday !== "number" ||
			!Number.isInteger(startWeekday) ||
			startWeekday < 0 ||
			startWeekday > 6 ||
			typeof startMs !== "number" ||
			typeof endMs !== "number" ||
			!Number.isFinite(startMs) ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const durationMs = endMs - startMs;

		if (!map.has(startWeekday)) {
			map.set(startWeekday, { weekday: startWeekday, sessions: 0, totalMs: 0 });
		}

		const entry = map.get(startWeekday);
		entry.sessions += 1;
		entry.totalMs += durationMs;
	}

	const result = Array.from(map.values());
	result.sort((a, b) => a.weekday - b.weekday);
	return result;
}

module.exports = { weekdaySessionDuration };
