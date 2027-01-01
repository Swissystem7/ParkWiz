"use strict";

function spotLastExitHour(events, offsetMinutes) {
	if (!Array.isArray(events)) {
		return [];
	}

	const offset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;
	const latestHours = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const spotId =
			typeof event.spotId === "string" ? event.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const state =
			typeof event.state === "string"
				? event.state.trim().toLowerCase()
				: "";
		if (state !== "free") {
			continue;
		}

		const at = event.at;
		if (typeof at !== "number" || !Number.isFinite(at)) {
			continue;
		}

		const shiftedMs = at + offset * 60000;
		const hour = new Date(shiftedMs).getUTCHours();
		if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
			continue;
		}

		if (!latestHours.has(spotId)) {
			latestHours.set(spotId, hour);
		} else {
			if (hour > latestHours.get(spotId)) {
				latestHours.set(spotId, hour);
			}
		}
	}

	const result = [];
	for (const [spotId, latestHour] of latestHours) {
		result.push({ spotId, latestHour });
	}

	result.sort((a, b) => {
		if (b.latestHour !== a.latestHour) {
			return b.latestHour - a.latestHour;
		}
		return a.spotId.localeCompare(b.spotId);
	});

	return result;
}

module.exports = { spotLastExitHour };
