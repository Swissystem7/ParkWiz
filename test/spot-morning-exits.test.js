const test = require("node:test");
const assert = require("node:assert/strict");
const { spotMorningExits } = require("../src/lib/spot-morning-exits");

test("counts morning and other exits per spot", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: "A1", endHour: 7 },
			{ spot: "A1", endHour: 9 },
			{ spot: "A1", endHour: 15 },
			{ spot: "B2", endHour: 8 },
			{ spot: "B2", endHour: 20 },
			{ spot: "B2", endHour: 23 },
		]),
		[
			{ spot: "A1", morning: 2, other: 1 },
			{ spot: "B2", morning: 1, other: 2 },
		],
	);
});

test("treats hours 6 and 11 as morning and 5 and 12 as other", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: "A1", endHour: 6 },
			{ spot: "A1", endHour: 11 },
			{ spot: "A1", endHour: 5 },
			{ spot: "A1", endHour: 12 },
		]),
		[{ spot: "A1", morning: 2, other: 2 }],
	);
});

test("ignores out of range hours", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: "A1", endHour: -1 },
			{ spot: "A1", endHour: 24 },
			{ spot: "A1", endHour: 8 },
		]),
		[{ spot: "A1", morning: 1, other: 0 }],
	);
});

test("ignores non-integer hours", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: "A1", endHour: 7.5 },
			{ spot: "A1", endHour: "8" },
			{ spot: "A1", endHour: Number.NaN },
			{ spot: "A1", endHour: 8 },
		]),
		[{ spot: "A1", morning: 1, other: 0 }],
	);
});

test("ignores sessions with a missing or invalid spot", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ endHour: 8 },
			{ spot: "", endHour: 8 },
			{ spot: null, endHour: 8 },
			{ spot: Number.NaN, endHour: 8 },
			{ spot: "A1", endHour: 8 },
		]),
		[{ spot: "A1", morning: 1, other: 0 }],
	);
});

test("normalises numeric spots with String", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: 2, endHour: 8 },
			{ spot: "2", endHour: 14 },
			{ spot: 10, endHour: 0 },
		]),
		[
			{ spot: "10", morning: 0, other: 1 },
			{ spot: "2", morning: 1, other: 1 },
		],
	);
});

test("sorts results by spot ascending", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			{ spot: "C3", endHour: 8 },
			{ spot: "A1", endHour: 18 },
			{ spot: "B2", endHour: 10 },
		]),
		[
			{ spot: "A1", morning: 0, other: 1 },
			{ spot: "B2", morning: 1, other: 0 },
			{ spot: "C3", morning: 1, other: 0 },
		],
	);
});

test("returns an empty array for empty input", () => {
	assert.deepStrictEqual(spotMorningExits([]), []);
});

test("returns an empty array for non-array input", () => {
	assert.deepStrictEqual(spotMorningExits(null), []);
	assert.deepStrictEqual(spotMorningExits("sessions"), []);
	assert.deepStrictEqual(spotMorningExits({}), []);
	assert.deepStrictEqual(spotMorningExits(undefined), []);
});

test("does not mutate the input", () => {
	const sessions = [
		{ spot: "B2", endHour: 8 },
		{ spot: "A1", endHour: 18 },
	];
	const original = JSON.parse(JSON.stringify(sessions));

	spotMorningExits(sessions);

	assert.deepStrictEqual(sessions, original);
});


test("non-object session entries are ignored", () => {
	assert.deepStrictEqual(
		spotMorningExits([
			null,
			undefined,
			"A1",
			8,
			true,
			{ spot: "A1", endHour: 8 },
			{ spot: "A1", endHour: 15 },
		]),
		[{ spot: "A1", morning: 1, other: 1 }],
	);
});
