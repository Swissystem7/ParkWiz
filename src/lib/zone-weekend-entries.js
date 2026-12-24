"use strict";

function zoneWeekendEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const wd = session.startWeekday;
		if (typeof wd !== "number" || !Number.isInteger(wd) || wd < 0 || wd > 6) {
			continue;
		}

		let record = map.get(zone);
		if (!record) {
			record = { zone, weekend: 0, weekday: 0 };
			map.set(zone, record);
		}

		if (wd === 5 || wd === 6) {
			record.weekend += 1;
		} else {
			record.weekday += 1;
		}
	}

	return Array.from(map.values()).sort((a, b) => {
		return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
	});
}

module.exports = { zoneWeekendEntries };
