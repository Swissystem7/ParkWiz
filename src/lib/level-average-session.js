"use strict";

function normalizeLevel(value) {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (typeof value === "number" && Number.isFinite(value)) {
		return String(value);
	}
	return null;
}

function levelAverageSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const statsByLevel = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const level = normalizeLevel(session.level);
		if (level === null) {
			continue;
		}

		const { startMs, endMs } = session;
		if (
			typeof startMs !== "number" ||
			!Number.isFinite(startMs) ||
			typeof endMs !== "number" ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const durationMs = endMs - startMs;
		if (!Number.isFinite(durationMs)) {
			continue;
		}

		const entry = statsByLevel.get(level);
		if (entry) {
			entry.sessions += 1;
			entry.totalMs += durationMs;
		} else {
			statsByLevel.set(level, { sessions: 1, totalMs: durationMs });
		}
	}

	const result = [];
	for (const [level, entry] of statsByLevel.entries()) {
		result.push({
			level,
			sessions: entry.sessions,
			averageMs: Math.round(entry.totalMs / entry.sessions),
		});
	}

	result.sort((a, b) => {
		if (b.averageMs !== a.averageMs) {
			return b.averageMs - a.averageMs;
		}
		if (a.level < b.level) {
			return -1;
		}
		if (a.level > b.level) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { levelAverageSession };
