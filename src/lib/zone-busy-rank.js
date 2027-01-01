"use strict";

function zoneBusyRank(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const counts = new Map();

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
		if (typeof item.occupied !== "boolean") {
			continue;
		}

		const current = counts.get(zone) || 0;
		counts.set(zone, current + (item.occupied ? 1 : 0));
	}

	const entries = Array.from(counts, ([zone, occupied]) => ({
		zone,
		occupied,
	}));

	entries.sort((a, b) => {
		if (b.occupied !== a.occupied) {
			return b.occupied - a.occupied;
		}
		if (a.zone < b.zone) {
			return -1;
		}
		if (a.zone > b.zone) {
			return 1;
		}
		return 0;
	});

	let lastRank = 0;
	let lastOccupied = null;

	return entries.map((entry, index) => {
		const rank = entry.occupied === lastOccupied ? lastRank : index + 1;
		lastRank = rank;
		lastOccupied = entry.occupied;
		return {
			zone: entry.zone,
			occupied: entry.occupied,
			rank,
		};
	});
}

module.exports = { zoneBusyRank };
