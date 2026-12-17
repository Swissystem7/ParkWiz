"use strict";

function occupancyReversals(series) {
	if (!Array.isArray(series)) {
		return { reversals: 0, samples: 0 };
	}

	let samples = 0;
	let reversals = 0;
	let prevValue = null;
	let prevSign = 0;

	for (let i = 0; i < series.length; i += 1) {
		const value = series[i];
		if (!Number.isFinite(value)) {
			continue;
		}
		samples += 1;
		if (prevValue !== null) {
			const diff = value - prevValue;
			if (diff !== 0) {
				const sign = diff > 0 ? 1 : -1;
				if (prevSign !== 0 && sign !== prevSign) {
					reversals += 1;
				}
				prevSign = sign;
			}
		}
		prevValue = value;
	}

	return { reversals, samples };
}

function reversalRate(series) {
	const { reversals, samples } = occupancyReversals(series);
	const denom = Math.max(1, samples - 1);
	return Math.round((reversals / denom) * 10000) / 10000;
}

module.exports = { occupancyReversals, reversalRate };
