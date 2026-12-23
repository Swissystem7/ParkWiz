"use strict";

function levelP25Session(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const byLevel = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		const levelRaw = item.level;
		if (levelRaw === null || levelRaw === undefined || levelRaw === "") {
			return;
		}
		const level = String(levelRaw).trim();
		if (!level) {
			return;
		}

		const startMs = Number(item.startMs);
		const endMs = Number(item.endMs);

		if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
			return;
		}

		if (endMs < startMs) {
			return;
		}

		const duration = endMs - startMs;

		if (!Object.hasOwn(byLevel, level)) {
			byLevel[level] = [];
		}
		byLevel[level].push(duration);
	});

	const result = [];

	Object.keys(byLevel).forEach((level) => {
		const durations = byLevel[level];
		durations.sort((a, b) => a - b);
		const n = durations.length;
		const index = Math.ceil(0.25 * n) - 1;
		const p25Ms = durations[Math.max(0, Math.min(n - 1, index))];
		result.push({ level, sessions: n, p25Ms });
	});

	result.sort((a, b) => {
		if (b.p25Ms !== a.p25Ms) return b.p25Ms - a.p25Ms;
		return a.level.localeCompare(b.level);
	});

	return result;
}

module.exports = { levelP25Session };
