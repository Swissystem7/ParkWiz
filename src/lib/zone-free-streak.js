"use strict";

function normalizeZone(zone) {
	if (typeof zone === "string") {
		return zone.trim();
	}
	if (typeof zone === "number" && Number.isFinite(zone)) {
		return String(zone).trim();
	}
	return "";
}

function isFree(state) {
	return typeof state === "string" && state.trim().toLowerCase() === "free";
}

function zoneFreeStreak(events) {
	if (!Array.isArray(events)) {
		return [];
	}

	const byZone = new Map();

	events.forEach((record, index) => {
		if (record === null || typeof record !== "object") {
			return;
		}

		const zone = normalizeZone(record.zone);
		if (!zone) {
			return;
		}

		if (typeof record.minute !== "number" || !Number.isFinite(record.minute)) {
			return;
		}

		if (!byZone.has(zone)) {
			byZone.set(zone, []);
		}
		byZone.get(zone).push({
			minute: record.minute,
			state: record.state,
			index,
		});
	});

	const result = [];

	byZone.forEach((zoneEvents, zone) => {
		const ordered = zoneEvents.sort(
			(a, b) => a.minute - b.minute || a.index - b.index,
		);
		let current = 0;
		let longestFreeStreak = 0;

		ordered.forEach((event) => {
			if (isFree(event.state)) {
				current += 1;
				if (current > longestFreeStreak) {
					longestFreeStreak = current;
				}
			} else {
				current = 0;
			}
		});

		result.push({ zone, longestFreeStreak });
	});

	return result.sort((a, b) => (a.zone < b.zone ? -1 : 1));
}

module.exports = { zoneFreeStreak };
