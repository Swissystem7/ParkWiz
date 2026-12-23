'use strict';

function idleGaps(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	// Group valid events by spotId
	const bySpot = new Map();

	for (const ev of events) {
		if (!ev || typeof ev !== 'object') {
			continue;
		}
		const spotId = typeof ev.spotId === 'string' ? ev.spotId.trim() : '';
		const state = typeof ev.state === 'string' ? ev.state.trim().toLowerCase() : '';
		const at = Number(ev.at);

		if (!spotId || (state !== 'free' && state !== 'occupied') || !Number.isFinite(at)) {
			continue;
		}

		if (!bySpot.has(spotId)) {
			bySpot.set(spotId, []);
		}
		bySpot.get(spotId).push({ state, at });
	}

	const results = [];

	// Sort spots by spotId ascending
	const sortedSpotIds = Array.from(bySpot.keys()).sort();

	for (const spotId of sortedSpotIds) {
		const spotEvents = bySpot.get(spotId);
		// Sort events by at ascending
		spotEvents.sort((a, b) => a.at - b.at);

		const gaps = [];
		let lastFreeAt = null;

		for (const ev of spotEvents) {
			if (ev.state === 'free') {
				lastFreeAt = ev.at;
			} else if (ev.state === 'occupied') {
				if (lastFreeAt !== null) {
					const duration = ev.at - lastFreeAt;
					if (duration >= 0) {
						gaps.push(duration);
					}
					lastFreeAt = null; // reset until next free
				}
			}
		}

		if (gaps.length > 0) {
			let totalIdleMs = 0;
			let longestIdleMs = gaps[0];
			for (const g of gaps) {
				totalIdleMs += g;
				if (g > longestIdleMs) {
					longestIdleMs = g;
				}
			}
			results.push({
				spotId,
				gaps,
				totalIdleMs,
				longestIdleMs,
			});
		}
	}

	return results;
}

function averageIdleMs(rows) {
	if (!Array.isArray(rows) || rows.length === 0) {
		return 0;
	}
	let totalMs = 0;
	let totalCount = 0;
	for (const row of rows) {
		if (row && Array.isArray(row.gaps)) {
			for (const g of row.gaps) {
				if (typeof g === 'number' && Number.isFinite(g) && g >= 0) {
					totalMs += g;
					totalCount += 1;
				}
			}
		}
	}
	if (totalCount === 0) {
		return 0;
	}
	return Math.round(totalMs / totalCount);
}

module.exports = {
	idleGaps,
	averageIdleMs,
};
