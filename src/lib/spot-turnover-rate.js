"use strict";

function spotTurnoverRate(sessions, hours) {
	if (!Array.isArray(sessions) || typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0) {
		return [];
	}

	const counts = {};

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		let spot = session.spot;
		if (typeof spot !== "string") {
			continue;
		}
		spot = spot.trim();
		if (!spot) {
			continue;
		}

		if (!Object.hasOwn(counts, spot)) {
			counts[spot] = 0;
		}
		counts[spot] += 1;
	}

	const results = [];
	for (const [spot, sessionsCount] of Object.entries(counts)) {
		const perHour = Number((sessionsCount / hours).toFixed(2));
		results.push({
			spot,
			sessions: sessionsCount,
			perHour,
		});
	}

	results.sort((a, b) => {
		if (b.perHour !== a.perHour) {
			return b.perHour - a.perHour;
		}
		return a.spot.localeCompare(b.spot);
	});

	return results;
}

module.exports = { spotTurnoverRate };
