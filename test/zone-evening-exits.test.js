const test = require("node:test");
const assert = require("node:assert/strict");
const { zoneEveningExits } = require("../src/lib/zone-evening-exits");

test("counts evening and other exits per zone", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "A", endHour: 18 },
			{ zone: "A", endHour: 10 },
			{ zone: "A", endHour: 20 },
			{ zone: "B", endHour: 9 },
			{ zone: "B", endHour: 21 },
		]),
		[
			{ zone: "A", evening: 2, other: 1 },
			{ zone: "B", evening: 1, other: 1 },
		],
	);
});

test("treats 17 and 21 as evening and 16 and 22 as other", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "A", endHour: 17 },
			{ zone: "A", endHour: 21 },
			{ zone: "A", endHour: 16 },
			{ zone: "A", endHour: 22 },
		]),
		[{ zone: "A", evening: 2, other: 2 }],
	);
});

test("counts boundary hours for separate zones", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "B", endHour: 17 },
			{ zone: "A", endHour: 16 },
			{ zone: "B", endHour: 22 },
			{ zone: "A", endHour: 21 },
		]),
		[
			{ zone: "A", evening: 1, other: 1 },
			{ zone: "B", evening: 1, other: 1 },
		],
	);
});

test("ignores out of range hours", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "A", endHour: -1 },
			{ zone: "A", endHour: 24 },
			{ zone: "A", endHour: 100 },
			{ zone: "A", endHour: 18 },
		]),
		[{ zone: "A", evening: 1, other: 0 }],
	);
});

test("ignores non-integer hours", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "A", endHour: 17.5 },
			{ zone: "A", endHour: "18" },
			{ zone: "A", endHour: NaN },
			{ zone: "A", endHour: null },
			{ zone: "A", endHour: 19 },
		]),
		[{ zone: "A", evening: 1, other: 0 }],
	);
});

test("ignores missing or empty zone", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ endHour: 18 },
			{ zone: "", endHour: 18 },
			{ zone: "   ", endHour: 18 },
			{ zone: 42, endHour: 18 },
			{ zone: "A", endHour: 18 },
		]),
		[{ zone: "A", evening: 1, other: 0 }],
	);
});

test("ignores invalid sessions", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			null,
			undefined,
			1,
			"session",
			{ zone: "A", endHour: 12 },
		]),
		[{ zone: "A", evening: 0, other: 1 }],
	);
});

test("sorts results by zone ascending", () => {
	assert.deepStrictEqual(
		zoneEveningExits([
			{ zone: "C", endHour: 18 },
			{ zone: "A", endHour: 8 },
			{ zone: "B", endHour: 20 },
			{ zone: "A", endHour: 19 },
		]),
		[
			{ zone: "A", evening: 1, other: 1 },
			{ zone: "B", evening: 1, other: 0 },
			{ zone: "C", evening: 1, other: 0 },
		],
	);
});

test("returns empty array for empty input", () => {
	assert.deepStrictEqual(zoneEveningExits([]), []);
});

test("returns empty array for non-array input", () => {
	assert.deepStrictEqual(zoneEveningExits(null), []);
	assert.deepStrictEqual(zoneEveningExits(undefined), []);
	assert.deepStrictEqual(zoneEveningExits("sessions"), []);
	assert.deepStrictEqual(zoneEveningExits({}), []);
	assert.deepStrictEqual(zoneEveningExits(42), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ zone: "B", endHour: 18 },
		{ zone: "A", endHour: 10 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	zoneEveningExits(sessions);

	assert.deepStrictEqual(sessions, original);
});
