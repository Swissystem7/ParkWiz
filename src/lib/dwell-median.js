"use strict";

function computeMedian(durations) {
	if (durations.length === 0) return 0;
	const sorted = [...durations].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	if (sorted.length % 2 === 1) {
		return sorted[mid];
	}
	const avg = (sorted[mid - 1] + sorted[mid]) / 2;
	return Math.round(avg);
}

function dwellMedian(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const zoneMap = {};

	for (const session of sessions) {
		if (!session || typeof session !== "object") {
			continue;
		}

		const zone =
			typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const startMs = session.startMs;
		const endMs = session.endMs;

		if (
			typeof startMs !== "number" ||
			!Number.isFinite(startMs) ||
			typeof endMs !== "number" ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		if (!Object.hasOwn(zoneMap, zone)) {
			zoneMap[zone] = [];
		}
		zoneMap[zone].push(endMs - startMs);
	}

	const result = Object.keys(zoneMap)
		.sort()
		.map((zone) => ({
			zone,
			sessions: zoneMap[zone].length,
			medianMs: computeMedian(zoneMap[zone]),
		}));

	return result;
}

module.exports = { dwellMedian };
