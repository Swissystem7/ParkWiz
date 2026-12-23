const test = require("node:test");
const assert = require("node:assert/strict");
const {
	estimateWait,
	classifyWait,
	bestEntrance,
} = require("../src/lib/queue-wait");

test("estimateWait: returns waitMinutes 0 and status 'free' when freeSpots > 0", () => {
	assert.deepEqual(estimateWait(5, 60, 2), { waitMinutes: 0, status: "free" });
	assert.deepEqual(estimateWait(0, 0, 1), { waitMinutes: 0, status: "free" });
});

test("estimateWait: rounds fractional minutes up and preserves exact whole minutes", () => {
	// (0 + 1) / 40 * 60 = 1.5 -> rounds up to 2
	assert.deepEqual(estimateWait(0, 40, 0), {
		waitMinutes: 2,
		status: "waiting",
	});
	// (2 + 1) / 25 * 60 = 7.2 -> rounds up to 8
	assert.deepEqual(estimateWait(2, 25, 0), {
		waitMinutes: 8,
		status: "waiting",
	});
	// (2 + 1) / 60 * 60 = 3 -> stays 3
	assert.deepEqual(estimateWait(2, 60, 0), {
		waitMinutes: 3,
		status: "waiting",
	});
	// (6 + 1) / 60 * 60 = 7 -> stays 7 (no floating-point over-rounding)
	assert.deepEqual(estimateWait(6, 60, 0), {
		waitMinutes: 7,
		status: "waiting",
	});
});

test("estimateWait: queueLength 0 when full still waits for 1 departure", () => {
	// (0 + 1) / 60 * 60 = 1 minute
	assert.deepEqual(estimateWait(0, 60, 0), {
		waitMinutes: 1,
		status: "waiting",
	});
	// (0 + 1) / 12 * 60 = 5 minutes
	assert.deepEqual(estimateWait(0, 12, 0), {
		waitMinutes: 5,
		status: "waiting",
	});
});

test("estimateWait: returns stalled when full and departuresPerHour <= 0", () => {
	assert.deepEqual(estimateWait(3, 0, 0), {
		waitMinutes: null,
		status: "stalled",
	});
	assert.deepEqual(estimateWait(0, -10, 0), {
		waitMinutes: null,
		status: "stalled",
	});
});

test("estimateWait: returns {ok: false, error} for negative, non-integer, or non-finite inputs", () => {
	const invalidCases = [
		[-1, 60, 0],
		[1.5, 60, 0],
		[Number.POSITIVE_INFINITY, 60, 0],
		[Number.NaN, 60, 0],
		["2", 60, 0],
		[2, Number.NaN, 0],
		[2, Number.POSITIVE_INFINITY, 0],
		[2, Number.NEGATIVE_INFINITY, 0],
		[2, 60, -1],
		[2, 60, 1.5],
		[2, 60, Number.NaN],
	];
	for (const [queueLength, departuresPerHour, freeSpots] of invalidCases) {
		const res = estimateWait(queueLength, departuresPerHour, freeSpots);
		assert.strictEqual(res.ok, false);
		assert.strictEqual(typeof res.error, "string");
		assert.ok(res.error.length > 0);
	}
});

test("classifyWait: classifies each band and boundary (0, 1, 5, 6, 15, 16) and invalid inputs", () => {
	assert.strictEqual(classifyWait(0), "none");
	assert.strictEqual(classifyWait(1), "short");
	assert.strictEqual(classifyWait(5), "short");
	assert.strictEqual(classifyWait(6), "medium");
	assert.strictEqual(classifyWait(15), "medium");
	assert.strictEqual(classifyWait(16), "long");
	assert.strictEqual(classifyWait(null), "unknown");
	assert.strictEqual(classifyWait(undefined), "unknown");
	assert.strictEqual(classifyWait(-1), "unknown");
	assert.strictEqual(classifyWait(Number.NaN), "unknown");
	assert.strictEqual(classifyWait(Number.POSITIVE_INFINITY), "unknown");
	assert.strictEqual(classifyWait("5"), "unknown");
});

test("bestEntrance: picks entrance with smallest finite waitMinutes", () => {
	const entrances = {
		North: { queueLength: 10, departuresPerHour: 20, freeSpots: 0 }, // 33 min
		South: { queueLength: 2, departuresPerHour: 60, freeSpots: 0 }, // 3 min
		Stalled: { queueLength: 0, departuresPerHour: 0, freeSpots: 0 }, // stalled
		East: { queueLength: 5, departuresPerHour: 60, freeSpots: 1 }, // 0 min (free)
	};
	assert.strictEqual(bestEntrance(entrances), "East");

	const allFull = {
		North: { queueLength: 10, departuresPerHour: 20, freeSpots: 0 }, // 33 min
		South: { queueLength: 2, departuresPerHour: 60, freeSpots: 0 }, // 3 min
	};
	assert.strictEqual(bestEntrance(allFull), "South");
});

test("bestEntrance: breaks ties by entrance name", () => {
	const entrances = {
		Gamma: { queueLength: 2, departuresPerHour: 60, freeSpots: 0 }, // 3 min
		Beta: { queueLength: 2, departuresPerHour: 60, freeSpots: 0 }, // 3 min
		Alpha: { queueLength: 2, departuresPerHour: 60, freeSpots: 0 }, // 3 min
	};
	assert.strictEqual(bestEntrance(entrances), "Alpha");
});

test("bestEntrance: returns null when all entrances are invalid or missing", () => {
	const entrances = {
		Stalled: { queueLength: 5, departuresPerHour: 0, freeSpots: 0 },
		Invalid: { queueLength: -1, departuresPerHour: 60, freeSpots: 0 },
		Malformed: null,
	};
	assert.strictEqual(bestEntrance(entrances), null);
	assert.strictEqual(bestEntrance({}), null);
	assert.strictEqual(bestEntrance(null), null);
	assert.strictEqual(bestEntrance([]), null);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/queue-wait");
	const before = new Set(Object.getOwnPropertyNames(globalThis));
	const m = new Module(file, module);
	m.filename = file;
	m.paths = Module._nodeModulePaths(path.dirname(file));
	m.exports = null;
	m._compile(fs.readFileSync(file, "utf8"), file);
	const added = Object.getOwnPropertyNames(globalThis).filter((k) => !before.has(k));
	try {
		assert.ok(added.length > 0);
	} finally {
		for (const k of added) delete globalThis[k];
	}
});
