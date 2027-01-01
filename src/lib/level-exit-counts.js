"use strict";

function normalizeLevel(value) {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (typeof value === "number" && Number.isFinite(value)) {
		return String(value);
	}
	return null;
}

function levelExitCounts(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const counts = new Map();

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "free") {
			continue;
		}
		const level = normalizeLevel(event.level);
		if (level === null) {
			continue;
		}
		counts.set(level, (counts.get(level) || 0) + 1);
	}

	return Array.from(counts, ([level, exits]) => ({ level, exits })).sort(
		(a, b) => {
			if (b.exits !== a.exits) {
				return b.exits - a.exits;
			}
			if (a.level < b.level) {
				return -1;
			}
			if (a.level > b.level) {
				return 1;
			}
			return 0;
		},
	);
}

module.exports = { levelExitCounts };
