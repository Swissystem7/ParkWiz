"use strict";

function zoneCapacityShare(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const counts = new Map();
	let total = 0;

	for (const item of spots) {
		if (item === null || typeof item !== "object") {
			continue;
		}
		if (typeof item.zone !== "string") {
			continue;
		}
		const zone = item.zone.trim();
		if (!zone) {
			continue;
		}

		counts.set(zone, (counts.get(zone) || 0) + 1);
		total += 1;
	}

	if (total === 0) {
		return [];
	}

	const result = [];
	for (const [zone, count] of counts.entries()) {
		result.push({
			zone,
			spots: count,
			share: Math.round((count / total) * 1000) / 1000,
		});
	}

	result.sort((a, b) => {
		if (b.spots !== a.spots) {
			return b.spots - a.spots;
		}
		if (a.zone < b.zone) {
			return -1;
		}
		if (a.zone > b.zone) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { zoneCapacityShare };
