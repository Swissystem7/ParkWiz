// Counting parking session ends per day of week.
// Pure utility – no side effects, no I/O.
// Input: array of objects { spotId: string, endWeekday: number (0‑6) }
// Output: array of { weekday: number, ends: number } sorted by weekday.
// Invalid entries are ignored.

"use strict";

function weekdaySessionEnds(sessions) {
	const result = [];
	if (!Array.isArray(sessions)) {
		return result;
	}

	// Use a map from weekday (0‑6) to count.
	const counts = new Map();

	sessions.forEach((s) => {
		if (!s || typeof s.spotId !== "string" || s.spotId === "") {
			return;
		}
		const w = s.endWeekday;
		if (!Number.isInteger(w) || w < 0 || w > 6) {
			return;
		}
		counts.set(w, (counts.get(w) || 0) + 1);
	});

	// Build sorted array of results.
	Array.from(counts.entries())
		.sort((a, b) => a[0] - b[0])
		.forEach(([weekday, ends]) => {
			result.push({ weekday, ends });
		});

	return result;
}

module.exports = { weekdaySessionEnds };
