"use strict";

function zoneExitCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const state =
			typeof event.state === "string" ? event.state.trim().toLowerCase() : "";
		if (state !== "free") {
			continue;
		}

		const zone = typeof event.zone === "string" ? event.zone.trim() : "";
		if (!zone) {
			continue;
		}

		counts.set(zone, (counts.get(zone) || 0) + 1);
	}

	const result = [];
	for (const [zone, exits] of counts.entries()) {
		result.push({ zone, exits });
	}

	result.sort((a, b) => {
		if (b.exits !== a.exits) {
			return b.exits - a.exits;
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

module.exports = { zoneExitCounts };
