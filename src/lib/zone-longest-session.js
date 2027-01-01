"use strict";

function zoneLongestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const maxMsByZone = {};

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const startMs = session.startMs;
		const endMs = session.endMs;

		if (typeof startMs !== "number" || !Number.isFinite(startMs)) {
			continue;
		}
		if (typeof endMs !== "number" || !Number.isFinite(endMs)) {
			continue;
		}

		if (endMs < startMs) {
			continue;
		}

		const duration = endMs - startMs;

		if (!Object.hasOwn(maxMsByZone, zone) || duration > maxMsByZone[zone]) {
			maxMsByZone[zone] = duration;
		}
	}

	const results = Object.keys(maxMsByZone).map((zone) => ({
		zone,
		longestMs: maxMsByZone[zone],
	}));

	results.sort((a, b) => {
		if (b.longestMs !== a.longestMs) {
			return b.longestMs - a.longestMs;
		}
		return a.zone.localeCompare(b.zone);
	});

	return results;
}

module.exports = { zoneLongestSession };
