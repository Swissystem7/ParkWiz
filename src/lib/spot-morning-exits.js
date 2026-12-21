"use strict";

function spotMorningExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		let spot;
		if (typeof item.spot === "string" && item.spot.length > 0) {
			spot = String(item.spot);
		} else if (
			typeof item.spot === "number" &&
			Number.isFinite(item.spot)
		) {
			spot = String(item.spot);
		} else {
			return;
		}

		if (
			!Number.isInteger(item.endHour) ||
			item.endHour < 0 ||
			item.endHour > 23
		) {
			return;
		}

		if (!bySpot.has(spot)) {
			bySpot.set(spot, { spot, morning: 0, other: 0 });
		}

		const entry = bySpot.get(spot);
		if (item.endHour >= 6 && item.endHour < 12) {
			entry.morning += 1;
		} else {
			entry.other += 1;
		}
	});

	return Array.from(bySpot.values()).sort((a, b) => {
		if (a.spot < b.spot) {
			return -1;
		}
		if (a.spot > b.spot) {
			return 1;
		}
		return 0;
	});
}

module.exports = { spotMorningExits };
