'use strict';

function zoneNightSessionEnds(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const stats = new Map();

	sessions.forEach((item) => {
		if (item === null || typeof item !== "object") {
			return;
		}

		let zone = "";
		if (typeof item.zone === "string") {
			zone = item.zone.trim();
		} else if (
			typeof item.zone === "number" &&
			Number.isFinite(item.zone)
		) {
			zone = String(item.zone);
		}
		if (!zone) {
			return;
		}

		if (!Number.isInteger(item.endHour)) {
			return;
		}
		if (item.endHour < 0 || item.endHour > 23) {
			return;
		}

		if (!stats.has(zone)) {
			stats.set(zone, { zone, night: 0, other: 0 });
		}

		const entry = stats.get(zone);
		if (item.endHour >= 21 && item.endHour < 24) {
			entry.night += 1;
		} else {
			entry.other += 1;
		}
	});

	return Array.from(stats.values()).sort((a, b) =>
		a.zone.localeCompare(b.zone),
	);
}

module.exports = { zoneNightSessionEnds };
