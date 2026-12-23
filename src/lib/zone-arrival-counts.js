"use strict";

function zoneArrivalCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "occupied") {
			continue;
		}
		const zone = typeof event.zone === "string" ? event.zone.trim() : "";
		if (!zone) {
			continue;
		}
		counts.set(zone, (counts.get(zone) || 0) + 1);
	}

	return Array.from(counts.entries(), ([zone, arrivals]) => ({
		zone,
		arrivals,
	})).sort((a, b) => {
		if (b.arrivals !== a.arrivals) {
			return b.arrivals - a.arrivals;
		}
		return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
	});
}

module.exports = { zoneArrivalCounts };
