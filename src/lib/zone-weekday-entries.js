"use strict";

function zoneWeekdayEntries(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	for (const session of sessions) {
		if (!session || typeof session !== "object") {
			continue;
		}

		const zone = typeof session.zone === "string" ? session.zone.trim() : "";
		if (!zone) {
			continue;
		}

		const wd = session.startWeekday;
		if (
			typeof wd !== "number" ||
			!Number.isInteger(wd) ||
			wd < 0 ||
			wd > 6
		) {
			continue;
		}

		if (!map.has(zone)) {
			map.set(zone, [0, 0, 0, 0, 0, 0, 0]);
		}

		const weekdays = map.get(zone);
		weekdays[wd] += 1;
	}

	const zones = Array.from(map.keys()).sort();
	const result = [];

	for (const zone of zones) {
		result.push({
			zone,
			weekdays: map.get(zone),
		});
	}

	return result;
}

module.exports = { zoneWeekdayEntries };
