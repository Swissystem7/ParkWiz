"use strict";

function zoneWeekendSessionStarts(sessions) {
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

		const startDay = session.startDay;
		if (!Number.isInteger(startDay) || startDay < 0 || startDay > 6) {
			continue;
		}

		if (!counts.has(zone)) {
			counts.set(zone, { zone, weekend: 0, weekday: 0 });
		}
		const entry = counts.get(zone);
		if (startDay === 0 || startDay === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) => {
		return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
	});
}

module.exports = { zoneWeekendSessionStarts };
