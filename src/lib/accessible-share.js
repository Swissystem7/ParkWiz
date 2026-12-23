const DEFAULT_MIN_SHARE = 0.05;

function isSpotObject(spot) {
	return spot !== null && typeof spot === "object" && !Array.isArray(spot);
}

function accessibleSummary(spots) {
	if (!Array.isArray(spots)) {
		return { total: 0, accessible: 0, accessibleFree: 0, share: null };
	}

	let total = 0;
	let accessible = 0;
	let accessibleFree = 0;

	for (const spot of spots) {
		if (!isSpotObject(spot)) {
			continue;
		}
		total += 1;
		if (spot.accessible === true) {
			accessible += 1;
			if (spot.status === "free") {
				accessibleFree += 1;
			}
		}
	}

	const share =
		total === 0 ? null : Math.round((accessible / total) * 1000) / 1000;

	return { total, accessible, accessibleFree, share };
}

function meetsAccessibleQuota(spots, minShare = DEFAULT_MIN_SHARE) {
	const { share } = accessibleSummary(spots);
	if (share === null) {
		return false;
	}

	const threshold =
		typeof minShare === "number" &&
		Number.isFinite(minShare) &&
		minShare >= 0 &&
		minShare <= 1
			? minShare
			: DEFAULT_MIN_SHARE;

	return share >= threshold;
}

function firstFreeAccessible(spots) {
	if (!Array.isArray(spots)) {
		return null;
	}

	for (const spot of spots) {
		if (
			isSpotObject(spot) &&
			spot.accessible === true &&
			spot.status === "free"
		) {
			return spot.id !== undefined ? spot.id : null;
		}
	}

	return null;
}

const api = {
	accessibleSummary,
	meetsAccessibleQuota,
	firstFreeAccessible,
};

if (typeof module === "object" && module.exports) {
	module.exports = api;
} else if (typeof globalThis === "object" && globalThis !== null) {
	Object.assign(globalThis, api);
}
