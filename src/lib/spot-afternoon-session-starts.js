"use strict";

function spotAfternoonSessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = Object.create(null);

	for (const item of sessions) {
		if (item === null || typeof item !== "object") {
			continue;
		}

		let spot = "";
		if (typeof item.spot === "string") {
			spot = item.spot.trim();
		} else if (typeof item.spot === "number" && Number.isFinite(item.spot)) {
			spot = String(item.spot).trim();
		}

		if (!spot) {
			continue;
		}

		const startHour = item.startHour;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			continue;
		}

		if (!Object.hasOwn(counts, spot)) {
			counts[spot] = { spot, afternoon: 0, other: 0 };
		}

		if (startHour >= 14 && startHour < 17) {
			counts[spot].afternoon += 1;
		} else {
			counts[spot].other += 1;
		}
	}

	return Object.values(counts).sort((a, b) => (a.spot < b.spot ? -1 : 1));
}

module.exports = { spotAfternoonSessionStarts };
