const test = require('node:test');
const assert = require('node:assert/strict');
const { graceRemainingSeconds, isInGrace, billableMinutes } = require('../src/lib/grace-period');

const ENTERED = 1_000_000_000_000;
const MINUTE_MS = 60 * 1000;

test('mid-grace returns the whole seconds left', () => {
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 5 * MINUTE_MS, 15), 600);
});

test('exactly at the end of grace no time is left', () => {
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 15 * MINUTE_MS, 15), 0);
});

test('after the end of grace the remaining time stays at zero', () => {
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 20 * MINUTE_MS, 15), 0);
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 24 * 60 * MINUTE_MS, 15), 0);
});

test('zero grace means no free time at all', () => {
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED, 0), 0);
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + MINUTE_MS, 0), 0);
});

test('remaining seconds are rounded down, not to the nearest second', () => {
  // One minute of grace, 10.5 seconds already used: 49.5s left bills as 49.
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 10500, 1), 49);
  // A leftover fraction of a second never rounds up into a full second.
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED + 1, 1), 59);
});

test('invalid input returns null instead of a number', () => {
  assert.equal(graceRemainingSeconds(NaN, ENTERED, 15), null);
  assert.equal(graceRemainingSeconds(ENTERED, Infinity, 15), null);
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED, NaN), null);
  assert.equal(graceRemainingSeconds('now', ENTERED, 15), null);
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED, -1), null);
  assert.equal(graceRemainingSeconds(ENTERED, ENTERED - 1, 15), null);
});

test('isInGrace is true inside grace and false at and past the end', () => {
  assert.equal(isInGrace(ENTERED, ENTERED + 5 * MINUTE_MS, 15), true);
  assert.equal(isInGrace(ENTERED, ENTERED + 15 * MINUTE_MS, 15), false);
  assert.equal(isInGrace(ENTERED, ENTERED + 16 * MINUTE_MS, 15), false);
});

test('isInGrace is false for invalid input', () => {
  assert.equal(isInGrace(ENTERED, ENTERED - 1, 15), false);
  assert.equal(isInGrace(ENTERED, ENTERED, -5), false);
  assert.equal(isInGrace(NaN, ENTERED, 15), false);
});

test('billableMinutes rounds any started minute up', () => {
  assert.equal(billableMinutes(ENTERED, ENTERED + 16 * MINUTE_MS, 15), 1);
  assert.equal(billableMinutes(ENTERED, ENTERED + 16 * MINUTE_MS + 1, 15), 2);
  assert.equal(billableMinutes(ENTERED, ENTERED + 75 * MINUTE_MS, 15), 60);
});

test('a stay shorter than the grace period bills zero minutes', () => {
  assert.equal(billableMinutes(ENTERED, ENTERED + 5 * MINUTE_MS, 15), 0);
  assert.equal(billableMinutes(ENTERED, ENTERED + 15 * MINUTE_MS, 15), 0);
});

test('billableMinutes is null for invalid input and exit before entry', () => {
  assert.equal(billableMinutes(ENTERED, ENTERED - 1, 15), null);
  assert.equal(billableMinutes(ENTERED, ENTERED + MINUTE_MS, -1), null);
  assert.equal(billableMinutes(ENTERED, NaN, 15), null);
});

test("browser build: without CommonJS exports the API lands on the global object", () => {
	const Module = require("node:module");
	const fs = require("node:fs");
	const path = require("node:path");
	const file = require.resolve("../src/lib/grace-period");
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
