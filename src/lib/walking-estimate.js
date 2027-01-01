const { parseSpotCoordinates } = require("./parseSpotCoordinates");

function walkingSeconds(from, to, opts = {}) {
	const fromCoord = parseSpotCoordinates(from);
	const toCoord = parseSpotCoordinates(to);

	if (!fromCoord || !toCoord) {
		return null;
	}

	const rawSpeed =
		opts && typeof opts.speedMps === "number" ? opts.speedMps : 1.2;
	const speedMps = Number.isFinite(rawSpeed) && rawSpeed > 0 ? rawSpeed : 1.2;

	const rawDetour =
		opts && typeof opts.detourFactor === "number" ? opts.detourFactor : 1.3;
	const detourFactor =
		Number.isFinite(rawDetour) && rawDetour >= 1 ? rawDetour : 1.3;

	const dx = toCoord.x - fromCoord.x;
	const dy = toCoord.y - fromCoord.y;
	const straight = Math.sqrt(dx * dx + dy * dy);
	const walkingMeters = straight * detourFactor;
	const seconds = walkingMeters / speedMps;

	return Math.round(seconds);
}

function nearestExit(spot, exits, opts = {}) {
	const spotCoord = parseSpotCoordinates(spot);
	if (!spotCoord) {
		return null;
	}

	if (!Array.isArray(exits) || exits.length === 0) {
		return null;
	}

	let bestExit = null;
	let minSeconds = Infinity;

	for (const exit of exits) {
		if (!exit || typeof exit !== "object" || exit.id == null) {
			continue;
		}

		const exitCoord = parseSpotCoordinates(exit);
		if (!exitCoord) {
			continue;
		}

		const seconds = walkingSeconds(spotCoord, exitCoord, opts);
		if (seconds === null) {
			continue;
		}

		const dx = exitCoord.x - spotCoord.x;
		const dy = exitCoord.y - spotCoord.y;
		const meters = Math.round(Math.sqrt(dx * dx + dy * dy) * 100) / 100;

		const exitId = String(exit.id);

		if (bestExit === null) {
			bestExit = { id: exitId, seconds, meters };
			minSeconds = seconds;
		} else if (seconds < minSeconds) {
			bestExit = { id: exitId, seconds, meters };
			minSeconds = seconds;
		} else if (seconds === minSeconds) {
			// Tie break by id ascending
			if (exitId < bestExit.id) {
				bestExit = { id: exitId, seconds, meters };
				minSeconds = seconds;
			}
		}
	}

	return bestExit;
}

function rankSpotsByWalk(spots, exits, opts = {}) {
	if (!Array.isArray(spots)) {
		return [];
	}

	if (!Array.isArray(exits) || exits.length === 0) {
		return [];
	}

	const ranked = [];

	for (const spot of spots) {
		if (!spot || typeof spot !== "object" || spot.id == null) {
			continue;
		}

		// Check if occupied
		if (spot.occupied === true || spot.status === "occupied") {
			continue;
		}

		const spotCoord = parseSpotCoordinates(spot);
		if (!spotCoord) {
			continue;
		}

		const nearest = nearestExit(spot, exits, opts);
		if (!nearest) {
			continue;
		}

		ranked.push({
			id: spot.id,
			seconds: nearest.seconds,
			exitId: nearest.id,
		});
	}

	ranked.sort((a, b) => {
		if (a.seconds !== b.seconds) {
			return a.seconds - b.seconds;
		}
		return String(a.id).localeCompare(String(b.id));
	});

	return ranked;
}

module.exports = {
	walkingSeconds,
	nearestExit,
	rankSpotsByWalk,
};
