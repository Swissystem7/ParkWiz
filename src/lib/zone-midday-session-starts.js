'use strict';

function zoneMiddaySessionStarts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const zoneMap = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		const zoneRaw = item.zone;
		if (zoneRaw === null || zoneRaw === undefined || zoneRaw === '') {
			return;
		}
		if (typeof zoneRaw !== 'string' && typeof zoneRaw !== 'number') {
			return;
		}
		const zone = String(zoneRaw).trim();
		if (!zone) {
			return;
		}

		const startHour = item.startHour;
		if (typeof startHour !== 'number' || !Number.isInteger(startHour) || startHour < 0 || startHour > 23) {
			return;
		}

		const durationMinutes = item.durationMinutes;
		if (typeof durationMinutes !== 'number' || !Number.isFinite(durationMinutes) || durationMinutes < 0) {
			return;
		}

		if (startHour < 11 || startHour >= 14) {
			return;
		}

		if (!Object.hasOwn(zoneMap, zone)) {
			zoneMap[zone] = { starts: 0, totalMinutes: 0 };
		}

		zoneMap[zone].starts += 1;
		zoneMap[zone].totalMinutes += durationMinutes;
	});

	return Object.keys(zoneMap).sort().map((zone) => ({ zone, ...zoneMap[zone] }));
}

module.exports = { zoneMiddaySessionStarts };
