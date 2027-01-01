const test = require("node:test");
const assert = require("node:assert/strict");

const {
	accessibleSummary,
	meetsAccessibleQuota,
	firstFreeAccessible,
} = require("../src/lib/accessible-share");

test("accessibleSummary counts total, accessible, and free accessible spots", () => {
	const spots = [
		{ id: "A1", accessible: true, status: "free" },
		{ id: "A2", accessible: true, status: "occupied" },
		{ id: "B1", accessible: false, status: "free" },
		{ id: "B2", accessible: false, status: "occupied" },
	];

	assert.deepEqual(accessibleSummary(spots), {
		total: 4,
		accessible: 2,
		accessibleFree: 1,
		share: 0.5,
	});
});

test("accessibleSummary rounds share to 3 decimal places", () => {
	const oneThird = [
		{ id: 1, accessible: true, status: "free" },
		{ id: 2, accessible: false, status: "free" },
		{ id: 3, accessible: false, status: "occupied" },
	];
	const twoThirds = [
		{ id: 1, accessible: true, status: "free" },
		{ id: 2, accessible: true, status: "occupied" },
		{ id: 3, accessible: false, status: "free" },
	];

	assert.equal(accessibleSummary(oneThird).share, 0.333);
	assert.equal(accessibleSummary(twoThirds).share, 0.667);
});

test("accessibleSummary handles empty list", () => {
	assert.deepEqual(accessibleSummary([]), {
		total: 0,
		accessible: 0,
		accessibleFree: 0,
		share: null,
	});
});

test("accessibleSummary handles non-array input", () => {
	const expected = { total: 0, accessible: 0, accessibleFree: 0, share: null };
	assert.deepEqual(accessibleSummary(null), expected);
	assert.deepEqual(accessibleSummary(undefined), expected);
	assert.deepEqual(accessibleSummary("not-an-array"), expected);
	assert.deepEqual(accessibleSummary({ id: 1, accessible: true }), expected);
});

test("accessibleSummary skips malformed non-object spots", () => {
	const spots = [
		null,
		undefined,
		42,
		"spot",
		true,
		["nested"],
		{ id: "ok-1", accessible: true, status: "free" },
		{ id: "ok-2", accessible: false, status: "free" },
	];

	assert.deepEqual(accessibleSummary(spots), {
		total: 2,
		accessible: 1,
		accessibleFree: 1,
		share: 0.5,
	});
});

test("meetsAccessibleQuota returns true at the exact boundary", () => {
	const twentySpots = Array.from({ length: 20 }, (_, i) => ({
		id: `S${i}`,
		accessible: i === 0,
		status: "free",
	}));
	const fourSpots = [
		{ id: 1, accessible: true, status: "occupied" },
		{ id: 2, accessible: false, status: "free" },
		{ id: 3, accessible: false, status: "free" },
		{ id: 4, accessible: false, status: "free" },
	];

	assert.equal(meetsAccessibleQuota(twentySpots), true);
	assert.equal(meetsAccessibleQuota(fourSpots, 0.25), true);
});

test("meetsAccessibleQuota returns false just below boundary or when share is null", () => {
	const twentyOneSpots = Array.from({ length: 21 }, (_, i) => ({
		id: `S${i}`,
		accessible: i === 0,
		status: "free",
	}));
	const fourSpots = [
		{ id: 1, accessible: true, status: "free" },
		{ id: 2, accessible: false, status: "free" },
		{ id: 3, accessible: false, status: "free" },
		{ id: 4, accessible: false, status: "free" },
	];

	assert.equal(meetsAccessibleQuota(twentyOneSpots), false);
	assert.equal(meetsAccessibleQuota(fourSpots, 0.251), false);
	assert.equal(meetsAccessibleQuota([]), false);
	assert.equal(meetsAccessibleQuota(null, 0), false);
});

test("meetsAccessibleQuota falls back to 0.05 on invalid minShare", () => {
	const atDefault = Array.from({ length: 20 }, (_, i) => ({
		id: i,
		accessible: i === 0,
		status: "free",
	}));
	const belowDefault = Array.from({ length: 21 }, (_, i) => ({
		id: i,
		accessible: i === 0,
		status: "free",
	}));

	for (const bad of [
		undefined,
		null,
		"0.9",
		Number.NaN,
		-0.1,
		1.5,
		Number.POSITIVE_INFINITY,
	]) {
		assert.equal(meetsAccessibleQuota(atDefault, bad), true);
		assert.equal(meetsAccessibleQuota(belowDefault, bad), false);
	}
});

test("firstFreeAccessible returns the first free accessible spot id in array order", () => {
	const spots = [
		null,
		{ id: "a", accessible: false, status: "free" },
		{ id: "b", accessible: true, status: "occupied" },
		{ id: "c", accessible: true, status: "free" },
		{ id: "d", accessible: true, status: "free" },
	];

	assert.equal(firstFreeAccessible(spots), "c");
});

test("firstFreeAccessible returns null when no free accessible spot exists", () => {
	const spots = [
		{ id: 1, accessible: false, status: "free" },
		{ id: 2, accessible: true, status: "occupied" },
		{ id: 3, accessible: true, status: "reserved" },
	];

	assert.equal(firstFreeAccessible(spots), null);
	assert.equal(firstFreeAccessible([]), null);
	assert.equal(firstFreeAccessible(null), null);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/accessible-share");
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
