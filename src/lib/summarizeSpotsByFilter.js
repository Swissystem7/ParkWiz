const { computeZoneSummary } = require("./computeZoneSummary");

function addOccupancyPercent(counter) {
	const sum = counter.free + counter.occupied;
	counter.occupancyPercent =
		sum > 0 ? Math.round((counter.occupied / sum) * 100) : 0;
	return counter;
}

function summarizeSpotsByFilter(spots, inputFilter) {
	let filter = "all";
	if (typeof inputFilter === "string") {
		const trimmed = inputFilter.trim().toLowerCase();
		if (
			trimmed === "free" ||
			trimmed === "accessible" ||
			trimmed === "ev" ||
			trimmed === "all"
		) {
			filter = trimmed;
		}
	}

	const emptyResult = {
		filter,
		spots: [],
		total: addOccupancyPercent({
			total: 0,
			free: 0,
			occupied: 0,
			unknown: 0,
		}),
		zones: {},
	};

	if (!Array.isArray(spots)) {
		return emptyResult;
	}

	const matchingSpots = [];

	spots.forEach((item) => {
		if (item === null || typeof item !== "object" || Array.isArray(item)) {
			return;
		}

		let kind =
			typeof item.kind === "string" ? item.kind.trim().toLowerCase() : "";
		if (
			kind !== "regular" &&
			kind !== "reserved" &&
			kind !== "ev" &&
			kind !== "accessible"
		) {
			kind = "regular";
		}

		const statusStr =
			typeof item.status === "string" ? item.status.trim().toLowerCase() : "";
		const status =
			statusStr === "free" || statusStr === "occupied" ? statusStr : "unknown";

		let matches = false;
		if (filter === "all") {
			matches = true;
		} else if (filter === "free") {
			matches = status === "free";
		} else if (filter === "accessible") {
			matches = kind === "accessible";
		} else if (filter === "ev") {
			matches = kind === "ev";
		}

		if (matches) {
			matchingSpots.push(item);
		}
	});

	const summary = computeZoneSummary(matchingSpots);

	addOccupancyPercent(summary.total);
	for (const zoneName of Object.keys(summary.zones)) {
		addOccupancyPercent(summary.zones[zoneName]);
	}

	return {
		filter,
		spots: matchingSpots,
		total: summary.total,
		zones: summary.zones,
	};
}

module.exports = { summarizeSpotsByFilter };
