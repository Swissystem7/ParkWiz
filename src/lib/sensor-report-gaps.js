'use strict';

function sensorReportGaps(reports, maxGapMs) {
	if (!Array.isArray(reports)) {
		return [];
	}

	if (
		typeof maxGapMs !== 'number' ||
		!Number.isFinite(maxGapMs) ||
		maxGapMs <= 0
	) {
		return [];
	}

	// Filter and normalize valid reports: must be objects, have valid spotId, and finite numeric at.
	const valid = [];
	for (const r of reports) {
		if (r === null || typeof r !== 'object') {
			continue;
		}
		const spotId = typeof r.spotId === 'string' ? r.spotId.trim() : '';
		if (!spotId) {
			continue;
		}
		const at = Number(r.at);
		if (!Number.isFinite(at)) {
			continue;
		}
		valid.push({ spotId, at });
	}

	// Group by spotId
	const bySpot = new Map();
	for (const item of valid) {
		let list = bySpot.get(item.spotId);
		if (!list) {
			list = [];
			bySpot.set(item.spotId, list);
		}
		list.push(item.at);
	}

	const results = [];

	for (const [spotId, ats] of bySpot.entries()) {
		ats.sort((a, b) => a - b);
		let gaps = 0;
		let largestGapMs = 0;

		for (let i = 1; i < ats.length; i++) {
			const diff = ats[i] - ats[i - 1];
			if (diff > maxGapMs) {
				gaps += 1;
				if (diff > largestGapMs) {
					largestGapMs = diff;
				}
			}
		}

		if (gaps > 0) {
			results.push({ spotId, gaps, largestGapMs });
		}
	}

	// Sort: largestGapMs descending, then spotId ascending
	results.sort((a, b) => {
		if (b.largestGapMs !== a.largestGapMs) {
			return b.largestGapMs - a.largestGapMs;
		}
		return a.spotId.localeCompare(b.spotId);
	});

	return results;
}

module.exports = { sensorReportGaps };
