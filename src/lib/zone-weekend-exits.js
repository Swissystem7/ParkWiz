"use strict";

function zoneWeekendExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const weekday = session.endWeekday;
		if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
			continue;
		}

		let entry = counts.get(zone);
		if (!entry) {
			entry = { zone, weekend: 0, weekday: 0 };
			counts.set(zone, entry);
		}

		if (weekday === 5 || weekday === 6) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	return Array.from(counts.values()).sort((a, b) =>
		a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0,
	);
}

module.exports = { zoneWeekendExits };
