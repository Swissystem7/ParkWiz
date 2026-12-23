const test = require("node:test");
const assert = require("node:assert/strict");
const { spotEveningEntries } = require("../src/lib/spot-evening-entries");

test("counts evening and other entries per spot", () => {
	const sessions = [
		{ spotId: "A-1", startHour: 18 },
		{ spotId: "A-1", startHour: 19 },
		{ spotId: "A-1", startHour: 10 },
		{ spotId: "B-2", startHour: 20 },
		{ spotId: "B-2", startHour: 8 },
		{ spotId: "B-2", startHour: 9 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 2, other: 1 },
		{ spotId: "B-2", evening: 1, other: 2 },
	]);
});

test("treats hour 17 as evening and hour 16 as other", () => {
	const sessions = [
		{ spotId: "A-1", startHour: 17 },
		{ spotId: "A-1", startHour: 16 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 1 },
	]);
});

test("treats hour 21 as evening and hour 22 as other", () => {
	const sessions = [
		{ spotId: "A-1", startHour: 21 },
		{ spotId: "A-1", startHour: 22 },
		{ spotId: "A-1", startHour: 0 },
		{ spotId: "A-1", startHour: 23 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 3 },
	]);
});

test("ignores out of range hours", () => {
	const sessions = [
		{ spotId: "A-1", startHour: -1 },
		{ spotId: "A-1", startHour: 24 },
		{ spotId: "A-1", startHour: 100 },
		{ spotId: "B-2", startHour: 18 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "B-2", evening: 1, other: 0 },
	]);
});

test("ignores non-integer hours", () => {
	const sessions = [
		{ spotId: "A-1", startHour: 17.5 },
		{ spotId: "A-1", startHour: "18" },
		{ spotId: "A-1", startHour: Number.NaN },
		{ spotId: "A-1", startHour: null },
		{ spotId: "A-1", startHour: undefined },
		{ spotId: "A-1", startHour: 18 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("ignores sessions with missing or invalid spotId", () => {
	const sessions = [
		{ startHour: 18 },
		{ spotId: "", startHour: 18 },
		{ spotId: "   ", startHour: 18 },
		{ spotId: null, startHour: 18 },
		{ spotId: 42, startHour: 18 },
		{ spotId: "A-1", startHour: 18 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("sorts results by spotId ascending", () => {
	const sessions = [
		{ spotId: "C-3", startHour: 18 },
		{ spotId: "A-1", startHour: 10 },
		{ spotId: "B-2", startHour: 20 },
		{ spotId: "A-1", startHour: 19 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 1 },
		{ spotId: "B-2", evening: 1, other: 0 },
		{ spotId: "C-3", evening: 1, other: 0 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(spotEveningEntries([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(spotEveningEntries(null), []);
	assert.deepStrictEqual(spotEveningEntries(undefined), []);
	assert.deepStrictEqual(spotEveningEntries("sessions"), []);
	assert.deepStrictEqual(spotEveningEntries(42), []);
	assert.deepStrictEqual(spotEveningEntries({}), []);
	assert.deepStrictEqual(spotEveningEntries(true), []);
});

test("ignores non-object sessions", () => {
	const sessions = [
		null,
		undefined,
		"sessions",
		42,
		{ spotId: "A-1", startHour: 18 },
	];

	assert.deepStrictEqual(spotEveningEntries(sessions), [
		{ spotId: "A-1", evening: 1, other: 0 },
	]);
});

test("does not mutate inputs", () => {
	const sessions = [
		Object.freeze({ spotId: "B-2", startHour: 18 }),
		Object.freeze({ spotId: "A-1", startHour: 10 }),
		Object.freeze({ spotId: "B-2", startHour: 9 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((s) => ({ ...s }));

	const result = spotEveningEntries(sessions);

	assert.deepStrictEqual(result, [
		{ spotId: "A-1", evening: 0, other: 1 },
		{ spotId: "B-2", evening: 1, other: 1 },
	]);
	assert.deepStrictEqual(
		sessions.map((s) => ({ ...s })),
		snapshot,
	);
});
