"use strict";

function spotWeekdaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		let spot = "";
		if (typeof item.spot === "string") {
			spot = item.spot.trim();
		} else if (
			typeof item.spot === "number" &&
			Number.isFinite(item.spot)
		) {
			spot = String(item.spot).trim();
		}
		if (!spot) {
			return;
		}

		const startDay = item.startDay;
		if (!Number.isInteger(startDay) || startDay < 0 || startDay > 6) {
			return;
		}

		if (!bySpot.has(spot)) {
			bySpot.set(spot, { spot, weekday: 0, weekend: 0 });
		}
		const entry = bySpot.get(spot);
		if (startDay >= 1 && startDay <= 5) {
			entry.weekday += 1;
		} else {
			entry.weekend += 1;
		}
	});

	return Array.from(bySpot.values()).sort((a, b) =>
		a.spot.localeCompare(b.spot),
	);
}

module.exports = { spotWeekdaySessionStarts };
