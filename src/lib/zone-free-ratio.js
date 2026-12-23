"use strict";

function zoneFreeRatio(spots) {
	if (!Array.isArray(spots)) {
		return [];
	}

	const byZone = new Map();

	for (const spot of spots) {
		if (spot === null || typeof spot !== "object") {
			continue;
		}
		if (typeof spot.occupied !== "boolean") {
			continue;
		}

		const zone =
			typeof spot.zone === "string" && spot.zone.trim()
				? spot.zone.trim()
				: "unknown";

		if (!byZone.has(zone)) {
			byZone.set(zone, { zone, total: 0, free: 0, ratio: 0 });
		}

		const row = byZone.get(zone);
		row.total += 1;
		if (spot.occupied === false) {
			row.free += 1;
		}
	}

	const rows = Array.from(byZone.values());
	for (const row of rows) {
		row.ratio = Math.round((row.free / row.total) * 1000) / 1000;
	}
	rows.sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0));
	return rows;
}

function leastFreeZone(rows) {
	if (!Array.isArray(rows) || rows.length === 0) {
		return null;
	}

	let best = null;
	for (const row of rows) {
		if (row === null || typeof row !== "object") {
			continue;
		}
		if (typeof row.ratio !== "number" || !Number.isFinite(row.ratio)) {
			continue;
		}
		if (typeof row.zone !== "string") {
			continue;
		}
		if (
			best === null ||
			row.ratio < best.ratio ||
			(row.ratio === best.ratio && row.zone < best.zone)
		) {
			best = row;
		}
	}
	return best;
}

module.exports = { zoneFreeRatio, leastFreeZone };
