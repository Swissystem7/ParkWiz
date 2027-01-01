'use strict';

function spotFreeShare(samples) {
	if (!Array.isArray(samples)) {
		return [];
	}

	const stats = {};

	samples.forEach((item) => {
		if (item === null || typeof item !== 'object') {
			return;
		}

		const spotId = typeof item.spotId === 'string' ? item.spotId.trim() : '';
		if (!spotId) {
			return;
		}

		if (typeof item.occupied !== 'boolean') {
			return;
		}

		if (!Object.hasOwn(stats, spotId)) {
			stats[spotId] = { total: 0, free: 0 };
		}

		stats[spotId].total += 1;
		if (item.occupied === false) {
			stats[spotId].free += 1;
		}
	});

	const result = [];
	Object.keys(stats).forEach((spotId) => {
		const { total, free } = stats[spotId];
		const share = total > 0 ? free / total : 0;
		const freeShare = Number(share.toFixed(3));
		result.push({
			spotId,
			samples: total,
			freeShare,
		});
	});

	result.sort((a, b) => a.spotId.localeCompare(b.spotId));

	return result;
}

module.exports = { spotFreeShare };
