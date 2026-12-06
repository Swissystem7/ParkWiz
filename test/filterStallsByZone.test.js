const test = require("node:test");
const assert = require("node:assert/strict");
const { filterStallsByZone } = require("../src/lib/filterStallsByZone.js");

const stalls = [
	{ id: "A-01", zone: "A", color: "blue" },
	{ id: "B-02", zone: "B", color: "green" },
	{ id: "A-03", zone: "A", color: "red" },
	{ id: "C-01", zone: "C", color: "yellow" },
];

test("area A", () => {
	const r = filterStallsByZone(stalls, "A");
	assert.equal(r.length, 2);
	assert.ok(r.every((s) => s.id.startsWith("A")));
});
test("area B", () => assert.equal(filterStallsByZone(stalls, "b").length, 1));
test("english color", () =>
	assert.equal(filterStallsByZone(stalls, "blue").length, 1));
test("hebrew color", () =>
	assert.equal(filterStallsByZone(stalls, "ירוק").length, 1));
test("nonexistent", () =>
	assert.deepEqual(filterStallsByZone(stalls, "Z"), []));

test("invalid inputs", () => {
	assert.deepEqual(filterStallsByZone(null, "A"), []);
	assert.deepEqual(filterStallsByZone(stalls, ""), []);
	assert.deepEqual(filterStallsByZone([], "A"), []);
});

test("non-array stalls: string", () => {
	const r = filterStallsByZone("hello", "A");
	assert.deepEqual(r, []);
});

test("non-array stalls: number", () => {
	const r = filterStallsByZone(42, "A");
	assert.deepEqual(r, []);
});

test("non-array stalls: object", () => {
	const r = filterStallsByZone({ 0: 1 }, "A");
	assert.deepEqual(r, []);
});

test("non-array stalls: boolean", () => {
	const r = filterStallsByZone(true, "A");
	assert.deepEqual(r, []);
});

test("targetZone undefined", () => {
	const r = filterStallsByZone(
		[{ zone: "A", id: "A-01", color: "blue" }],
		undefined,
	);
	assert.deepEqual(r, []);
});

test("targetZone null", () => {
	const r = filterStallsByZone(
		[{ zone: "A", id: "A-01", color: "blue" }],
		null,
	);
	assert.deepEqual(r, []);
});

test("targetZone number", () => {
	const r = filterStallsByZone([{ zone: "A", id: "A-01", color: "blue" }], 42);
	assert.deepEqual(r, []);
});

test("stall is number", () => {
	const r = filterStallsByZone([42], "A");
	assert.deepEqual(r, []);
});

test("stall is string", () => {
	const r = filterStallsByZone(["hello"], "A");
	assert.deepEqual(r, []);
});

test("stall is array", () => {
	const r = filterStallsByZone([["A"]], "A");
	assert.deepEqual(r, []);
});

test("stall no zone property matches by id letter", () => {
	// stall has no zone, but has id starting with target letter
	const r = filterStallsByZone([{ id: "A-01", color: "blue" }], "A");
	// matches via idLetter === target
	assert.equal(r.length, 1);
	assert.ok(r.every((s) => s.id.startsWith("A")));
});

test("stall no id property matches by zone", () => {
	// stall has no id, but zone matches target
	const r = filterStallsByZone([{ zone: "A", color: "blue" }], "A");
	// matches via zoneTok === target
	assert.equal(r.length, 1);
	assert.ok(r.every((s) => s.zone === "A"));
});

test("stall no color property matches by zone", () => {
	// stall has no color, but zone matches target
	const r = filterStallsByZone([{ zone: "A", id: "A-01" }], "A");
	// matches via zoneTok === target
	assert.equal(r.length, 1);
	assert.ok(r.every((s) => s.zone === "A"));
});

test("match by id letter A", () => {
	const r = filterStallsByZone(
		[{ id: "A-01", zone: "C", color: "green" }],
		"A",
	);
	assert.equal(r.length, 1);
	assert.ok(r.every((s) => s.id.startsWith("A")));
});

test("match by id letter B", () => {
	const r = filterStallsByZone(
		[{ id: "B-02", zone: "C", color: "green" }],
		"B",
	);
	assert.equal(r.length, 1);
});

test("match by color yellow", () => {
	const r = filterStallsByZone(
		[{ zone: "A", id: "X-01", color: "yellow" }],
		"yellow",
	);
	assert.equal(r.length, 1);
});

test("empty string target", () => {
	const r = filterStallsByZone([{ zone: "A", id: "A-01", color: "blue" }], "");
	assert.deepEqual(r, []);
});

test("three stalls matching different criteria", () => {
	const stalls = [
		{ id: "A-01", zone: "A", color: "blue" },
		{ id: "B-02", zone: "X", color: "green" },
		{ id: "C-03", zone: "Y", color: "red" },
	];
	// Match by zone "A"
	const r1 = filterStallsByZone(stalls, "A");
	assert.equal(r1.length, 1);
	assert.ok(r1.every((s) => s.id === "A-01"));

	// Match by id letter "B"
	const r2 = filterStallsByZone(stalls, "B");
	assert.equal(r2.length, 1);
	assert.ok(r2.every((s) => s.id === "B-02"));

	// Match by color "green"
	const r3 = filterStallsByZone(stalls, "green");
	assert.equal(r3.length, 1);
	assert.ok(r3.every((s) => s.id === "B-02"));
});
