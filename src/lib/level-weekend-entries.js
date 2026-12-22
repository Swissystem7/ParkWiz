// Splits parking sessions into weekend and weekday counts per level.
// Pure utility – no side effects, no DOM, no network.
// Input: sessions – array of objects { level, startWeekday }
//   - level: non‑empty string or finite number (will be stringified)
//   - startWeekday: integer 0‑6 where 0 = Sunday
// Returns: array of { level, weekend, weekday } sorted by level (ascending).
// Invalid entries are ignored. Non‑array input yields [].

"use strict";

function levelWeekendEntries(sessions) {
	const resultMap = new Map();

	if (!Array.isArray(sessions)) {
		return [];
	}

	for (const s of sessions) {
		if (!s || typeof s !== "object") continue;

		// Validate and normalise level
		let lvl = s.level;
		if (typeof lvl === "number") {
			if (!Number.isFinite(lvl)) continue;
			lvl = String(lvl);
		} else if (typeof lvl === "string") {
			lvl = lvl.trim();
			if (!lvl) continue;
		} else {
			continue;
		}

		// Validate weekday
		const wd = s.startWeekday;
		if (!Number.isInteger(wd) || wd < 0 || wd > 6) continue;

		const isWeekend = wd === 5 || wd === 6; // Friday (5) or Saturday (6)

		if (!resultMap.has(lvl)) {
			resultMap.set(lvl, { weekend: 0, weekday: 0 });
		}
		const entry = resultMap.get(lvl);
		if (isWeekend) {
			entry.weekend += 1;
		} else {
			entry.weekday += 1;
		}
	}

	// Convert map to sorted array
	const out = Array.from(resultMap, ([level, counts]) => ({
		level,
		weekend: counts.weekend,
		weekday: counts.weekday,
	}));

	out.sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : 0));
	return out;
}

module.exports = { levelWeekendEntries };
