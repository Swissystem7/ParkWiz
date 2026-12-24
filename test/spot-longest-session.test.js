const test = require("node:test");
const assert = require("node:assert/strict");
const { spotLongestSession } = require("../src/lib/spot-longest-session");

test("finds the longest completed session per spot", () => {
	const sessions = [
		{ spotId: "A1", startMs: 1000, endMs: 2500 },
		{ spotId: "A1", startMs: 3000, endMs: 9000 },
		{ spotId: "A1", startMs: 10000, endMs: 12000 },
		{ spotId: "B2", startMs: 500, endMs: 4500 },
		{ spotId: "B2", startMs: 5000, endMs: 7000 },
	];

	assert.deepStrictEqual(spotLongestSession(sessions), [
		{ spotId: "A1", longestMs: 6000 },
		{ spotId: "B2", longestMs: 4000 },
	]);
});

test("handles a single valid session", () => {
	assert.deepStrictEqual(
		spotLongestSession([{ spotId: "S1", startMs: 100, endMs: 850 }]),
		[{ spotId: "S1", longestMs: 750 }],
	);
});

test("includes zero-length sessions where endMs equals startMs", () => {
	assert.deepStrictEqual(
		spotLongestSession([
			{ spotId: "Z1", startMs: 5000, endMs: 5000 },
			{ spotId: "Z2", startMs: 0, endMs: 0 },
		]),
		[
			{ spotId: "Z1", longestMs: 0 },
			{ spotId: "Z2", longestMs: 0 },
		],
	);
});

test("ignores sessions where endMs is before startMs", () => {
	const sessions = [
		{ spotId: "A1", startMs: 5000, endMs: 4000 },
		{ spotId: "A1", startMs: 1000, endMs: 2000 },
		{ spotId: "B1", startMs: 9000, endMs: 1000 },
	];

	assert.deepStrictEqual(spotLongestSession(sessions), [
		{ spotId: "A1", longestMs: 1000 },
	]);
});

test("ignores sessions with missing, empty, or non-string spotId", () => {
	const sessions = [
		{ startMs: 0, endMs: 5000 },
		{ spotId: "", startMs: 0, endMs: 5000 },
		{ spotId: "   ", startMs: 0, endMs: 5000 },
		{ spotId: null, startMs: 0, endMs: 5000 },
		{ spotId: 42, startMs: 0, endMs: 5000 },
		{ spotId: "C3", startMs: 100, endMs: 600 },
	];

	assert.deepStrictEqual(spotLongestSession(sessions), [
		{ spotId: "C3", longestMs: 500 },
	]);
});

test("ignores null, non-object, and non-finite timestamp sessions", () => {
	const sessions = [
		null,
		undefined,
		"A1",
		123,
		{ spotId: "A1", startMs: Number.NaN, endMs: 1000 },
		{ spotId: "A1", startMs: 0, endMs: Number.POSITIVE_INFINITY },
		{ spotId: "A1", startMs: "0", endMs: "1000" },
		{ spotId: "A1", startMs: 0, endMs: null },
		{ spotId: "D4", startMs: 200, endMs: 1200 },
	];

	assert.deepStrictEqual(spotLongestSession(sessions), [
		{ spotId: "D4", longestMs: 1000 },
	]);
});

test("sorts by longestMs descending and ties by spotId ascending", () => {
	const sessions = [
		{ spotId: "B2", startMs: 0, endMs: 3000 },
		{ spotId: "A1", startMs: 0, endMs: 3000 },
		{ spotId: "C3", startMs: 0, endMs: 5000 },
		{ spotId: "A2", startMs: 0, endMs: 3000 },
		{ spotId: "D4", startMs: 0, endMs: 1000 },
	];

	assert.deepStrictEqual(spotLongestSession(sessions), [
		{ spotId: "C3", longestMs: 5000 },
		{ spotId: "A1", longestMs: 3000 },
		{ spotId: "A2", longestMs: 3000 },
		{ spotId: "B2", longestMs: 3000 },
		{ spotId: "D4", longestMs: 1000 },
	]);
});

test("returns empty array for empty or non-array inputs", () => {
	assert.deepStrictEqual(spotLongestSession([]), []);
	assert.deepStrictEqual(spotLongestSession(null), []);
	assert.deepStrictEqual(spotLongestSession(undefined), []);
	assert.deepStrictEqual(spotLongestSession("sessions"), []);
	assert.deepStrictEqual(spotLongestSession(123), []);
	assert.deepStrictEqual(
		spotLongestSession({ spotId: "A1", startMs: 0, endMs: 10 }),
		[],
	);
});

test("does not mutate the input array or session objects", () => {
	const sessions = [
		{ spotId: "B1", startMs: 100, endMs: 500 },
		{ spotId: "A1", startMs: 200, endMs: 900 },
		{ spotId: "B1", startMs: 1000, endMs: 2500 },
	];
	const snapshot = JSON.parse(JSON.stringify(sessions));

	spotLongestSession(sessions);

	assert.deepStrictEqual(sessions, snapshot);
});

test("sessions whose length overflows are skipped", () => {
	assert.deepEqual(
		spotLongestSession([{ spotId: "A", startMs: -Number.MAX_VALUE, endMs: Number.MAX_VALUE }]),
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
		spotLongestSession([{ spotId: "B", startMs: 0, endMs: 10 }, { spotId: "A", startMs: 0, endMs: 10 }, { spotId: "C", startMs: 0, endMs: 10 }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(checks.length > 0);
	for (const [got, want] of checks) assert.ok(got === want, "comparator sign mismatch");
});
