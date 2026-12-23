"use strict";

function exitGapAverage(events) {
	if (!Array.isArray(events)) {
		return null;
	}

	const exits = [];
	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "free") {
			continue;
		}
		if (typeof event.at !== "number" || !Number.isFinite(event.at)) {
			continue;
		}
		exits.push(event.at);
	}

	if (exits.length < 2) {
		return null;
	}

	exits.sort((a, b) => a - b);

	let totalGap = 0;
	for (let i = 1; i < exits.length; i += 1) {
		totalGap += exits[i] - exits[i - 1];
	}

	return Math.round(totalGap / (exits.length - 1));
}

module.exports = { exitGapAverage };
