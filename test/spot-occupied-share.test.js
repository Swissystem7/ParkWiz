const test = require("node:test");
const assert = require("node:assert/strict");
const { spotOccupiedShare } = require("../src/lib/spot-occupied-share");

test("computes occupied share per spot", () => {
	const samples = [
		{ spotId: "A-01", occupied: true },
		{ spotId: "A-01", occupied: false },
		{ spotId: "A-02", occupied: true },
		{ spotId: "A-02", occupied: true },
		{ spotId: "A-02", occupied: true },
		{ spotId: "A-02", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "A-02", samples: 4, occupiedShare: 0.75 },
		{ spotId: "A-01", samples: 2, occupiedShare: 0.5 },
	]);
});

test("rounds occupiedShare to 3 decimals", () => {
	const samples = [
		{ spotId: "S-1", occupied: true },
		{ spotId: "S-1", occupied: false },
		{ spotId: "S-1", occupied: false },
		{ spotId: "S-2", occupied: true },
		{ spotId: "S-2", occupied: true },
		{ spotId: "S-2", occupied: false },
		{ spotId: "S-3", occupied: true },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
		{ spotId: "S-3", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "S-2", samples: 3, occupiedShare: 0.667 },
		{ spotId: "S-1", samples: 3, occupiedShare: 0.333 },
		{ spotId: "S-3", samples: 8, occupiedShare: 0.125 },
	]);
});

test("returns occupiedShare of 1 when a spot is always occupied", () => {
	const samples = [
		{ spotId: "B-01", occupied: true },
		{ spotId: "B-01", occupied: true },
		{ spotId: "B-01", occupied: true },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "B-01", samples: 3, occupiedShare: 1 },
	]);
});

test("returns occupiedShare of 0 when a spot is always free", () => {
	const samples = [
		{ spotId: "C-01", occupied: false },
		{ spotId: "C-01", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "C-01", samples: 2, occupiedShare: 0 },
	]);
});

test("ignores malformed samples", () => {
	const samples = [
		null,
		undefined,
		"A-01",
		42,
		true,
		["A-01", true],
		{},
		{ spotId: "", occupied: true },
		{ spotId: "   ", occupied: false },
		{ spotId: 123, occupied: true },
		{ spotId: null, occupied: false },
		{ spotId: "A-01", occupied: 1 },
		{ spotId: "A-01", occupied: 0 },
		{ spotId: "A-01", occupied: "true" },
		{ spotId: "A-01", occupied: null },
		{ spotId: "A-01" },
		{ spotId: "A-01", occupied: true },
		{ spotId: "A-01", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "A-01", samples: 2, occupiedShare: 0.5 },
	]);
});

test("orders by occupiedShare descending then spotId ascending on ties", () => {
	const samples = [
		{ spotId: "Z-01", occupied: true },
		{ spotId: "Z-01", occupied: false },
		{ spotId: "A-02", occupied: true },
		{ spotId: "A-02", occupied: false },
		{ spotId: "A-01", occupied: true },
		{ spotId: "A-01", occupied: false },
		{ spotId: "M-01", occupied: true },
		{ spotId: "B-01", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "M-01", samples: 1, occupiedShare: 1 },
		{ spotId: "A-01", samples: 2, occupiedShare: 0.5 },
		{ spotId: "A-02", samples: 2, occupiedShare: 0.5 },
		{ spotId: "Z-01", samples: 2, occupiedShare: 0.5 },
		{ spotId: "B-01", samples: 1, occupiedShare: 0 },
	]);
});

test("returns an empty array for non-array and empty inputs", () => {
	assert.deepStrictEqual(spotOccupiedShare([]), []);
	assert.deepStrictEqual(spotOccupiedShare(null), []);
	assert.deepStrictEqual(spotOccupiedShare(undefined), []);
	assert.deepStrictEqual(spotOccupiedShare({}), []);
	assert.deepStrictEqual(spotOccupiedShare("A-01"), []);
	assert.deepStrictEqual(spotOccupiedShare(123), []);
	assert.deepStrictEqual(spotOccupiedShare(true), []);
});

test("does not mutate input array or sample objects", () => {
	const first = { spotId: "B-02", occupied: false, extra: { source: "loop" } };
	const second = { spotId: "A-01", occupied: true };
	const third = { spotId: "B-02", occupied: true };
	const input = [first, second, third];
	const snapshot = JSON.stringify(input);

	const result = spotOccupiedShare(input);

	assert.strictEqual(JSON.stringify(input), snapshot);
	assert.strictEqual(input[0], first);
	assert.strictEqual(input[1], second);
	assert.strictEqual(input[2], third);
	assert.deepStrictEqual(result, [
		{ spotId: "A-01", samples: 1, occupiedShare: 1 },
		{ spotId: "B-02", samples: 2, occupiedShare: 0.5 },
	]);
});

test("handles object prototype property names as spotId safely", () => {
	const samples = [
		{ spotId: "constructor", occupied: true },
		{ spotId: "toString", occupied: false },
		{ spotId: "constructor", occupied: false },
	];

	assert.deepStrictEqual(spotOccupiedShare(samples), [
		{ spotId: "constructor", samples: 2, occupiedShare: 0.5 },
		{ spotId: "toString", samples: 1, occupiedShare: 0 },
	]);
});

test("sort comparator is consistent: self is equal, swapped pairs flip sign", () => {
	const originalSort = Array.prototype.sort;
	const checks = [];
	Array.prototype.sort = function (compare) {
		if (typeof compare === "function") {
			for (const a of this) {
				checks.push([compare(a, a), 0]);
				for (const b of this) {
					if (a !== b) checks.push([Math.sign(compare(a, b)), -Math.sign(compare(b, a))]);
				}
			}
		}
		return originalSort.call(this, compare);
	};
	try {
		spotOccupiedShare([{ spotId: "B", occupied: true }, { spotId: "A", occupied: true }, { spotId: "C", occupied: true }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
