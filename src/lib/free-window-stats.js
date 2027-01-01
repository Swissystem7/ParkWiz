"use strict";

function freeWindowStats(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const spotEvents = {};

	events.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}
		const spotId = typeof item.spotId === "string" ? item.spotId.trim() : "";
		const state = typeof item.state === "string" ? item.state.trim().toLowerCase() : "";
		const at = Number(item.at);

		if (!spotId || (state !== "free" && state !== "occupied") || !Number.isFinite(at)) {
			return;
		}

		if (!Object.hasOwn(spotEvents, spotId)) {
			spotEvents[spotId] = [];
		}
		spotEvents[spotId].push({ state, at });
	});

	const result = [];

	Object.keys(spotEvents)
		.sort()
		.forEach((spotId) => {
			const evs = spotEvents[spotId].sort((a, b) => a.at - b.at);
			let windows = 0;
			let totalDuration = 0;
			let maxFreeMs = 0;
			let currentFreeAt = null;

			evs.forEach((ev) => {
				if (ev.state === "free") {
					if (currentFreeAt === null) {
						currentFreeAt = ev.at;
					}
				} else if (ev.state === "occupied") {
					if (currentFreeAt !== null) {
						const duration = ev.at - currentFreeAt;
						if (duration > 0) {
							windows += 1;
							totalDuration += duration;
							if (duration > maxFreeMs) {
								maxFreeMs = duration;
							}
						}
						currentFreeAt = null;
					}
				}
			});

			if (windows > 0) {
				result.push({ spotId, windows, averageFreeMs: Math.round(totalDuration / windows), maxFreeMs });
			}
		});

	return result;
}

module.exports = { freeWindowStats };
