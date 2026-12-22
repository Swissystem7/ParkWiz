((root, factory) => {
	// UMD pattern – works in Node (CommonJS) and browsers (global)
	const api = factory();
	if (typeof module === "object" && module.exports) {
		module.exports = api;
	}
	root.ParkWizEventDebounce = api;
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
	const DEFAULT_HOLD_MS = 5000;

	/**
	 * Debounce noisy occupancy sensor events.
	 *
	 * @param {Array} events - Array of objects { spotId, state: 'occupied'|'free', ts }.
	 * @param {Object} [opts] - Optional configuration.
	 * @param {number} [opts.holdMs] - Minimum time (ms) a new state must persist before being accepted.
	 * @returns {Array} Accepted events, sorted by ts then spotId.
	 */
	function debounceEvents(events, opts) {
		if (!Array.isArray(events)) return [];

		const holdMs =
			opts &&
			typeof opts.holdMs === "number" &&
			Number.isFinite(opts.holdMs) &&
			opts.holdMs >= 0
				? opts.holdMs
				: DEFAULT_HOLD_MS;

		// Group events by spotId (as string) while filtering invalid entries.
		const groups = new Map(); // spotId -> Array of valid events
		for (const ev of events) {
			if (
				!ev ||
				typeof ev !== "object" ||
				Array.isArray(ev) ||
				ev.spotId === null ||
				ev.spotId === undefined ||
				(typeof ev.spotId !== "string" && typeof ev.spotId !== "number") ||
				(typeof ev.spotId === "string" && ev.spotId.trim() === "") ||
				(typeof ev.spotId === "number" && !Number.isFinite(ev.spotId)) ||
				(ev.state !== "occupied" && ev.state !== "free") ||
				typeof ev.ts !== "number" ||
				!Number.isFinite(ev.ts)
			) {
				continue; // skip invalid event
			}
			const key = String(ev.spotId);
			const list = groups.get(key) || [];
			// Clone to avoid mutating the original objects
			list.push({ spotId: key, state: ev.state, ts: ev.ts });
			groups.set(key, list);
		}

		const accepted = [];

		// Process each spot independently.
		for (const [, list] of groups) {
			// Sort by timestamp ascending.
			list.sort((a, b) => a.ts - b.ts);
			const n = list.length;
			for (let i = 0; i < n; i++) {
				// The last event for a spot is always accepted.
				if (i === n - 1) {
					accepted.push(list[i]);
					continue;
				}
				const next = list[i + 1];
				const delta = next.ts - list[i].ts;
				// Accept only if the state persists for at least holdMs.
				if (delta >= holdMs) {
					accepted.push(list[i]);
				}
				// Otherwise drop (blip).
			}
		}

		// Final ordering: first by timestamp, then by spotId (lexicographically).
		accepted.sort((a, b) => {
			if (a.ts !== b.ts) return a.ts - b.ts;
			return a.spotId < b.spotId ? -1 : a.spotId > b.spotId ? 1 : 0;
		});

		return accepted;
	}

	return {
		debounceEvents,
	};
});
