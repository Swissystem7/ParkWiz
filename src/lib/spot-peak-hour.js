"use strict";

function spotPeakHour(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const rawSpot = session.spot;
		if (
			typeof rawSpot !== "string" &&
			!(typeof rawSpot === "number" && Number.isFinite(rawSpot))
		) {
			continue;
		}

		const spot = String(rawSpot).trim();
		if (!spot) {
			continue;
		}

		const startHour = session.startHour;
		if (
			typeof startHour !== "number" ||
			!Number.isInteger(startHour) ||
			startHour < 0 ||
			startHour > 23
		) {
			continue;
		}

		let counts = bySpot.get(spot);
		if (!counts) {
			counts = new Array(24).fill(0);
			bySpot.set(spot, counts);
		}
		counts[startHour] += 1;
	}

	const result = [];
	for (const [spot, counts] of bySpot.entries()) {
		let peakHour = 0;
		let starts = 0;
		for (let hour = 0; hour < 24; hour += 1) {
			if (counts[hour] > starts) {
				starts = counts[hour];
				peakHour = hour;
			}
		}
		result.push({ spot, peakHour, starts });
	}

	return result.sort((a, b) => (a.spot < b.spot ? -1 : 1));
}

module.exports = { spotPeakHour };
