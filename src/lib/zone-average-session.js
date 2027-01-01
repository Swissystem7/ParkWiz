"use strict";

function zoneAverageSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byZone = new Map();

	for (const item of sessions) {
		if (item === null || typeof item !== "object") {
			continue;
		}

		const zone = typeof item.zone === "string" ? item.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const { startMs, endMs } = item;
		if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
			continue;
		}

		if (endMs < startMs) {
			continue;
		}

		let stats = byZone.get(zone);
		if (!stats) {
			stats = { sessions: 0, totalMs: 0 };
			byZone.set(zone, stats);
		}

		stats.sessions += 1;
		stats.totalMs += endMs - startMs;
	}

	const result = [];
	for (const [zone, stats] of byZone.entries()) {
		result.push({
			zone,
			sessions: stats.sessions,
			averageMs: Math.round(stats.totalMs / stats.sessions),
		});
	}

	result.sort((a, b) => {
		if (b.averageMs !== a.averageMs) {
			return b.averageMs - a.averageMs;
		}
		if (a.zone < b.zone) {
			return -1;
		}
		if (a.zone > b.zone) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { zoneAverageSession };
