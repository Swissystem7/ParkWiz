"use strict";

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const HOURS_PER_DAY = 24;

function hourlyFreeEvents(events, offsetMinutes = 0) {
	const counts = new Array(HOURS_PER_DAY).fill(0);

	if (!Array.isArray(events)) {
		return counts;
	}

	const offset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;
	const offsetMs = offset * MS_PER_MINUTE;

	for (const event of events) {
		if (event === null || typeof event !== "object" || Array.isArray(event)) {
			continue;
		}
		if (event.state !== "free") {
			continue;
		}
		if (typeof event.at !== "number" || !Number.isFinite(event.at)) {
			continue;
		}

		const shifted = event.at + offsetMs;
		if (!Number.isFinite(shifted)) {
			continue;
		}

		const hour =
			((Math.floor(shifted / MS_PER_HOUR) % HOURS_PER_DAY) + HOURS_PER_DAY) %
			HOURS_PER_DAY;
		counts[hour] += 1;
	}

	return counts;
}

module.exports = { hourlyFreeEvents };
