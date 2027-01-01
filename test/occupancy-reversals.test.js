const test = require("node:test");
const assert = require("node:assert/strict");
const {
	occupancyReversals,
	reversalRate,
} = require("../src/lib/occupancy-reversals");

test("monotonic series has 0 reversals", () => {
	assert.deepEqual(occupancyReversals([1, 2, 3, 5, 8]), {
		reversals: 0,
		samples: 5,
	});
	assert.deepEqual(occupancyReversals([10, 7, 4, 1]), {
		reversals: 0,
		samples: 4,
	});
});

test("single peak and single valley each count as 1 reversal", () => {
	assert.deepEqual(occupancyReversals([2, 5, 9, 6, 3]), {
		reversals: 1,
		samples: 5,
	});
	assert.deepEqual(occupancyReversals([8, 4, 1, 3, 7]), {
		reversals: 1,
		samples: 5,
	});
});

test("zigzag series counts every direction change", () => {
	assert.deepEqual(occupancyReversals([1, 4, 2, 5, 3, 6]), {
		reversals: 4,
		samples: 6,
	});
	assert.deepEqual(occupancyReversals([5, 2, 6, 1]), {
		reversals: 2,
		samples: 4,
	});
});

test("flat stretches are ignored without losing prior direction", () => {
	assert.deepEqual(occupancyReversals([1, 3, 3, 3, 2]), {
		reversals: 1,
		samples: 5,
	});
	assert.deepEqual(occupancyReversals([1, 3, 3, 5, 5, 7]), {
		reversals: 0,
		samples: 6,
	});
	assert.deepEqual(occupancyReversals([4, 4, 4, 4]), {
		reversals: 0,
		samples: 4,
	});
});

test("non-finite samples are skipped and adjacent finite values are compared", () => {
	const mixed = [
		1,
		Number.NaN,
		4,
		Number.POSITIVE_INFINITY,
		null,
		"10",
		2,
		undefined,
		Number.NEGATIVE_INFINITY,
		5,
	];
	assert.deepEqual(occupancyReversals(mixed), {
		reversals: 2,
		samples: 4,
	});
	assert.deepEqual(
		occupancyReversals([Number.NaN, Number.POSITIVE_INFINITY, null]),
		{
			reversals: 0,
			samples: 0,
		},
	);
});

test("short series with 0, 1, or 2 samples has 0 reversals", () => {
	assert.deepEqual(occupancyReversals([]), { reversals: 0, samples: 0 });
	assert.deepEqual(occupancyReversals([42]), { reversals: 0, samples: 1 });
	assert.deepEqual(occupancyReversals([10, 20]), { reversals: 0, samples: 2 });
});

test("non-array input returns zero reversals and zero samples", () => {
	assert.deepEqual(occupancyReversals(null), { reversals: 0, samples: 0 });
	assert.deepEqual(occupancyReversals(undefined), { reversals: 0, samples: 0 });
	assert.deepEqual(occupancyReversals(123), { reversals: 0, samples: 0 });
	assert.deepEqual(occupancyReversals("123"), { reversals: 0, samples: 0 });
	assert.deepEqual(occupancyReversals({ length: 2, 0: 1, 1: 2 }), {
		reversals: 0,
		samples: 0,
	});
});

test("reversalRate computes reversals / max(1, samples - 1) rounded to 4 decimals", () => {
	assert.strictEqual(reversalRate([1, 3, 2]), 0.5);
	assert.strictEqual(reversalRate([1, 3, 2, 4]), 0.6667);
	assert.strictEqual(reversalRate([1, 2, 1, 2, 1, 2, 1, 2]), 0.8571);
	assert.strictEqual(reversalRate([1, 2, 3, 4]), 0);
	assert.strictEqual(reversalRate([]), 0);
	assert.strictEqual(reversalRate([5]), 0);
	assert.strictEqual(reversalRate(null), 0);
});

test("inputs are not mutated", () => {
	const input = [1, 4, Number.NaN, 2, 2, 5];
	const snapshot = [...input];
	Object.freeze(input);

	assert.deepEqual(occupancyReversals(input), { reversals: 2, samples: 5 });
	assert.strictEqual(reversalRate(input), 0.5);
	assert.deepEqual(input, snapshot);
});
