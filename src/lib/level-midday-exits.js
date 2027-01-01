'use strict';

function levelMiddayExits(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const levelsMap = {};

	sessions.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		if (item.level === undefined || item.level === null) {
			return;
		}

		const levelStr = String(item.level).trim();
		if (!levelStr) {
			return;
		}

		const endHour = item.endHour;
		if (typeof endHour !== 'number' || !Number.isInteger(endHour)) {
			return;
		}

		if (endHour < 0 || endHour > 23) {
			return;
		}

		if (!Object.hasOwn(levelsMap, levelStr)) {
			levelsMap[levelStr] = { level: levelStr, midday: 0, other: 0 };
		}

		if (endHour >= 11 && endHour < 14) {
			levelsMap[levelStr].midday += 1;
		} else {
			levelsMap[levelStr].other += 1;
		}
	});

	return Object.values(levelsMap).sort((a, b) =>
		a.level.localeCompare(b.level, undefined, { numeric: true, sensitivity: 'base' })
	);
}

module.exports = { levelMiddayExits };
