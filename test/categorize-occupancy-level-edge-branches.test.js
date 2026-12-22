const test = require("node:test");
const assert = require("node:assert/strict");
const {
	categorizeOccupancyLevel,
} = require("../src/lib/categorizeOccupancyLevel");

test("returns unknown for null, undefined and missing argument", () => {
	assert.strictEqual(categorizeOccupancyLevel(null), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(undefined), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(), "unknown");
});

test("returns unknown for empty and non-numeric strings", () => {
	assert.strictEqual(categorizeOccupancyLevel(""), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(" "), "unknown");
	assert.strictEqual(categorizeOccupancyLevel("50"), "unknown");
	assert.strictEqual(categorizeOccupancyLevel("0"), "unknown");
	assert.strictEqual(categorizeOccupancyLevel("low"), "unknown");
	assert.strictEqual(categorizeOccupancyLevel("NaN"), "unknown");
	assert.strictEqual(categorizeOccupancyLevel("Infinity"), "unknown");
});

test("returns unknown for other non-number types", () => {
	assert.strictEqual(categorizeOccupancyLevel(true), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(false), "unknown");
	assert.strictEqual(categorizeOccupancyLevel([]), "unknown");
	assert.strictEqual(categorizeOccupancyLevel([50]), "unknown");
	assert.strictEqual(categorizeOccupancyLevel({}), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(50n), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(Symbol("50")), "unknown");
	assert.strictEqual(
		categorizeOccupancyLevel(() => 50),
		"unknown",
	);
});

test("returns unknown for NaN and infinite values", () => {
	assert.strictEqual(categorizeOccupancyLevel(Number.NaN), "unknown");
	assert.strictEqual(
		categorizeOccupancyLevel(Number.POSITIVE_INFINITY),
		"unknown",
	);
	assert.strictEqual(
		categorizeOccupancyLevel(Number.NEGATIVE_INFINITY),
		"unknown",
	);
});

test("returns unknown for negative values", () => {
	assert.strictEqual(categorizeOccupancyLevel(-1), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(-0.5), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(-0.000001), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(-100), "unknown");
	assert.strictEqual(
		categorizeOccupancyLevel(-Number.MAX_VALUE),
		"unknown",
	);
});

test("returns unknown for values above 100", () => {
	assert.strictEqual(categorizeOccupancyLevel(100.000001), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(100.01), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(101), "unknown");
	assert.strictEqual(categorizeOccupancyLevel(150), "unknown");
	assert.strictEqual(
		categorizeOccupancyLevel(Number.MAX_VALUE),
		"unknown",
	);
	assert.strictEqual(
		categorizeOccupancyLevel(Number.MAX_SAFE_INTEGER),
		"unknown",
	);
});

test("handles low boundaries: 0, -0 and just below 50", () => {
	assert.strictEqual(categorizeOccupancyLevel(0), "low");
	assert.strictEqual(categorizeOccupancyLevel(-0), "low");
	assert.strictEqual(categorizeOccupancyLevel(0.000001), "low");
	assert.strictEqual(categorizeOccupancyLevel(49.99), "low");
	assert.strictEqual(categorizeOccupancyLevel(49.999999), "low");
});

test("handles medium boundaries: 50 and just below 80", () => {
	assert.strictEqual(categorizeOccupancyLevel(50), "medium");
	assert.strictEqual(categorizeOccupancyLevel(50.000001), "medium");
	assert.strictEqual(categorizeOccupancyLevel(79.99), "medium");
	assert.strictEqual(categorizeOccupancyLevel(79.999999), "medium");
});

test("handles high boundaries: 80 and just below 98", () => {
	assert.strictEqual(categorizeOccupancyLevel(80), "high");
	assert.strictEqual(categorizeOccupancyLevel(80.000001), "high");
	assert.strictEqual(categorizeOccupancyLevel(97.99), "high");
	assert.strictEqual(categorizeOccupancyLevel(97.999999), "high");
});

test("handles full boundaries: 98, just below 100 and 100", () => {
	assert.strictEqual(categorizeOccupancyLevel(98), "full");
	assert.strictEqual(categorizeOccupancyLevel(98.000001), "full");
	assert.strictEqual(categorizeOccupancyLevel(99.999999), "full");
	assert.strictEqual(categorizeOccupancyLevel(100), "full");
});
