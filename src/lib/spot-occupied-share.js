"use strict";

function spotOccupiedShare(samples) {
	if (!Array.isArray(samples)) {
		return [];
	}

	const countsBySpot = new Map();

	for (const sample of samples) {
		if (
			sample === null ||
			typeof sample !== "object" ||
			Array.isArray(sample)
		) {
			continue;
		}

		const spotId =
			typeof sample.spotId === "string" ? sample.spotId.trim() : "";
		if (!spotId || typeof sample.occupied !== "boolean") {
			continue;
		}

		let entry = countsBySpot.get(spotId);
		if (!entry) {
			entry = { samples: 0, occupied: 0 };
			countsBySpot.set(spotId, entry);
		}

		entry.samples += 1;
		if (sample.occupied) {
			entry.occupied += 1;
		}
	}

	const result = [];
	for (const [spotId, entry] of countsBySpot.entries()) {
		const occupiedShare =
			Math.round((entry.occupied / entry.samples) * 1000) / 1000;
		result.push({
			spotId,
			samples: entry.samples,
			occupiedShare,
		});
	}

	result.sort((a, b) => {
		if (b.occupiedShare !== a.occupiedShare) {
			return b.occupiedShare - a.occupiedShare;
		}
		if (a.spotId < b.spotId) {
			return -1;
		}
		if (a.spotId > b.spotId) {
			return 1;
		}
		return 0;
	});

	return result;
}

module.exports = { spotOccupiedShare };
