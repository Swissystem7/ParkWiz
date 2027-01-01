"use strict";

function spotShortestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const shortestBySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const { spotId, startMs, endMs } = session;
		if (typeof spotId !== "string" || spotId.trim().length === 0) {
			continue;
		}
		if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
			continue;
		}
		if (endMs < startMs) {
			continue;
		}

		const duration = endMs - startMs;
		if (!Number.isFinite(duration)) {
			continue;
		}

		const current = shortestBySpot.get(spotId);
		if (current === undefined || duration < current) {
			shortestBySpot.set(spotId, duration);
		}
	}

	const result = [];
	for (const [spotId, shortestMs] of shortestBySpot.entries()) {
		result.push({ spotId, shortestMs });
	}

	result.sort((a, b) => {
		if (a.shortestMs !== b.shortestMs) {
			return a.shortestMs - b.shortestMs;
		}
		if (a.spotId < b.spotId) {
			return -1;
		}
		if (a.spotId > b.spotId) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { spotShortestSession };
