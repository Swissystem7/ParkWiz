"use strict";

function spotUsageRank(events, opts) {
	if (!Array.isArray(events)) {
		return [];
	}

	const sessionsBySpot = {};

	for (const ev of events) {
		if (!ev || typeof ev !== "object") {
			continue;
		}
		const spotId = typeof ev.spotId === "string" ? ev.spotId : (ev.spotId != null ? String(ev.spotId) : "");
		const state = typeof ev.state === "string" ? ev.state.trim().toLowerCase() : "";
		const at = ev.at;

		if (!spotId) {
			continue;
		}

		if (state !== "occupied" && state !== "free") {
			continue;
		}

		if (!sessionsBySpot[spotId]) {
			sessionsBySpot[spotId] = { sessions: 0, activeOccupied: false };
		}

		const spotState = sessionsBySpot[spotId];

		if (state === "occupied") {
			spotState.activeOccupied = true;
			if (at != null) {
				spotState.lastOccupiedAt = at;
			}
		} else if (state === "free") {
			if (spotState.activeOccupied) {
				spotState.sessions += 1;
				spotState.activeOccupied = false;
			}
		}
	}

	const rows = Object.keys(sessionsBySpot).map((spotId) => ({
		spotId,
		sessions: sessionsBySpot[spotId].sessions,
	}));

	rows.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		return a.spotId.localeCompare(b.spotId);
	});

	const ranked = [];
	let currentRank = 1;
	for (let i = 0; i < rows.length; i++) {
		if (i > 0 && rows[i].sessions < rows[i - 1].sessions) {
			currentRank = i + 1;
		}
		ranked.push({
			spotId: rows[i].spotId,
			sessions: rows[i].sessions,
			rank: currentRank,
		});
	}

	const limit = opts && typeof opts.limit === "number" && Number.isInteger(opts.limit) && opts.limit > 0 ? opts.limit : null;
	if (limit != null) {
		return ranked.slice(0, limit);
	}

	return ranked;
}

module.exports = { spotUsageRank };
