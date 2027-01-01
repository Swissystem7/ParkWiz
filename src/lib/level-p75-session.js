'use strict';

function levelP75Session(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const groups = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		const rawLevel = item.level;
		if (rawLevel === undefined || rawLevel === null || rawLevel === '') {
			return;
		}
		const level = String(rawLevel);
		if (!level.trim()) {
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

		if (!Object.hasOwn(groups, level)) {
			groups[level] = [];
		}

		groups[level].push(duration);
	});

	const result = [];

	Object.keys(groups).forEach((level) => {
		const durations = groups[level];
		durations.sort((a, b) => a - b);

		const n = durations.length;
		// Nearest-rank 75th percentile index: ceil(0.75 * n) - 1
		const index = Math.ceil(0.75 * n) - 1;
		const p75Ms = durations[Math.max(0, Math.min(index, n - 1))];

		result.push({
			level,
			sessions: n,
			p75Ms,
		});
	});

	result.sort((a, b) => {
		if (b.p75Ms !== a.p75Ms) {
			return b.p75Ms - a.p75Ms;
		}
		return a.level.localeCompare(b.level);
	});

	return result;
}

module.exports = { levelP75Session };
