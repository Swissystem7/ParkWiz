"use strict";

function spotSessionCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const spots = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}

		const spotId = typeof event.spotId === "string" ? event.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const state = event.state;
		if (state !== "occupied" && state !== "free") {
			continue;
		}

		const existing = spots.get(spotId);
		if (!existing) {
			spots.set(spotId, { state, sessions: 0 });
			continue;
		}

		if (existing.state === state) {
			continue;
		}

		if (existing.state === "occupied" && state === "free") {
			existing.sessions += 1;
		}

		existing.state = state;
	}

	const result = [];
	for (const [spotId, entry] of spots.entries()) {
		result.push({ spotId, sessions: entry.sessions });
	}

	result.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		if (a.spotId < b.spotId) {
			return -1;
		}
		if (a.spotId > b.spotId) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { spotSessionCounts };
