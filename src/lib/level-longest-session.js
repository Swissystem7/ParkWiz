"use strict";

function levelLongestSession(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const longestMap = {};

	for (const item of sessions) {
		if (item === null || typeof item !== "object" || Array.isArray(item)) {
			continue;
		}

		const level = item.level;
		let normLevel = null;
		if (typeof level === "string") {
			if (level !== "") {
				normLevel = String(level);
			}
		} else if (typeof level === "number" && Number.isFinite(level)) {
			normLevel = String(level);
		}

		if (normLevel === null) {
			continue;
		}

		if (
			item.startMs == null ||
			item.endMs == null ||
			typeof item.startMs === "boolean" ||
			typeof item.endMs === "boolean"
		) {
			continue;
		}

		const startMs = Number(item.startMs);
		const endMs = Number(item.endMs);

		if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
			continue;
		}

		const duration = endMs - startMs;

		if (!Object.hasOwn(longestMap, normLevel) || duration > longestMap[normLevel]) {
			longestMap[normLevel] = duration;
		}
	}

	const result = Object.keys(longestMap).map((level) => ({
		level,
		longestMs: longestMap[level],
	}));

	result.sort((a, b) => {
		if (b.longestMs !== a.longestMs) {
			return b.longestMs - a.longestMs;
		}
		const na = Number(a.level);
		const nb = Number(b.level);
		if (Number.isFinite(na) && Number.isFinite(nb)) {
			return na - nb;
		}
		return a.level.localeCompare(b.level);
	});

	return result;
}

module.exports = { levelLongestSession };
