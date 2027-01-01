const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
	applyHysteresis,
	countTransitions,
} = require("../src/lib/occupancy-hysteresis.js");

test("rises from normal to full when rate reaches or exceeds high threshold", () => {
	const states = applyHysteresis([0.4, 0.85, 0.89, 0.9, 0.95]);
	assert.deepEqual(states, ["normal", "normal", "normal", "full", "full"]);
});

test("stays full while rate remains inside the hysteresis band", () => {
	const states = applyHysteresis([0.92, 0.89, 0.85, 0.81, 0.88]);
	assert.deepEqual(states, ["full", "full", "full", "full", "full"]);
});

test("returns to normal only when rate drops to or below low threshold", () => {
	const states = applyHysteresis([0.95, 0.85, 0.8, 0.85, 0.89, 0.91]);
	assert.deepEqual(states, [
		"full",
		"full",
		"normal",
		"normal",
		"normal",
		"full",
	]);
});

test("handles exact boundary values (0, low, high, 1)", () => {
	const states = applyHysteresis([0, 0.8, 0.9, 1, 0.9, 0.8, 0]);
	assert.deepEqual(states, [
		"normal",
		"normal",
		"full",
		"full",
		"full",
		"normal",
		"normal",
	]);
});

test("invalid, non-finite, and out-of-range entries keep the previous state", () => {
	const states = applyHysteresis([
		Number.NaN,
		-0.1,
		0.95,
		Number.POSITIVE_INFINITY,
		Number.NEGATIVE_INFINITY,
		1.01,
		null,
		undefined,
		"0.1",
		0.75,
		Number.NaN,
	]);
	assert.deepEqual(states, [
		"normal",
		"normal",
		"full",
		"full",
		"full",
		"full",
		"full",
		"full",
		"full",
		"normal",
		"normal",
	]);
});

test("falls back to default thresholds when options are invalid or low > high", () => {
	const input = [0.85, 0.9, 0.85, 0.8];
	const expected = ["normal", "full", "full", "normal"];

	assert.deepEqual(applyHysteresis(input, { high: 0.7, low: 0.85 }), expected);
	assert.deepEqual(
		applyHysteresis(input, { high: Number.NaN, low: Number.POSITIVE_INFINITY }),
		expected,
	);
	assert.deepEqual(applyHysteresis(input, { high: 1.5, low: -0.2 }), expected);
	assert.deepEqual(applyHysteresis(input, null), expected);
});

test("applies custom high and low thresholds", () => {
	const states = applyHysteresis([0.6, 0.74, 0.75, 0.65, 0.6, 0.7], {
		high: 0.75,
		low: 0.6,
	});
	assert.deepEqual(states, [
		"normal",
		"normal",
		"full",
		"full",
		"normal",
		"normal",
	]);
});

test("countTransitions counts changes between consecutive different states", () => {
	assert.equal(countTransitions([]), 0);
	assert.equal(countTransitions(["normal"]), 0);
	assert.equal(countTransitions(["normal", "normal", "normal"]), 0);
	assert.equal(
		countTransitions(["normal", "full", "full", "normal", "full"]),
		3,
	);
	assert.equal(countTransitions(null), 0);
	assert.equal(countTransitions("normal"), 0);

	const states = applyHysteresis([0.5, 0.92, 0.85, 0.82, 0.79, 0.88, 0.91]);
	assert.equal(countTransitions(states), 3);
});

test("returns empty array for empty or non-array rates input", () => {
	assert.deepEqual(applyHysteresis([]), []);
	assert.deepEqual(applyHysteresis(null), []);
	assert.deepEqual(applyHysteresis(undefined), []);
	assert.deepEqual(applyHysteresis(0.95), []);
	assert.deepEqual(applyHysteresis("0.95"), []);
	assert.deepEqual(applyHysteresis({ 0: 0.95, length: 1 }), []);
});

test("does not mutate input arrays or options object", () => {
	const rates = Object.freeze([0.5, 0.92, 0.85, 0.78]);
	const opts = Object.freeze({ high: 0.9, low: 0.8 });
	const states = applyHysteresis(rates, opts);
	const frozenStates = Object.freeze(states.slice());

	assert.deepEqual(rates, [0.5, 0.92, 0.85, 0.78]);
	assert.deepEqual(opts, { high: 0.9, low: 0.8 });
	assert.equal(countTransitions(frozenStates), 2);
	assert.deepEqual(frozenStates, ["normal", "full", "full", "normal"]);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/occupancy-hysteresis");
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
