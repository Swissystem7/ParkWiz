"use strict";

function zoneDwellAverage(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const stats = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		if (typeof session.zone !== "string") {
			continue;
		}
		const zone = session.zone.trim();
		if (!zone) {
			continue;
		}

		const { startMs, endMs } = session;
		if (
			typeof startMs !== "number" ||
			typeof endMs !== "number" ||
			!Number.isFinite(startMs) ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const durationMs = endMs - startMs;
		const existing = stats.get(zone);
		if (existing) {
			existing.sessions += 1;
			existing.totalMs += durationMs;
		} else {
			stats.set(zone, { sessions: 1, totalMs: durationMs });
		}
	}

	return Array.from(stats.entries())
		.sort(([zoneA], [zoneB]) => (zoneA < zoneB ? -1 : zoneA > zoneB ? 1 : 0))
		.map(([zone, entry]) => ({
			zone,
			sessions: entry.sessions,
			averageMs: Math.round(entry.totalMs / entry.sessions),
		}));
}

module.exports = { zoneDwellAverage };
