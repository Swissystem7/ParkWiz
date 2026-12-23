"use strict";

function normaliseLevel(rawLevel) {
	if (typeof rawLevel === "string") {
		const trimmed = rawLevel.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (typeof rawLevel === "number" && Number.isFinite(rawLevel)) {
		return String(rawLevel);
	}
	return null;
}

function levelArrivalCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "occupied") {
			continue;
		}

		const level = normaliseLevel(event.level);
		if (level === null) {
			continue;
		}

		counts.set(level, (counts.get(level) || 0) + 1);
	}

	const result = [];
	for (const [level, arrivals] of counts.entries()) {
		result.push({ level, arrivals });
	}

	result.sort((a, b) => {
		if (b.arrivals !== a.arrivals) {
			return b.arrivals - a.arrivals;
		}
		if (a.level < b.level) {
			return -1;
		}
		if (a.level > b.level) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { levelArrivalCounts };
