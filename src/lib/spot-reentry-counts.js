"use strict";

function spotReentryCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const spotValue = event.spot;
		if (
			typeof spotValue !== "string" &&
			!(typeof spotValue === "number" && Number.isFinite(spotValue))
		) {
			continue;
		}

		const spot = String(spotValue).trim();
		if (!spot) {
			continue;
		}

		const type =
			typeof event.type === "string"
				? event.type.trim().toLowerCase()
				: "";
		if (type !== "entry") {
			continue;
		}

		counts.set(spot, (counts.get(spot) || 0) + 1);
	}

	return Array.from(counts.entries(), ([spot, entries]) => ({
		spot,
		entries,
		reentries: Math.max(entries - 1, 0),
	})).sort((a, b) => {
		if (b.reentries !== a.reentries) {
			return b.reentries - a.reentries;
		}
		if (a.spot < b.spot) {
			return -1;
		}
		if (a.spot > b.spot) {
			return 1;
		}
		return 0;
	});
}

module.exports = { spotReentryCounts };
