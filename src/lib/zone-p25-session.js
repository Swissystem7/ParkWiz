"use strict";

function zoneP25Session(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const zoneSessions = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		const zone = typeof item.zone === "string" ? item.zone.trim() : "";
		if (!zone) {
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

		if (!Object.hasOwn(zoneSessions, zone)) {
			zoneSessions[zone] = [];
		}

		zoneSessions[zone].push(duration);
	});

	const result = [];

	Object.keys(zoneSessions).forEach((zone) => {
		const durations = zoneSessions[zone].sort((a, b) => a - b);
		const n = durations.length;
		const index = Math.ceil(0.25 * n) - 1;
		const p25Ms = durations[Math.max(0, index)];

		result.push({ zone, sessions: n, p25Ms });
	});

	result.sort((a, b) => {
		if (b.p25Ms !== a.p25Ms) return b.p25Ms - a.p25Ms;
		return a.zone.localeCompare(b.zone);
	});

	return result;
}

module.exports = { zoneP25Session };
