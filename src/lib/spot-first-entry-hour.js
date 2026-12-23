"use strict";

function spotFirstEntryHour(events, offsetMinutes) {
	if (!Array.isArray(events)) {
		return [];
	}

	const offset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;

	const earliestBySpot = new Map();

	for (const ev of events) {
		if (!ev || typeof ev !== "object") {
			continue;
		}

		const spotId = typeof ev.spotId === "string" ? ev.spotId : "";
		if (!spotId) {
			continue;
		}

		const state =
			typeof ev.state === "string" ? ev.state.trim().toLowerCase() : "";
		if (state !== "occupied") {
			continue;
		}

		const at = ev.at;
		if (typeof at !== "number" || !Number.isFinite(at)) {
			continue;
		}

		const adjustedAt = at + offset * 60 * 1000;
		const hour = new Date(adjustedAt).getUTCHours();

		if (!earliestBySpot.has(spotId)) {
			earliestBySpot.set(spotId, hour);
		} else {
			const currentMin = earliestBySpot.get(spotId);
			if (hour < currentMin) {
				earliestBySpot.set(spotId, hour);
			}
		}
	}

	const results = [];
	for (const [spotId, earliestHour] of earliestBySpot.entries()) {
		results.push({ spotId, earliestHour });
	}

	results.sort((a, b) => {
		if (a.earliestHour !== b.earliestHour) {
			return a.earliestHour - b.earliestHour;
		}
		return a.spotId.localeCompare(b.spotId);
	});

	return results;
}

module.exports = { spotFirstEntryHour };
