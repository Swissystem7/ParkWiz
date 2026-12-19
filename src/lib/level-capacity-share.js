"use strict";

function normalizeLevel(level) {
	if (typeof level === "string") {
		const trimmed = level.trim();
		return trimmed.length > 0 ? trimmed : null;
	}
	if (typeof level === "number" && Number.isFinite(level)) {
		return String(level);
	}
	return null;
}

function levelCapacityShare(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const counts = new Map();
	let total = 0;

	for (const spot of spots) {
		if (spot === null || typeof spot !== "object") {
			continue;
		}
		const level = normalizeLevel(spot.level);
		if (level === null) {
			continue;
		}
		counts.set(level, (counts.get(level) || 0) + 1);
		total += 1;
	}

	if (total === 0) {
		return [];
	}

	const result = [];
	for (const [level, count] of counts.entries()) {
		result.push({
			level,
			spots: count,
			share: Math.round((count / total) * 1000) / 1000,
		});
	}

	result.sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : 0));

	return result;
}

module.exports = { levelCapacityShare };
