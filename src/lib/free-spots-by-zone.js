"use strict";

function freeSpotsByZone(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const zonesMap = {};

	spots.forEach((spot) => {
		if (spot === null || typeof spot !== "object") {
			return;
		}

		if (spot.occupied !== false) {
			return;
		}

		const id = typeof spot.id === "string" ? spot.id.trim() : "";
		if (!id) {
			return;
		}

		const zone = typeof spot.zone === "string" ? spot.zone.trim() : "";
		if (!zone) {
			return;
		}

		if (!Object.hasOwn(zonesMap, zone)) {
			zonesMap[zone] = new Set();
		}

		zonesMap[zone].add(id);
	});

	const zoneNames = Object.keys(zonesMap).sort();

	return zoneNames.map((zone) => ({
		zone,
		spotIds: Array.from(zonesMap[zone]).sort(),
	}));
}

module.exports = { freeSpotsByZone };
