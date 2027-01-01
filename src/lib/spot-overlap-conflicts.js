"use strict";

function spotOverlapConflicts(sessions) {
	if (!Array.isArray(sessions)) {
		return [];
	}

	const bySpot = new Map();

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}

		let spot;
		if (typeof session.spot === "string") {
			spot = session.spot.trim();
		} else if (
			typeof session.spot === "number" &&
			Number.isFinite(session.spot)
		) {
			spot = String(session.spot).trim();
		} else {
			continue;
		}

		if (!spot) {
			continue;
		}

		const startMinute = session.startMinute;
		const endMinute = session.endMinute;
		if (
			typeof startMinute !== "number" ||
			!Number.isFinite(startMinute) ||
			typeof endMinute !== "number" ||
			!Number.isFinite(endMinute) ||
			endMinute <= startMinute
		) {
			continue;
		}

		if (!bySpot.has(spot)) {
			bySpot.set(spot, []);
		}
		bySpot.get(spot).push({ startMinute, endMinute });
	}

	const result = [];
	for (const [spot, list] of bySpot) {
		let conflicts = 0;
		for (let i = 0; i < list.length; i++) {
			for (let j = i + 1; j < list.length; j++) {
				if (
					list[i].startMinute < list[j].endMinute &&
					list[j].startMinute < list[i].endMinute
				) {
					conflicts += 1;
				}
			}
		}
		result.push({ spot, sessions: list.length, conflicts });
	}

	result.sort((a, b) => {
		if (b.conflicts !== a.conflicts) {
			return b.conflicts - a.conflicts;
		}
		return a.spot.localeCompare(b.spot);
	});

	return result;
}

module.exports = { spotOverlapConflicts };
