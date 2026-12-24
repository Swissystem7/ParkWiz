"use strict";

function computeMedianMs(durations) {
	const sorted = [...durations].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	if (sorted.length % 2 === 1) {
		return Math.round(sorted[mid]);
	}
	return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function spotMedianSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const durationsBySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const spotId =
			typeof session.spotId === "string" ? session.spotId.trim() : "";
		if (!spotId) {
			continue;
		}

		const { startMs, endMs } = session;
		if (
			typeof startMs !== "number" ||
			!Number.isFinite(startMs) ||
			typeof endMs !== "number" ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const duration = endMs - startMs;
		if (!Number.isFinite(duration)) {
			continue;
		}

		let list = durationsBySpot.get(spotId);
		if (!list) {
			list = [];
			durationsBySpot.set(spotId, list);
		}
		list.push(duration);
	}

	const result = [];
	for (const [spotId, durations] of durationsBySpot.entries()) {
		result.push({
			spotId,
			sessions: durations.length,
			medianMs: computeMedianMs(durations),
		});
	}

	result.sort((a, b) => {
		if (b.medianMs !== a.medianMs) {
			return b.medianMs - a.medianMs;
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

module.exports = { spotMedianSession };
