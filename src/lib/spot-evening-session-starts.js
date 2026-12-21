"use strict";

function spotEveningSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const map = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		const spot = typeof item.spot === "string" ? item.spot.trim() : "";
		if (!spot) {
			return;
		}

		const startHour = item.startHour;
		if (
			typeof startHour !== "number" ||
			!Number.isInteger(startHour) ||
			startHour < 0 ||
			startHour > 23
		) {
			return;
		}

		const durationMinutes = item.durationMinutes;
		if (
			typeof durationMinutes !== "number" ||
			!Number.isFinite(durationMinutes) ||
			durationMinutes < 0
		) {
			return;
		}

		if (startHour < 18 || startHour >= 22) {
			return;
		}

		if (!map.has(spot)) {
			map.set(spot, { starts: 0, totalMinutes: 0 });
		}

		const entry = map.get(spot);
		entry.starts += 1;
		entry.totalMinutes += durationMinutes;
	});

	const result = [];
	map.forEach((val, spot) => {
		result.push({
			spot,
			starts: val.starts,
			totalMinutes: val.totalMinutes,
		});
	});

	result.sort((a, b) => a.spot.localeCompare(b.spot));
	return result;
}

module.exports = { spotEveningSessionStarts };
