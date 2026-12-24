"use strict";

function spotHandoverGap(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = Object.create(null);

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		const { spot, startMinute, endMinute } = session;
		if (typeof spot !== "string" || spot.trim().length === 0) {
			continue;
		}
		if (
			typeof startMinute !== "number" ||
			typeof endMinute !== "number" ||
			!Number.isFinite(startMinute) ||
			!Number.isFinite(endMinute)
		) {
			continue;
		}
		if (endMinute < startMinute) {
			continue;
		}

		if (!Object.hasOwn(bySpot, spot)) {
			bySpot[spot] = [];
		}
		bySpot[spot].push({ spot, startMinute, endMinute });
	}

	const result = [];

	for (const spot of Object.keys(bySpot)) {
		const spotSessions = bySpot[spot];
		if (spotSessions.length < 2) {
			continue;
		}

		spotSessions.sort(
			(a, b) =>
				a.startMinute - b.startMinute || a.endMinute - b.endMinute,
		);

		let totalGap = 0;
		let maxGap = 0;
		for (let i = 1; i < spotSessions.length; i += 1) {
			const gap = Math.max(
				0,
				spotSessions[i].startMinute - spotSessions[i - 1].endMinute,
			);
			totalGap += gap;
			if (gap > maxGap) {
				maxGap = gap;
			}
		}

		const handovers = spotSessions.length - 1;
		result.push({
			spot,
			handovers,
			averageGapMinutes: Math.round((totalGap / handovers) * 100) / 100,
			maxGapMinutes: maxGap,
		});
	}

	result.sort((a, b) => (a.spot < b.spot ? -1 : a.spot > b.spot ? 1 : 0));

	return result;
}

module.exports = { spotHandoverGap };
