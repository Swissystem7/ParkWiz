"use strict";

function zoneWeekdaySessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let zone = "";
		if (typeof session.zone === "string") {
			zone = session.zone.trim();
		} else if (
			typeof session.zone === "number" &&
			Number.isFinite(session.zone)
		) {
			zone = String(session.zone).trim();
		}
		if (!zone) {
			continue;
		}

		const endDay = session.endDay;
		if (!Number.isInteger(endDay) || endDay < 0 || endDay > 6) {
			continue;
		}

		if (!counts.has(zone)) {
			counts.set(zone, { zone, weekday: 0, weekend: 0 });
		}
		const entry = counts.get(zone);
		if (endDay >= 1 && endDay <= 5) {
			entry.weekday += 1;
		} else {
			entry.weekend += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneWeekdaySessionEnds };
