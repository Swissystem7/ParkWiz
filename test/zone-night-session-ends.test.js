const test = require("node:test");
const assert = require("node:assert/strict");
const {
	zoneNightSessionEnds,
} = require("../src/lib/zone-night-session-ends");

test("counts night and other session ends per zone", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: "A", endHour: 22 },
			{ zone: "A", endHour: 21 },
			{ zone: "A", endHour: 10 },
			{ zone: "B", endHour: 23 },
			{ zone: "B", endHour: 0 },
			{ zone: "B", endHour: 9 },
		]),
		[
			{ zone: "A", night: 2, other: 1 },
			{ zone: "B", night: 1, other: 2 },
		],
	);
});

test("treats 21 and 23 as night and 20 as other", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: "A", endHour: 21 },
			{ zone: "A", endHour: 23 },
			{ zone: "A", endHour: 20 },
		]),
		[{ zone: "A", night: 2, other: 1 }],
	);
});

test("ignores endHour 24 and other out of range hours", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: "A", endHour: 24 },
			{ zone: "A", endHour: 25 },
			{ zone: "A", endHour: -1 },
			{ zone: "A", endHour: 22 },
		]),
		[{ zone: "A", night: 1, other: 0 }],
	);
});

test("ignores non-integer hours", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: "A", endHour: 21.5 },
			{ zone: "A", endHour: "22" },
			{ zone: "A", endHour: NaN },
			{ zone: "A", endHour: null },
			{ zone: "A", endHour: 22 },
		]),
		[{ zone: "A", night: 1, other: 0 }],
	);
});

test("ignores missing or blank zones and non-object entries", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ endHour: 22 },
			{ zone: "", endHour: 22 },
			{ zone: "   ", endHour: 22 },
			{ zone: null, endHour: 22 },
			{ zone: true, endHour: 22 },
			null,
			"session",
			42,
			{ zone: "A", endHour: 22 },
		]),
		[{ zone: "A", night: 1, other: 0 }],
	);
});

test("normalises numeric zones with String", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: 2, endHour: 22 },
			{ zone: "2", endHour: 8 },
			{ zone: 10, endHour: 12 },
		]),
		[
			{ zone: "10", night: 0, other: 1 },
			{ zone: "2", night: 1, other: 1 },
		],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneNightSessionEnds([
			{ zone: "C", endHour: 22 },
			{ zone: "A", endHour: 9 },
			{ zone: "B", endHour: 21 },
		]),
		[
			{ zone: "A", night: 0, other: 1 },
			{ zone: "B", night: 1, other: 0 },
			{ zone: "C", night: 1, other: 0 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(zoneNightSessionEnds([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(zoneNightSessionEnds(null), []);
	assert.deepStrictEqual(zoneNightSessionEnds(undefined), []);
	assert.deepStrictEqual(zoneNightSessionEnds("sessions"), []);
	assert.deepStrictEqual(zoneNightSessionEnds({}), []);
	assert.deepStrictEqual(zoneNightSessionEnds(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ zone: "B", endHour: 22 },
		{ zone: "A", endHour: 9 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneNightSessionEnds(sessions);

	assert.deepStrictEqual(sessions, original);
});
