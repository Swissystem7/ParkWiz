"use strict";

function spotP90Session(sessions) {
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

		const duration = endMs - startMs;
		if (!Number.isFinite(duration)) {
			continue;
		}

		if (!Object.hasOwn(bySpot, spotId)) {
			bySpot[spotId] = [];
		}
		bySpot[spotId].push(duration);
	}

	return Object.keys(bySpot)
		.map((spotId) => {
			const durations = bySpot[spotId];
			durations.sort((a, b) => a - b);
			const index = Math.ceil(0.9 * durations.length) - 1;
			return {
				spotId,
				sessions: durations.length,
				p90Ms: durations[index],
			};
		})
		.sort((a, b) => {
			if (b.p90Ms !== a.p90Ms) {
				return b.p90Ms - a.p90Ms;
			}
			return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
		});
}

module.exports = { spotP90Session };
