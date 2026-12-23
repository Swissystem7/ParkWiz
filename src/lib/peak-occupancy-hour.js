"use strict";

function peakOccupancyHour(events, offsetMinutes = 0) {
	if (!Array.isArray(events)) {
		return null;
	}

	const offsetMs =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes * 60 * 1000
			: 0;

	const counts = new Array(24).fill(0);

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const state =
			typeof event.state === "string" ? event.state.trim().toLowerCase() : "";
		if (state !== "occupied") {
			continue;
		}

		if (typeof event.at !== "number" || !Number.isFinite(event.at)) {
			continue;
		}

		const shifted = new Date(event.at + offsetMs);
		if (Number.isNaN(shifted.getTime())) {
			continue;
		}

		const hour = shifted.getUTCHours();
		counts[hour] += 1;
	}

	let bestHour = -1;
	let maxCount = 0;

	for (let h = 0; h < 24; h += 1) {
		if (counts[h] > maxCount) {
			maxCount = counts[h];
			bestHour = h;
		}
	}

	if (bestHour === -1) {
		return null;
	}

	return { hour: bestHour, count: maxCount };
}

module.exports = { peakOccupancyHour };
