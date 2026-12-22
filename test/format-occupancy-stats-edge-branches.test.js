const test = require("node:test");
const assert = require("node:assert/strict");
const { formatOccupancyStats } = require("../src/lib/formatOccupancyStats");

function lot(occupied, free, unknown = 0) {
	return [
		...Array.from({ length: occupied }, (_, i) => ({
			id: `O${i + 1}`,
			status: "occupied",
		})),
		...Array.from({ length: free }, (_, i) => ({
			id: `F${i + 1}`,
			status: "free",
		})),
		...Array.from({ length: unknown }, (_, i) => ({
			id: `U${i + 1}`,
			status: "unknown",
		})),
	];
}

const zeroStats = {
	total: 0,
	free: 0,
	occupied: 0,
	unknown: 0,
	ratePercent: "0.0%",
	category: "low",
};

test("returns zero stats for an array containing only non-object entries", () => {
	const stats = formatOccupancyStats([null, undefined, 42, "free", true]);
	assert.deepStrictEqual(stats, zeroStats);
});

test("returns zero stats for a single-element array containing null", () => {
	const stats = formatOccupancyStats([null]);
	assert.deepStrictEqual(stats, zeroStats);
});

test("ignores non-object entries mixed with valid spots", () => {
	const spots = [
		null,
		{ id: "A1", status: "free" },
		42,
		{ id: "A2", status: "occupied" },
		"occupied",
		undefined,
	];

	const stats = formatOccupancyStats(spots);
	assert.deepStrictEqual(stats, {
		total: 2,
		free: 1,
		occupied: 1,
		unknown: 0,
		ratePercent: "50.0%",
		category: "medium",
	});
});

test("returns zero stats for no argument and other non-array inputs", () => {
	assert.deepStrictEqual(formatOccupancyStats(), zeroStats);
	assert.deepStrictEqual(formatOccupancyStats(false), zeroStats);
	assert.deepStrictEqual(formatOccupancyStats(0), zeroStats);
	assert.deepStrictEqual(formatOccupancyStats(""), zeroStats);
	assert.deepStrictEqual(formatOccupancyStats({}), zeroStats);
});

