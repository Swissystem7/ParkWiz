"use strict";

function spotLongestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const longestBySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const { spotId, startMs, endMs } = session;
		if (typeof spotId !== "string" || spotId.trim().length === 0) {
			continue;
		}
		if (
			typeof startMs !== "number" ||
			typeof endMs !== "number" ||
			!Number.isFinite(startMs) ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const duration = endMs - startMs;
		if (!Number.isFinite(duration)) {
			continue;
		}

		const prev = longestBySpot.get(spotId);
		if (prev === undefined || duration > prev) {
			longestBySpot.set(spotId, duration);
		}
	}

	const result = [];
	for (const [spotId, longestMs] of longestBySpot.entries()) {
		result.push({ spotId, longestMs });
	}

	result.sort((a, b) => {
		if (b.longestMs !== a.longestMs) {
			return b.longestMs - a.longestMs;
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

module.exports = { spotLongestSession };
