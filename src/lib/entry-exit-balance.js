"use strict";

// ParkWiz — balancing gate entries and exits over time buckets.
// Pure, deterministic functions with zero runtime dependencies.

const DEFAULT_BUCKET_MS = 3_600_000;

function resolveBucketMs(opts) {
	if (
		opts &&
		typeof opts === "object" &&
		typeof opts.bucketMs === "number" &&
		Number.isFinite(opts.bucketMs) &&
		opts.bucketMs > 0
	) {
		return opts.bucketMs;
	}
	return DEFAULT_BUCKET_MS;
}

function entryExitBalance(events, opts) {
	if (!Array.isArray(events)) {
		return { buckets: [], invalid: 0 };
	}

	const bucketMs = resolveBucketMs(opts);
	const byStart = new Map();
	let invalid = 0;

	for (const event of events) {
		if (
			event === null ||
			typeof event !== "object" ||
			typeof event.ts !== "number" ||
			!Number.isFinite(event.ts) ||
			(event.type !== "entry" && event.type !== "exit")
		) {
			invalid += 1;
			continue;
		}

		const rawStart = Math.floor(event.ts / bucketMs) * bucketMs;
		const start = rawStart === 0 ? 0 : rawStart;

		let bucket = byStart.get(start);
		if (!bucket) {
			bucket = { start, entries: 0, exits: 0, net: 0 };
			byStart.set(start, bucket);
		}

		if (event.type === "entry") {
			bucket.entries += 1;
		} else {
			bucket.exits += 1;
		}
		bucket.net = bucket.entries - bucket.exits;
	}

	const buckets = Array.from(byStart.values()).sort(
		(a, b) => a.start - b.start,
	);
	return { buckets, invalid };
}

function runningOccupancy(buckets, initial) {
	if (!Array.isArray(buckets)) {
		return [];
	}

	let current =
		typeof initial === "number" && Number.isFinite(initial) ? initial : 0;
	const series = [];

	for (const bucket of buckets) {
		const delta =
			bucket !== null &&
			typeof bucket === "object" &&
			typeof bucket.net === "number" &&
			Number.isFinite(bucket.net)
				? bucket.net
				: 0;
		current = Math.max(0, current + delta);
		series.push(current);
	}

	return series;
}

module.exports = {
	entryExitBalance,
	runningOccupancy,
};
