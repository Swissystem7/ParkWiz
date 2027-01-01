// Summarize completed parking sessions by their start hour.
// Returns an array of objects { hour, sessions, totalMs } sorted by hour.
// Invalid sessions are ignored. Pure function – no side effects.

'use strict';

function hourlySessionDuration(sessions) {
	const result = {};
	if (!Array.isArray(sessions)) return [];
	sessions.forEach((s) => {
		if (!s || typeof s !== "object") return;
		const { startHour, startMs, endMs } = s;
		if (!Number.isInteger(startHour) || startHour < 0 || startHour > 23) return;
		if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) return;
		if (!result[startHour]) {
			result[startHour] = { hour: startHour, sessions: 0, totalMs: 0 };
		}
		result[startHour].sessions += 1;
		result[startHour].totalMs += (endMs - startMs);
	});
	const arr = Object.values(result);
	arr.sort((a, b) => a.hour - b.hour);
	return arr;
}

module.exports = { hourlySessionDuration };
