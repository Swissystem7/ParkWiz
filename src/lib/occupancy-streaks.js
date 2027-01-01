'use strict';

/**
 * occupancy-streaks.js
 * Computes the longest occupied streak per parking spot from occupancy events.
 */

function occupancyStreaks(events, nowMs) {
	if (!Array.isArray(events) || typeof nowMs !== 'number' || !Number.isFinite(nowMs)) {
		return [];
	}

	const spotMap = new Map();

	for (const ev of events) {
		if (!ev || typeof ev !== 'object') {
			continue;
		}
		const spotId = ev.spotId;
		if (typeof spotId !== 'string' || !spotId.trim()) {
			continue;
		}
		const state = ev.state;
		if (state !== 'occupied' && state !== 'free') {
			continue;
		}
		const at = ev.at;
		if (typeof at !== 'number' || !Number.isFinite(at)) {
			continue;
		}
		if (at > nowMs) {
			continue;
		}

		const canonicalSpotId = spotId.trim();
		if (!spotMap.has(canonicalSpotId)) {
			spotMap.set(canonicalSpotId, []);
		}
		spotMap.get(canonicalSpotId).push({ state, at });
	}

	const results = [];

	for (const [spotId, spotEvents] of spotMap.entries()) {
		// Sort events by timestamp ascending
		spotEvents.sort((a, b) => a.at - b.at);

		const streaks = [];
		let currentStart = null;

		for (const ev of spotEvents) {
			if (ev.state === 'occupied') {
				if (currentStart === null) {
					currentStart = ev.at;
				}
			} else if (ev.state === 'free') {
				if (currentStart !== null) {
					const duration = ev.at - currentStart;
					if (duration > 0) {
						streaks.push({ start: currentStart, end: ev.at, durationMs: duration });
					}
					currentStart = null;
				}
			}
		}

		if (currentStart !== null) {
			const duration = nowMs - currentStart;
			if (duration > 0) {
				streaks.push({ start: currentStart, end: nowMs, durationMs: duration });
			}
		}

		let longestMs = 0;
		for (const s of streaks) {
			if (s.durationMs > longestMs) {
				longestMs = s.durationMs;
			}
		}

		results.push({
			spotId,
			streaks,
			longestMs,
		});
	}

	// Sort results by spotId ascending
	// spotIds are unique per group, so equality never occurs; one expression keeps every line reachable.
	results.sort((a, b) => (a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0));

	return results;
}

function longestStreak(rows) {
	if (!Array.isArray(rows) || rows.length === 0) {
		return null;
	}

	let bestRow = null;

	for (const row of rows) {
		if (!row || typeof row !== 'object') {
			continue;
		}
		const longestMs = row.longestMs;
		const spotId = row.spotId;

		if (typeof longestMs !== 'number' || !Number.isFinite(longestMs) || typeof spotId !== 'string') {
			continue;
		}

		if (!bestRow) {
			bestRow = { spotId, longestMs };
		} else {
			if (longestMs > bestRow.longestMs) {
				bestRow = { spotId, longestMs };
			} else if (longestMs === bestRow.longestMs) {
				if (spotId < bestRow.spotId) {
					bestRow = { spotId, longestMs };
				}
			}
		}
	}

	return bestRow;
}

module.exports = {
	occupancyStreaks,
	longestStreak,
};
