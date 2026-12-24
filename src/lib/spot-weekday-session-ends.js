"use strict";

function spotWeekdaySessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let spot = "";
		if (typeof session.spot === "string") {
			spot = session.spot.trim();
		} else if (
			typeof session.spot === "number" &&
			Number.isFinite(session.spot)
		) {
			spot = String(session.spot).trim();
		}
		if (!spot) {
			continue;
		}

		const endDay = session.endDay;
		if (!Number.isInteger(endDay) || endDay < 0 || endDay > 6) {
			continue;
		}

		if (!counts.has(spot)) {
			counts.set(spot, { spot, weekday: 0, weekend: 0 });
		}
		const entry = counts.get(spot);
		if (endDay >= 1 && endDay <= 5) {
			entry.weekday += 1;
		} else {
			entry.weekend += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.spot < b.spot ? -1 : 1,
	);
}

module.exports = { spotWeekdaySessionEnds };
