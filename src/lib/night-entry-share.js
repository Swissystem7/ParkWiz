"use strict";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

function isNightHour(hour) {
	return hour >= 22 || hour <= 5;
}

function nightEntryShare(events, offsetMinutes = 0) {
	if (!Array.isArray(events)) {
		return { total: 0, night: 0, share: 0 };
	}

	const offset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;
	const offsetMs = offset * MS_PER_MINUTE;

	let total = 0;
	let night = 0;

	for (const event of events) {
		if (event === null || typeof event !== "object") {
			continue;
		}
		if (event.state !== "occupied") {
			continue;
		}
		if (typeof event.at !== "number" || !Number.isFinite(event.at)) {
			continue;
		}

		const shiftedMs = event.at + offsetMs;
		if (!Number.isFinite(shiftedMs)) {
			continue;
		}

		const msInDay = ((shiftedMs % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
		const localHour = Math.floor(msInDay / MS_PER_HOUR);

		total += 1;
		if (isNightHour(localHour)) {
			night += 1;
		}
	}

	const share = total === 0 ? 0 : Math.round((night / total) * 1000) / 1000;
	return { total, night, share };
}

module.exports = { nightEntryShare };
