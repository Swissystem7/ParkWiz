'use strict';

function zoneSessionCounts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const counts = {};

	for (const session of sessions) {
		if (!session || typeof session !== 'object') {
			continue;
		}

		const zone = session.zone;
		if (typeof zone !== 'string' || zone.length === 0) {
			continue;
		}

		const startMs = session.startMs;
		const endMs = session.endMs;

		if (
			typeof startMs !== 'number' ||
			!Number.isFinite(startMs) ||
			typeof endMs !== 'number' ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		counts[zone] = (counts[zone] || 0) + 1;
	}

	const result = [];
	for (const zone of Object.keys(counts)) {
		result.push({ zone, sessions: counts[zone] });
	}

	result.sort((a, b) => {
		if (b.sessions !== a.sessions) {
			return b.sessions - a.sessions;
		}
		return a.zone.localeCompare(b.zone);
	});

	return result;
}

module.exports = { zoneSessionCounts };
