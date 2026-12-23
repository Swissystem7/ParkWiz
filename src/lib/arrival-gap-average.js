"use strict";

function arrivalGapAverage(events) {
	if (!Array.isArray(events)) {
		return null;
	}

	const arrivals = [];

	for (const event of events) {
		if (event === null || typeof event !== "object" || Array.isArray(event)) {
			continue;
		}
		const state =
			typeof event.state === "string" ? event.state.trim().toLowerCase() : "";
		if (state !== "occupied") {
			continue;
		}
		const at = event.at;
		if (typeof at === "number" && Number.isFinite(at)) {
			arrivals.push(at);
		}
	}

	if (arrivals.length < 2) {
		return null;
	}

	arrivals.sort((a, b) => a - b);

	let sum = 0;
	const count = arrivals.length - 1;

	for (let i = 1; i < arrivals.length; i++) {
		sum += arrivals[i] - arrivals[i - 1];
	}

	return Math.round(sum / count);
}

module.exports = { arrivalGapAverage };
