"use strict";

function zoneWeekdaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byZone = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		let zone = "";
		if (typeof item.zone === "string") {
			zone = item.zone.trim();
		} else if (typeof item.zone === "number" && Number.isFinite(item.zone)) {
			zone = String(item.zone).trim();
		}
		if (!zone) {
			return;
		}

		const startDay = item.startDay;
		if (!Number.isInteger(startDay) || startDay < 0 || startDay > 6) {
			return;
		}

		if (!byZone.has(zone)) {
			byZone.set(zone, { zone, weekday: 0, weekend: 0 });
		}
		const entry = byZone.get(zone);
		if (startDay >= 1 && startDay <= 5) {
			entry.weekday += 1;
		} else {
			entry.weekend += 1;
		}
	});

	return [...byZone.values()].sort((a, b) => (a.zone < b.zone ? -1 : 1));
}

module.exports = { zoneWeekdaySessionStarts };
