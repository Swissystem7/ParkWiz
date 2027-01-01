// Hourly session starts counter.
//
// Exported function:
//   hourlySessionStarts(sessions)
//   - sessions: array of objects { spotId: string, startHour: integer 0..23 }
//   - returns: array of { hour: number, starts: number } for each hour that
//              has at least one valid start, sorted by hour ascending.
//
// The implementation is pure, deterministic and does not mutate its input.

"use strict";

function hourlySessionStarts(sessions) {
	// Guard against non‑array input.
	if (!Array.isArray(sessions)) return [];

	// Use a Map to accumulate counts per hour.
	const counts = new Map();

	sessions.forEach((s) => {
		if (!s || typeof s !== "object") return;

		// Validate spotId – must be a non‑empty string after trimming.
		const spotId = typeof s.spotId === "string" ? s.spotId.trim() : "";
		if (!spotId) return;

		// Validate startHour – integer in the range 0‑23.
		const hour = s.startHour;
		if (!Number.isInteger(hour) || hour < 0 || hour > 23) return;

		const prev = counts.get(hour) || 0;
		counts.set(hour, prev + 1);
	});

	// Build the result array, sorted by hour ascending.
	const result = [];
	[...counts.entries()]
		.sort((a, b) => a[0] - b[0])
		.forEach(([hour, starts]) => {
			result.push({ hour, starts });
		});

	return result;
}

module.exports = { hourlySessionStarts };
