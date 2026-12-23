// Summing total occupied time per parking level.
// Pure utility – no side effects, no DOM, no network.
// Input: array of session objects { level, startMs, endMs }
//   - level: non‑empty string or finite number (will be normalised to string)
//   - startMs / endMs: finite numbers, endMs >= startMs
// Invalid sessions are ignored.
// Output: array of { level, totalMs } sorted by totalMs descending,
// then by level ascending (lexicographically). Non‑array input returns [].

"use strict";

function levelTotalDwell(sessions) {
	const result = [];
	if (!Array.isArray(sessions)) {
		return result;
	}

	const totals = new Map(); // level (string) => totalMs (number)

	sessions.forEach((s) => {
		// Validate level
		let lvl = null;
		if (typeof s.level === "string" && s.level.trim() !== "") {
			lvl = s.level.trim();
		} else if (typeof s.level === "number" && Number.isFinite(s.level)) {
			lvl = String(s.level);
		}
		if (lvl === null) {
			return; // ignore invalid level
		}

		// Validate timestamps
		if (!Number.isFinite(s.startMs) || !Number.isFinite(s.endMs)) {
			return;
		}
		if (s.endMs < s.startMs) {
			return; // ignore negative duration
		}

		const diff = s.endMs - s.startMs;
		const prev = totals.get(lvl) || 0;
		totals.set(lvl, prev + diff);
	});

	// Build result array
	totals.forEach((totalMs, level) => {
		result.push({ level, totalMs });
	});

	// Sort: totalMs descending, then level ascending
	result.sort((a, b) => {
		if (b.totalMs !== a.totalMs) {
			return b.totalMs - a.totalMs;
		}
		return a.level < b.level ? -1 : a.level > b.level ? 1 : 0;
	});

	return result;
}

module.exports = { levelTotalDwell };
