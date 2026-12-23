"use strict";

function dwellAverage(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = Object.create(null);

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
			!Number.isFinite(endMs)
		) {
			continue;
		}
		if (endMs < startMs) {
			continue;
		}

		if (!Object.hasOwn(bySpot, spotId)) {
			bySpot[spotId] = { totalMs: 0, count: 0 };
		}
		bySpot[spotId].totalMs += endMs - startMs;
		bySpot[spotId].count += 1;
	}

	return Object.keys(bySpot)
		.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
		.map((spotId) => ({
			spotId,
			sessions: bySpot[spotId].count,
			averageMs: Math.round(bySpot[spotId].totalMs / bySpot[spotId].count),
		}));
}

module.exports = { dwellAverage };
