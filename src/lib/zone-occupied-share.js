"use strict";

function roundTo3(value) {
	return Math.round(value * 1000) / 1000;
}

function zoneOccupiedShare(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const counts = new Map();

	for (const spot of spots) {
		if (spot === null || typeof spot !== "object") {
			continue;
		}

		const zone = typeof spot.zone === "string" ? spot.zone.trim() : "";
		if (!zone || typeof spot.occupied !== "boolean") {
			continue;
		}

		let entry = counts.get(zone);
		if (!entry) {
			entry = { total: 0, occupied: 0 };
			counts.set(zone, entry);
		}

		entry.total += 1;
		if (spot.occupied) {
			entry.occupied += 1;
		}
	}

	return Array.from(counts.entries())
		.sort(([zoneA], [zoneB]) => (zoneA < zoneB ? -1 : zoneA > zoneB ? 1 : 0))
		.map(([zone, { total, occupied }]) => ({
			zone,
			total,
			occupied,
			share: roundTo3(occupied / total),
		}));
}

module.exports = { zoneOccupiedShare };
