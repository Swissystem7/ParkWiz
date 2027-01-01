"use strict";

function computeP75(durations) {
	if (durations.length === 0) return 0;
	const sorted = [...durations].sort((a, b) => a - b);
	const n = sorted.length;
	const index = Math.ceil(0.75 * n) - 1;
	const clampedIndex = Math.max(0, Math.min(n - 1, index));
	return sorted[clampedIndex];
}

function zoneP75Session(sessions) {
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
		.map((zone) => ({
			zone,
			sessions: zoneMap[zone].length,
			p75Ms: computeP75(zoneMap[zone]),
		}))
		.sort((a, b) => {
			if (b.p75Ms !== a.p75Ms) {
				return b.p75Ms - a.p75Ms; // sorted by p75Ms descending
			}
			return a.zone.localeCompare(b.zone); // then zone ascending
		});

	return result;
}

module.exports = { zoneP75Session };
