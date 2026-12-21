const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneMorningSessionStarts,
} = require("../src/lib/zone-morning-session-starts");

test("counts morning session starts per zone", () => {
	const sessions = [
		{ zone: "A", startHour: 7, durationMinutes: 30 },
		{ zone: "B", startHour: 8, durationMinutes: 45 },
		{ zone: "A", startHour: 9, durationMinutes: 20 },
		{ zone: "A", startHour: 15, durationMinutes: 60 },
		{ zone: "B", startHour: 3, durationMinutes: 10 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 50 },
		{ zone: "B", starts: 1, totalMinutes: 45 },
	]);
});

test("sums durations for morning starts per zone", () => {
	const sessions = [
		{ zone: "North", startHour: 6, durationMinutes: 15.5 },
		{ zone: "North", startHour: 10, durationMinutes: 24.5 },
		{ zone: "North", startHour: 11, durationMinutes: 0 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "North", starts: 3, totalMinutes: 40 },
	]);
});

test("includes hour 6 and 11 but excludes hours 5 and 12", () => {
	const sessions = [
		{ zone: "A", startHour: 5, durationMinutes: 10 },
		{ zone: "A", startHour: 6, durationMinutes: 10 },
		{ zone: "A", startHour: 11, durationMinutes: 10 },
		{ zone: "A", startHour: 12, durationMinutes: 10 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 2, totalMinutes: 20 },
	]);
});

test("ignores sessions with negative duration", () => {
	const sessions = [
		{ zone: "A", startHour: 7, durationMinutes: -5 },
		{ zone: "A", startHour: 7, durationMinutes: 30 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("ignores sessions with non-integer start hour", () => {
	const sessions = [
		{ zone: "A", startHour: 7.5, durationMinutes: 30 },
		{ zone: "A", startHour: "7", durationMinutes: 30 },
		{ zone: "A", startHour: Number.NaN, durationMinutes: 30 },
		{ zone: "A", startHour: 8, durationMinutes: 30 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("ignores sessions with missing or invalid zone", () => {
	const sessions = [
		{ startHour: 7, durationMinutes: 30 },
		{ zone: "", startHour: 7, durationMinutes: 30 },
		{ zone: "   ", startHour: 7, durationMinutes: 30 },
		{ zone: null, startHour: 7, durationMinutes: 30 },
		{ zone: 42, startHour: 7, durationMinutes: 30 },
		null,
		"session",
		{ zone: "B", startHour: 7, durationMinutes: 30 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "B", starts: 1, totalMinutes: 30 },
	]);
});

test("ignores out-of-range hours and invalid durations", () => {
	const sessions = [
		{ zone: "A", startHour: -1, durationMinutes: 30 },
		{ zone: "A", startHour: 24, durationMinutes: 30 },
		{ zone: "A", startHour: 7, durationMinutes: Number.NaN },
		{ zone: "A", startHour: 7, durationMinutes: Number.POSITIVE_INFINITY },
		{ zone: "A", startHour: 7, durationMinutes: "30" },
		{ zone: "A", startHour: 7, durationMinutes: 30 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 30 },
	]);
});

test("sorts results by zone ascending", () => {
	const sessions = [
		{ zone: "C", startHour: 7, durationMinutes: 10 },
		{ zone: "A", startHour: 7, durationMinutes: 10 },
		{ zone: "B", startHour: 7, durationMinutes: 10 },
	];

	assert.deepStrictEqual(zoneMorningSessionStarts(sessions), [
		{ zone: "A", starts: 1, totalMinutes: 10 },
		{ zone: "B", starts: 1, totalMinutes: 10 },
		{ zone: "C", starts: 1, totalMinutes: 10 },
	]);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneMorningSessionStarts([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneMorningSessionStarts(null), []);
	assert.deepStrictEqual(zoneMorningSessionStarts(undefined), []);
	assert.deepStrictEqual(zoneMorningSessionStarts("A"), []);
	assert.deepStrictEqual(zoneMorningSessionStarts(123), []);
	assert.deepStrictEqual(
		zoneMorningSessionStarts({
			zone: "A",
			startHour: 7,
			durationMinutes: 30,
		}),
		[],
	);
	assert.deepStrictEqual(zoneMorningSessionStarts(true), []);
});

test("does not mutate input array or session objects", () => {
	const sessions = [
		Object.freeze({ zone: "B", startHour: 7, durationMinutes: 30 }),
		Object.freeze({ zone: "A", startHour: 8, durationMinutes: 45 }),
		Object.freeze({ zone: "B", startHour: 20, durationMinutes: 60 }),
	];
	Object.freeze(sessions);
	const snapshot = sessions.map((session) => ({ ...session }));

	const result = zoneMorningSessionStarts(sessions);

	assert.deepStrictEqual(result, [
		{ zone: "A", starts: 1, totalMinutes: 45 },
		{ zone: "B", starts: 1, totalMinutes: 30 },
	]);
	assert.deepStrictEqual(sessions, snapshot);
});
