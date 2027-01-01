"use strict";

function spotIdleShare(sessions, spotIds, fromMs, toMs) {
	if (
		!Array.isArray(sessions) ||
		!Array.isArray(spotIds) ||
		typeof fromMs !== "number" ||
		!Number.isFinite(fromMs) ||
		typeof toMs !== "number" ||
		!Number.isFinite(toMs) ||
		toMs <= fromMs
	) {
		return [];
	}

	const windowDuration = toMs - fromMs;
	const uniqueSpotIds = [];
	const spotIdSet = new Set();

	for (const id of spotIds) {
		if (id !== null && id !== undefined && !spotIdSet.has(id)) {
			spotIdSet.add(id);
			uniqueSpotIds.push(id);
		}
	}

	const busyMap = new Map();
	for (const id of uniqueSpotIds) {
		busyMap.set(id, 0);
	}

	for (const session of sessions) {
		if (session === null || typeof session !== "object") {
			continue;
		}
		const spotId = session.spotId;
		if (!spotIdSet.has(spotId)) {
			continue;
		}

		const startMs = session.startMs;
		const endMs = session.endMs;
		if (
			typeof startMs !== "number" ||
			!Number.isFinite(startMs) ||
			typeof endMs !== "number" ||
			!Number.isFinite(endMs)
		) {
			continue;
		}

		const s = Math.min(startMs, endMs);
		const e = Math.max(startMs, endMs);

		const effectiveStart = Math.max(fromMs, Math.min(toMs, s));
		const effectiveEnd = Math.min(toMs, Math.max(fromMs, e));
		const clippedDuration = Math.max(0, effectiveEnd - effectiveStart);

		if (clippedDuration > 0) {
			busyMap.set(spotId, busyMap.get(spotId) + clippedDuration);
		}
	}

	const results = uniqueSpotIds.map((spotId) => {
		const busyMs = busyMap.get(spotId);
		let ratio = 1 - busyMs / windowDuration;
		if (ratio < 0) ratio = 0;
		if (ratio > 1) ratio = 1;
		const idleShare = Math.round(ratio * 1000) / 1000;
		return { spotId, busyMs, idleShare };
	});

	results.sort((a, b) => {
		if (b.idleShare !== a.idleShare) {
			return b.idleShare - a.idleShare;
		}
		return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
	});

	return results;
}

module.exports = { spotIdleShare };
