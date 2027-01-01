const assert = require("node:assert/strict");
const test = require("node:test");
const { debounceEvents } = require("../src/lib/event-debounce");

// Helper to clone an array (shallow) for mutation‑safety tests.
function cloneArray(arr) {
	return arr.map((e) => (e && typeof e === "object" ? { ...e } : e));
}

test("stable change kept (default holdMs)", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 6000 },
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 6000 },
	]);
});

test("short blip dropped (default holdMs)", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 3000 }, // < 5000ms, should be dropped
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "free", ts: 3000 }, // last event always kept
	]);
});

test("exact holdMs boundary is accepted", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 5000 }, // exactly holdMs
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 5000 },
	]);
});

test("last event always kept even if short", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 2000 },
		{ spotId: "A", state: "occupied", ts: 3000 },
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 3000 }, // only the final event
	]);
});

test("multiple spots are independent", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "B", state: "occupied", ts: 1000 },
		{ spotId: "A", state: "free", ts: 6000 }, // A persists >=5s
		{ spotId: "B", state: "free", ts: 4000 }, // B@1000 lasts 3s <5s -> dropped
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "B", state: "free", ts: 4000 }, // last event for B kept, sorted by ts
		{ spotId: "A", state: "free", ts: 6000 },
	]);
});

test("invalid events are ignored", () => {
	const input = [
		null,
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "invalid", ts: 6000 }, // bad state
		{ spotId: null, state: "free", ts: 8000 }, // bad spotId
		{ spotId: "   ", state: "free", ts: 9000 }, // empty spotId
		{ spotId: "A", state: "free", ts: "not-a-number" }, // bad ts
		{ spotId: "A", state: "free", ts: Number.NaN }, // non-finite ts
		{ spotId: "A", state: "free", ts: 12000 }, // valid final event
	];
	const out = debounceEvents(input);
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 12000 },
	]);
});

test("unsorted input is handled correctly", () => {
	const input = [
		{ spotId: "A", state: "free", ts: 12000 },
		{ spotId: "A", state: "occupied", ts: 1000 },
		{ spotId: "A", state: "free", ts: 7000 },
		{ spotId: "A", state: "occupied", ts: 8000 },
	];
	const out = debounceEvents(input);
	// After sorting:
	// occupied@1000 (holds 6000ms >= 5000 -> kept)
	// free@7000 (holds 1000ms < 5000 -> dropped)
	// occupied@8000 (holds 4000ms < 5000 -> dropped)
	// free@12000 (last event -> kept)
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "occupied", ts: 1000 },
		{ spotId: "A", state: "free", ts: 12000 },
	]);
});

test("custom holdMs option works", () => {
	const input = [
		{ spotId: "A", state: "occupied", ts: 0 }, // holds 1500ms < 2000 -> dropped
		{ spotId: "A", state: "free", ts: 1500 }, // holds 2500ms >= 2000 -> kept
		{ spotId: "A", state: "occupied", ts: 4000 }, // last event -> kept
	];
	const out = debounceEvents(input, { holdMs: 2000 });
	assert.deepStrictEqual(out, [
		{ spotId: "A", state: "free", ts: 1500 },
		{ spotId: "A", state: "occupied", ts: 4000 },
	]);
});

test("non‑array input returns empty array", () => {
	assert.deepStrictEqual(debounceEvents(null), []);
	assert.deepStrictEqual(debounceEvents(undefined), []);
	assert.deepStrictEqual(debounceEvents(42), []);
});

test("input array is not mutated", () => {
	const original = [
		{ spotId: "A", state: "occupied", ts: 0 },
		{ spotId: "A", state: "free", ts: 6000 },
	];
	const copy = cloneArray(original);
	debounceEvents(original);
	assert.deepStrictEqual(original, copy);
});
