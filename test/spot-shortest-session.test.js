const test = require("node:test");
const assert = require("node:assert/strict");
const { spotShortestSession } = require("../src/lib/spot-shortest-session");

test("finds the shortest completed session per spot", () => {
	const sessions = [
		{ spotId: "A-01", startMs: 1000, endMs: 5000 },
		{ spotId: "A-01", startMs: 6000, endMs: 7500 },
		{ spotId: "A-01", startMs: 8000, endMs: 12000 },
		{ spotId: "B-02", startMs: 2000, endMs: 9000 },
		{ spotId: "B-02", startMs: 10000, endMs: 12000 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-01", shortestMs: 1500 },
		{ spotId: "B-02", shortestMs: 2000 },
	]);
});

test("handles a single valid session", () => {
	const sessions = [{ spotId: "C-03", startMs: 100, endMs: 450 }];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "C-03", shortestMs: 350 },
	]);
});

test("accepts zero-length sessions where endMs equals startMs", () => {
	const sessions = [
		{ spotId: "A-01", startMs: 5000, endMs: 5000 },
		{ spotId: "A-01", startMs: 6000, endMs: 7000 },
		{ spotId: "B-01", startMs: 0, endMs: 0 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-01", shortestMs: 0 },
		{ spotId: "B-01", shortestMs: 0 },
	]);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ spotId: "A-01", startMs: 5000, endMs: 4000 },
		{ spotId: "A-01", startMs: 1000, endMs: 2500 },
		{ spotId: "B-01", startMs: 3000, endMs: 2999 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-01", shortestMs: 1500 },
	]);
});

test("ignores sessions with missing, empty, or non-string spotId", () => {
	const sessions = [
		{ startMs: 100, endMs: 200 },
		{ spotId: "", startMs: 100, endMs: 200 },
		{ spotId: "   ", startMs: 100, endMs: 200 },
		{ spotId: null, startMs: 100, endMs: 200 },
		{ spotId: 123, startMs: 100, endMs: 200 },
		{ spotId: "A-02", startMs: 100, endMs: 400 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-02", shortestMs: 300 },
	]);
});

test("ignores null, non-object, and non-finite timestamp entries", () => {
	const sessions = [
		null,
		undefined,
		"A-01",
		42,
		{ spotId: "A-01", startMs: Number.NaN, endMs: 500 },
		{ spotId: "A-01", startMs: 100, endMs: Number.POSITIVE_INFINITY },
		{ spotId: "A-01", startMs: Number.NEGATIVE_INFINITY, endMs: 500 },
		{ spotId: "A-01", startMs: "100", endMs: "200" },
		{ spotId: "A-01", startMs: 1000, endMs: 1250 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-01", shortestMs: 250 },
	]);
});

test("orders results by shortestMs ascending and breaks ties by spotId ascending", () => {
	const sessions = [
		{ spotId: "C-01", startMs: 0, endMs: 300 },
		{ spotId: "A-02", startMs: 0, endMs: 300 },
		{ spotId: "B-01", startMs: 0, endMs: 100 },
		{ spotId: "A-01", startMs: 0, endMs: 300 },
		{ spotId: "D-01", startMs: 0, endMs: 500 },
		{ spotId: "A-10", startMs: 0, endMs: 100 },
	];

	assert.deepStrictEqual(spotShortestSession(sessions), [
		{ spotId: "A-10", shortestMs: 100 },
		{ spotId: "B-01", shortestMs: 100 },
		{ spotId: "A-01", shortestMs: 300 },
		{ spotId: "A-02", shortestMs: 300 },
		{ spotId: "C-01", shortestMs: 300 },
		{ spotId: "D-01", shortestMs: 500 },
	]);
});

test("returns an empty array for non-array and empty inputs", () => {
	assert.deepStrictEqual(spotShortestSession([]), []);
	assert.deepStrictEqual(spotShortestSession(null), []);
	assert.deepStrictEqual(spotShortestSession(undefined), []);
	assert.deepStrictEqual(spotShortestSession({}), []);
	assert.deepStrictEqual(spotShortestSession("sessions"), []);
	assert.deepStrictEqual(spotShortestSession(123), []);
	assert.deepStrictEqual(spotShortestSession(true), []);
});

test("does not mutate the input array or session objects", () => {
	const first = { spotId: "B-01", startMs: 200, endMs: 700 };
	const second = { spotId: "A-01", startMs: 100, endMs: 300 };
	const sessions = [first, second];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	const result = spotShortestSession(sessions);

	assert.deepStrictEqual(result, [
		{ spotId: "A-01", shortestMs: 200 },
		{ spotId: "B-01", shortestMs: 500 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
	assert.strictEqual(sessions[0], first);
	assert.strictEqual(sessions[1], second);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		spotShortestSession([{ spotId: "A", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
		[],
	);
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
		spotShortestSession([{ spotId: "B", startMs: 0, endMs: 10 }, { spotId: "A", startMs: 0, endMs: 10 }, { spotId: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
