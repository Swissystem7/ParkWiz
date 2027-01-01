"use strict";

function zoneTurnoverRate(sessions, spotsPerZone) {
	if (!Array.isArray(sessions) || !spotsPerZone || typeof spotsPerZone !== "object" || Array.isArray(spotsPerZone)) {
		return [];
	}

	const validSpots = {};
	for (const [zone, spotsCount] of Object.entries(spotsPerZone)) {
		if (typeof zone === "string" && Number.isInteger(spotsCount) && spotsCount > 0) {
			validSpots[zone] = spotsCount;
		}
	}

	if (Object.keys(validSpots).length === 0) {
		return [];
	}

	const counts = {};
	for (const zone of Object.keys(validSpots)) {
		counts[zone] = 0;
	}

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		let zone = session.zone;
		if (typeof zone !== "string") {
			continue;
		}
		zone = zone.trim();
		if (!zone) {
			continue;
		}
		if (Object.hasOwn(counts, zone)) {
			counts[zone] += 1;
		}
	}

	const results = [];
	for (const [zone, spots] of Object.entries(validSpots)) {
		const sessionCount = counts[zone];
		const perSpot = Number((sessionCount / spots).toFixed(2));
		results.push({
			zone,
			sessions: sessionCount,
			spots,
			perSpot,
		});
	}

	results.sort((a, b) => {
		if (b.perSpot !== a.perSpot) {
			return b.perSpot - a.perSpot;
		}
		return a.zone.localeCompare(b.zone);
	});

	return results;
}

module.exports = { zoneTurnoverRate };
