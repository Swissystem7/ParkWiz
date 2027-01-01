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

function nearestRankP90(durations) {
	const sorted = durations.slice().sort((a, b) => a - b);
	const index = Math.ceil(0.9 * sorted.length) - 1;
	return sorted[index];
}

function levelP90Session(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byLevel = new Map();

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

		let durations = byLevel.get(level);
		if (!durations) {
			durations = [];
			byLevel.set(level, durations);
		}
		durations.push(endMs - startMs);
	}

	const results = [];
	for (const [level, durations] of byLevel.entries()) {
		results.push({
			level,
			sessions: durations.length,
			p90Ms: nearestRankP90(durations),
		});
	}

	results.sort((a, b) => {
		if (b.p90Ms !== a.p90Ms) {
			return b.p90Ms - a.p90Ms;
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

module.exports = { levelP90Session };
