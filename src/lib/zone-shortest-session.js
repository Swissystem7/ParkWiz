"use strict";

function zoneShortestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const shortestMap = {};

	for (const session of sessions) {
		if (!session || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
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

		const duration = endMs - startMs;

		if (
			!Object.hasOwn(shortestMap, zone) ||
			duration < shortestMap[zone]
		) {
			shortestMap[zone] = duration;
		}
	}

	const results = Object.keys(shortestMap).map((zone) => ({
		zone,
		shortestMs: shortestMap[zone],
	}));

	results.sort((a, b) => {
		if (a.shortestMs !== b.shortestMs) {
			return a.shortestMs - b.shortestMs;
		}
		return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
	});

	return results;
}

module.exports = { zoneShortestSession };
