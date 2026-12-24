"use strict";

function spotWeekendSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const spotValue = session.spot;
		if (
			typeof spotValue !== "string" &&
			(typeof spotValue !== "number" || !Number.isFinite(spotValue))
		) {
			continue;
		}
		const spot = String(spotValue).trim();
		if (!spot) {
			continue;
		}

		const startDay = session.startDay;
		if (!Number.isInteger(startDay) || startDay < 0 || startDay > 6) {
			continue;
		}

		if (!counts.has(spot)) {
			counts.set(spot, { spot, weekend: 0, weekday: 0 });
		}
		const entry = counts.get(spot);
		if (startDay === 0 || startDay === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.spot < b.spot ? -1 : 1,
	);
}

module.exports = { spotWeekendSessionStarts };
