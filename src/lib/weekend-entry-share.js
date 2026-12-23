"use strict";

function weekendEntryShare(events, offsetMinutes = 0, weekendDays = [5, 6]) {
	if (!Array.isArray(events)) {
		return { total: 0, weekend: 0, share: 0 };
	}

	const validWeekendDays = Array.isArray(weekendDays) ? weekendDays : [5, 6];
	const offsetMs = Number.isFinite(Number(offsetMinutes)) ? Number(offsetMinutes) * 60000 : 0;

	let total = 0;
	let weekend = 0;

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		if (event.state !== "occupied") {
			continue;
		}

		const at = event.at;
		if (typeof at !== "number" || !Number.isFinite(at)) {
			continue;
		}

		const shiftedTime = at + offsetMs;
		if (!Number.isFinite(shiftedTime)) {
			continue;
		}

		const d = new Date(shiftedTime);
		if (isNaN(d.getTime())) {
			continue;
		}

		const dayOfWeek = d.getUTCDay();

		total += 1;
		if (validWeekendDays.includes(dayOfWeek)) {
			weekend += 1;
		}
	}

	const share = total === 0 ? 0 : Number((weekend / total).toFixed(3));

	return { total, weekend, share };
}

module.exports = { weekendEntryShare };
