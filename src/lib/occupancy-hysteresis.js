((root, factory) => {
	const api = factory();
	if (typeof module === "object" && module.exports) {
		module.exports = api;
	} else {
		root.PWOccupancyHysteresis = api;
	}
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
	const DEFAULT_HIGH = 0.9;
	const DEFAULT_LOW = 0.8;

	function isValidRate(value) {
		return (
			typeof value === "number" &&
			Number.isFinite(value) &&
			value >= 0 &&
			value <= 1
		);
	}

	function resolveThresholds(opts) {
		if (!opts || typeof opts !== "object") {
			return { high: DEFAULT_HIGH, low: DEFAULT_LOW };
		}
		const high = isValidRate(opts.high) ? opts.high : DEFAULT_HIGH;
		const low = isValidRate(opts.low) ? opts.low : DEFAULT_LOW;
		if (low > high) {
			return { high: DEFAULT_HIGH, low: DEFAULT_LOW };
		}
		return { high, low };
	}

	function applyHysteresis(rates, opts) {
		if (!Array.isArray(rates)) {
			return [];
		}
		const { high, low } = resolveThresholds(opts);
		const states = [];
		let state = "normal";

		for (let i = 0; i < rates.length; i++) {
			const rate = rates[i];
			if (isValidRate(rate)) {
				if (state === "normal") {
					if (rate >= high) {
						state = "full";
					}
				} else if (rate <= low) {
					state = "normal";
				}
			}
			states.push(state);
		}

		return states;
	}

	function countTransitions(states) {
		if (!Array.isArray(states) || states.length < 2) {
			return 0;
		}
		let transitions = 0;
		for (let i = 1; i < states.length; i++) {
			if (states[i] !== states[i - 1]) {
				transitions++;
			}
		}
		return transitions;
	}

	return { applyHysteresis, countTransitions };
});