test("formats an array containing only unknown-status spots", () => {
	const spots = [
		{ id: "U1", status: "unknown" },
		{ id: "U2", status: "reserved" },
	];

	const stats = formatOccupancyStats(spots);
	assert.deepStrictEqual(stats, {
		total: 2,
		free: 0,
		occupied: 0,
		unknown: 2,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("formats an array containing only spots with no status field", () => {
	const spots = [{ id: "A1" }, { id: "A2" }];

	const stats = formatOccupancyStats(spots);
	assert.deepStrictEqual(stats, {
		total: 2,
		free: 0,
		occupied: 0,
		unknown: 2,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("counts missing, null and non-string statuses as unknown", () => {
	const spots = [
		{ id: "A1" },
		{ id: "A2", status: null },
		{ id: "A3", status: 123 },
		{ id: "A4", status: "free" },
	];

	const stats = formatOccupancyStats(spots);
	assert.deepStrictEqual(stats, {
		total: 4,
		free: 1,
		occupied: 0,
		unknown: 3,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("formats a single unknown spot", () => {
	const stats = formatOccupancyStats([{ id: "U1", status: "unknown" }]);
	assert.deepStrictEqual(stats, {
		total: 1,
		free: 0,
		occupied: 0,
		unknown: 1,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("formats empty-object spots as unknown", () => {
	const stats = formatOccupancyStats([{}, {}]);
	assert.deepStrictEqual(stats, {
		total: 2,
		free: 0,
		occupied: 0,
		unknown: 2,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("counts unknown spots in the total when computing the rate", () => {
	const stats = formatOccupancyStats(lot(1, 1, 2));
	assert.deepStrictEqual(stats, {
		total: 4,
		free: 1,
		occupied: 1,
		unknown: 2,
		ratePercent: "25.0%",
		category: "low",
	});
});

test("does not treat unknown spots as free when every known spot is occupied", () => {
	const stats = formatOccupancyStats(lot(3, 0, 1));
	assert.deepStrictEqual(stats, {
		total: 4,
		free: 0,
		occupied: 3,
		unknown: 1,
		ratePercent: "75.0%",
		category: "medium",
	});
});

test("normalizes status case and surrounding whitespace", () => {
	const spots = [
		{ id: "A1", status: "  FREE " },
		{ id: "A2", status: "Occupied" },
		{ id: "A3", status: "free " },
	];

	const stats = formatOccupancyStats(spots);
	assert.deepStrictEqual(stats, {
		total: 3,
		free: 2,
		occupied: 1,
		unknown: 0,
		ratePercent: "33.3%",
		category: "low",
	});
});

test("formats a single free spot", () => {
	const stats = formatOccupancyStats(lot(0, 1));
	assert.deepStrictEqual(stats, {
		total: 1,
		free: 1,
		occupied: 0,
		unknown: 0,
		ratePercent: "0.0%",
		category: "low",
	});
});

test("formats a single occupied spot", () => {
	const stats = formatOccupancyStats(lot(1, 0));
	assert.deepStrictEqual(stats, {
		total: 1,
		free: 0,
		occupied: 1,
		unknown: 0,
		ratePercent: "100.0%",
		category: "full",
	});
});

test("stays low at 49.0% just below the medium boundary", () => {
	const stats = formatOccupancyStats(lot(49, 51));
	assert.deepStrictEqual(stats, {
		total: 100,
		free: 51,
		occupied: 49,
		unknown: 0,
		ratePercent: "49.0%",
		category: "low",
	});
});

test("becomes medium at exactly 50.0%", () => {
	const stats = formatOccupancyStats(lot(5, 5));
	assert.deepStrictEqual(stats, {
		total: 10,
		free: 5,
		occupied: 5,
		unknown: 0,
		ratePercent: "50.0%",
		category: "medium",
	});
});

test("stays medium at 79.0% just below the high boundary", () => {
	const stats = formatOccupancyStats(lot(79, 21));
	assert.deepStrictEqual(stats, {
		total: 100,
		free: 21,
		occupied: 79,
		unknown: 0,
		ratePercent: "79.0%",
		category: "medium",
	});
});

test("becomes high at exactly 80.0%", () => {
	const stats = formatOccupancyStats(lot(4, 1));
	assert.deepStrictEqual(stats, {
		total: 5,
		free: 1,
		occupied: 4,
		unknown: 0,
		ratePercent: "80.0%",
		category: "high",
	});
});

test("stays high just below full even though the rate rounds to 98.0%", () => {
	const stats = formatOccupancyStats(lot(48, 1));
	assert.deepStrictEqual(stats, {
		total: 49,
		free: 1,
		occupied: 48,
		unknown: 0,
		ratePercent: "98.0%",
		category: "high",
	});
});

test("becomes full at exactly 98.0%", () => {
	const stats = formatOccupancyStats(lot(98, 2));
	assert.deepStrictEqual(stats, {
		total: 100,
		free: 2,
		occupied: 98,
		unknown: 0,
		ratePercent: "98.0%",
		category: "full",
	});
});

test("formats one third occupied as 33.3%", () => {
	const stats = formatOccupancyStats(lot(1, 2));
	assert.deepStrictEqual(stats, {
		total: 3,
		free: 2,
		occupied: 1,
		unknown: 0,
		ratePercent: "33.3%",
		category: "low",
	});
});

test("formats two thirds occupied as 66.7%", () => {
	const stats = formatOccupancyStats(lot(2, 1));
	assert.deepStrictEqual(stats, {
		total: 3,
		free: 1,
		occupied: 2,
		unknown: 0,
		ratePercent: "66.7%",
		category: "medium",
	});
});

test("formats one sixth occupied as 16.7%", () => {
	const stats = formatOccupancyStats(lot(1, 5));
	assert.deepStrictEqual(stats, {
		total: 6,
		free: 5,
		occupied: 1,
		unknown: 0,
		ratePercent: "16.7%",
		category: "low",
	});
});

test("formats five sixths occupied as 83.3%", () => {
	const stats = formatOccupancyStats(lot(5, 1));
	assert.deepStrictEqual(stats, {
		total: 6,
		free: 1,
		occupied: 5,
		unknown: 0,
		ratePercent: "83.3%",
		category: "high",
	});
});

test("formats one seventh occupied as 14.3%", () => {
	const stats = formatOccupancyStats(lot(1, 6));
	assert.deepStrictEqual(stats, {
		total: 7,
		free: 6,
		occupied: 1,
		unknown: 0,
		ratePercent: "14.3%",
		category: "low",
	});
});

test("formats two sevenths occupied as 28.6%", () => {
	const stats = formatOccupancyStats(lot(2, 5));
	assert.deepStrictEqual(stats, {
		total: 7,
		free: 5,
		occupied: 2,
		unknown: 0,
		ratePercent: "28.6%",
		category: "low",
	});
});
