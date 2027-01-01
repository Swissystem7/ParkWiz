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

function computeMedianMs(durations) {
	const sorted = [...durations].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	if (sorted.length % 2 === 1) {
		return Math.round(sorted[mid]);
	}
	return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function levelMedianSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const durationsByLevel = new Map();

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

		let durations = durationsByLevel.get(level);
		if (!durations) {
			durations = [];
			durationsByLevel.set(level, durations);
		}
		durations.push(endMs - startMs);
	}

	const results = [];
	for (const [level, durations] of durationsByLevel.entries()) {
		results.push({
			level,
			sessions: durations.length,
			medianMs: computeMedianMs(durations),
		});
	}

	results.sort((a, b) => {
		if (b.medianMs !== a.medianMs) {
			return b.medianMs - a.medianMs;
		}
		if (a.level < b.level) {
			return -1;
		}
		if (a.level > b.level) {
			return 1;
		}
		return 0;
	});

	return results;
}

module.exports = { levelMedianSession };
