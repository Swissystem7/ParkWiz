"use strict";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const HOURS_PER_DAY = 24;

function hourlyNetFlow(events, offsetMinutes = 0) {
	const buckets = new Array(HOURS_PER_DAY).fill(0);

	if (!Array.isArray(events)) {
		return buckets;
	}

	const safeOffset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;
	const offsetMs = safeOffset * MS_PER_MINUTE;

	for (const item of events) {
		if (item === null || typeof item !== "object") {
			continue;
		}
		if (typeof item.at !== "number" || !Number.isFinite(item.at)) {
			continue;
		}

		let delta = 0;
		if (item.state === "occupied") {
			delta = 1;
		} else if (item.state === "free") {
			delta = -1;
		} else {
			continue;
		}

		const shiftedMs = item.at + offsetMs;
		if (!Number.isFinite(shiftedMs)) {
			continue;
		}

		const totalHours = Math.floor(shiftedMs / MS_PER_HOUR);
		const hour = ((totalHours % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY;
		buckets[hour] += delta;
	}

	return buckets;
}

module.exports = { hourlyNetFlow };
