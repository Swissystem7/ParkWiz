"use strict";

function zoneWeekendSessionEnds(sessions) {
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

		if (
			!Number.isInteger(session.endDay) ||
			session.endDay < 0 ||
			session.endDay > 6
		) {
			continue;
		}

		let entry = counts.get(zone);
		if (!entry) {
			entry = { zone, weekend: 0, weekday: 0 };
			counts.set(zone, entry);
		}

		if (session.endDay === 0 || session.endDay === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : 1,
	);
}

module.exports = { zoneWeekendSessionEnds };
