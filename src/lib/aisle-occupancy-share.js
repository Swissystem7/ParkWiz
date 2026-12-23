"use strict";

function roundTo3(value) {
	return Math.round(value * 1000) / 1000;
}

function aisleOccupancyShare(stalls) {
	if (!Array.isArray(stalls)) {
		return [];
	}

	const counts = new Map();

	for (const stall of stalls) {
		if (stall === null || typeof stall !== "object") {
			continue;
		}

		const aisle = typeof stall.aisle === "string" ? stall.aisle.trim() : "";
		if (!aisle || typeof stall.occupied !== "boolean") {
			continue;
		}

		let entry = counts.get(aisle);
		if (!entry) {
			entry = { total: 0, occupied: 0 };
			counts.set(aisle, entry);
		}

		entry.total += 1;
		if (stall.occupied) {
			entry.occupied += 1;
		}
	}

	return Array.from(counts.entries())
		.map(([aisle, { total, occupied }]) => ({
			aisle,
			total,
			occupied,
			share: roundTo3(occupied / total),
		}))
		.sort((a, b) => {
			if (b.share !== a.share) {
				return b.share - a.share;
			}
			return a.aisle < b.aisle ? -1 : a.aisle > b.aisle ? 1 : 0;
		});
}

module.exports = { aisleOccupancyShare };
