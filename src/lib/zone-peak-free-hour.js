"use strict";

function zonePeakFreeHour(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const zoneRaw = event.zone;
		const zone =
			typeof zoneRaw === "string" ||
			(typeof zoneRaw === "number" && Number.isFinite(zoneRaw))
				? String(zoneRaw).trim()
				: "";
		if (!zone) {
			continue;
		}

		const state =
			typeof event.state === "string" ? event.state.trim().toLowerCase() : "";
		if (state !== "free") {
			continue;
		}

		const hour = event.hour;
		if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
			continue;
		}

		let byHour = counts.get(zone);
		if (!byHour) {
			byHour = new Array(24).fill(0);
			counts.set(zone, byHour);
		}
		byHour[hour] += 1;
	}

	const result = [];

	for (const [zone, byHour] of counts.entries()) {
		let bestHour = 0;
		let bestCount = 0;
		for (let hour = 0; hour < 24; hour += 1) {
			if (byHour[hour] > bestCount) {
				bestCount = byHour[hour];
				bestHour = hour;
			}
		}
		result.push({ zone, hour: bestHour, freeEvents: bestCount });
	}

	result.sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0));

	return result;
}

module.exports = { zonePeakFreeHour };
