// ParkWiz — entry queue wait time estimator for full parking lots.
((root, factory) => {
	const api = factory();
	if (typeof module === "object" && module.exports) module.exports = api;
	else Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
	function estimateWait(queueLength, departuresPerHour, freeSpots) {
		if (
			typeof queueLength !== "number" ||
			!Number.isInteger(queueLength) ||
			queueLength < 0
		) {
			return { ok: false, error: "Invalid queueLength" };
		}
		if (
			typeof departuresPerHour !== "number" ||
			!Number.isFinite(departuresPerHour)
		) {
			return { ok: false, error: "Invalid departuresPerHour" };
		}
		if (
			typeof freeSpots !== "number" ||
			!Number.isInteger(freeSpots) ||
			freeSpots < 0
		) {
			return { ok: false, error: "Invalid freeSpots" };
		}

		if (freeSpots > 0) {
			return { waitMinutes: 0, status: "free" };
		}

		if (departuresPerHour <= 0) {
			return { waitMinutes: null, status: "stalled" };
		}

		const waitMinutes = Math.ceil(((queueLength + 1) * 60) / departuresPerHour);
		return { waitMinutes, status: "waiting" };
	}

	function classifyWait(waitMinutes) {
		if (
			typeof waitMinutes !== "number" ||
			!Number.isFinite(waitMinutes) ||
			waitMinutes < 0
		) {
			return "unknown";
		}
		if (waitMinutes === 0) {
			return "none";
		}
		if (waitMinutes <= 5) {
			return "short";
		}
		if (waitMinutes <= 15) {
			return "medium";
		}
		return "long";
	}

	function bestEntrance(entrances) {
		if (
			!entrances ||
			typeof entrances !== "object" ||
			Array.isArray(entrances)
		) {
			return null;
		}

		let bestName = null;
		let minWait = Number.POSITIVE_INFINITY;

		for (const [name, entrance] of Object.entries(entrances)) {
			if (!entrance || typeof entrance !== "object") {
				continue;
			}
			const res = estimateWait(
				entrance.queueLength,
				entrance.departuresPerHour,
				entrance.freeSpots,
			);
			if (
				typeof res.waitMinutes === "number" &&
				Number.isFinite(res.waitMinutes)
			) {
				if (
					bestName === null ||
					res.waitMinutes < minWait ||
					(res.waitMinutes === minWait && name < bestName)
				) {
					minWait = res.waitMinutes;
					bestName = name;
				}
			}
		}

		return bestName;
	}

	return { estimateWait, classifyWait, bestEntrance };
});
