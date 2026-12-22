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

function levelDwellAverage(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const totals = new Map();

	for (const item of sessions) {
		if (item === null || typeof item !== "object") {
			continue;
		}

		const level = normalizeLevel(item.level);
		if (level === null) {
			continue;
		}

		if (
			typeof item.startMs !== "number" ||
			!Number.isFinite(item.startMs) ||
			typeof item.endMs !== "number" ||
			!Number.isFinite(item.endMs)
		) {
			continue;
		}

		const duration = item.endMs - item.startMs;
		if (duration < 0 || !Number.isFinite(duration)) {
			continue;
		}

		const entry = totals.get(level);
		if (entry) {
			entry.sessions += 1;
			entry.totalMs += duration;
		} else {
			totals.set(level, { sessions: 1, totalMs: duration });
		}
	}

	const levels = Array.from(totals.keys()).sort();
	return levels.map((level) => {
		const entry = totals.get(level);
		return {
			level,
			sessions: entry.sessions,
			averageMs: Math.round(entry.totalMs / entry.sessions),
		};
	});
}

module.exports = { levelDwellAverage };
