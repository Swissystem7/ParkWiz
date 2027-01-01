"use strict";

function hourlyOccupiedEvents(events, offsetMinutes) {
	const counts = new Array(24).fill(0);

	if (!Array.isArray(events)) {
		return counts;
	}

	const offset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const state =
			typeof event.state === "string" ? event.state.trim().toLowerCase() : "";
		if (state !== "occupied") {
			continue;
		}

		const at = event.at;
		if (typeof at !== "number" || !Number.isFinite(at)) {
			continue;
		}

		const adjustedAt = at + offset * 60 * 1000;
		const d = new Date(adjustedAt);
		const hour = d.getUTCHours();

		if (Number.isInteger(hour) && hour >= 0 && hour <= 23) {
			counts[hour] += 1;
		}
	}

	return counts;
}

module.exports = { hourlyOccupiedEvents };
