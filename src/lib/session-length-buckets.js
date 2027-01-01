"use strict";

const SHORT_LIMIT_MS = 30 * 60 * 1000;
const LONG_LIMIT_MS = 2 * 60 * 60 * 1000;

function sessionLengthBuckets(sessions) {
	const result = { short: 0, medium: 0, long: 0, total: 0 };

	if (!Array.isArray(sessions)) {
		return result;
	}

	for (const session of sessions) {
		if (
			session === null ||
			typeof session !== "object" ||
			Array.isArray(session)
		) {
			continue;
		}

		const { startMs, endMs } = session;
		if (
			typeof startMs !== "number" ||
			typeof endMs !== "number" ||
			!Number.isFinite(startMs) ||
			!Number.isFinite(endMs) ||
			endMs < startMs
		) {
			continue;
		}

		const durationMs = endMs - startMs;
		if (durationMs < SHORT_LIMIT_MS) {
			result.short += 1;
		} else if (durationMs < LONG_LIMIT_MS) {
			result.medium += 1;
		} else {
			result.long += 1;
		}
		result.total += 1;
	}

	return result;
}

module.exports = { sessionLengthBuckets };
