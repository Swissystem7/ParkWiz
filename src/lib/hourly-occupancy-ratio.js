"use strict";

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const HOURS_PER_DAY = 24;

function createEmptyRows() {
	const rows = [];
	for (let hour = 0; hour < HOURS_PER_DAY; hour += 1) {
		rows.push({ hour, samples: 0, occupiedShare: 0 });
	}
	return rows;
}

function hourlyOccupancyRatio(samples, offsetMinutes = 0) {
	const rows = createEmptyRows();
	if (!Array.isArray(samples)) {
		return rows;
	}

	const validOffset =
		typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
			? offsetMinutes
			: 0;
	const offsetMs = validOffset * MS_PER_MINUTE;
	const occupiedCounts = new Array(HOURS_PER_DAY).fill(0);

	for (const sample of samples) {
		if (sample === null || typeof sample !== "object") {
			continue;
		}
		if (typeof sample.occupied !== "boolean") {
			continue;
		}
		if (typeof sample.at !== "number" || !Number.isFinite(sample.at)) {
			continue;
		}

		const shiftedMs = sample.at + offsetMs;
		if (!Number.isFinite(shiftedMs)) {
			continue;
		}

		const hour =
			((Math.floor(shiftedMs / MS_PER_HOUR) % HOURS_PER_DAY) + HOURS_PER_DAY) %
			HOURS_PER_DAY;
		rows[hour].samples += 1;
		if (sample.occupied) {
			occupiedCounts[hour] += 1;
		}
	}

	for (let hour = 0; hour < HOURS_PER_DAY; hour += 1) {
		const count = rows[hour].samples;
		if (count > 0) {
			rows[hour].occupiedShare =
				Math.round((occupiedCounts[hour] / count) * 1000) / 1000;
		}
	}

	return rows;
}

module.exports = { hourlyOccupancyRatio };
