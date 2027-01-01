const test = require("node:test");
const assert = require("node:assert/strict");
const { levelArrivalCounts } = require("../src/lib/level-arrival-counts");

test("counts occupied arrivals per level", () => {
	const events = [
		{ level: "L1", state: "occupied" },
		{ level: "L2", state: "occupied" },
		{ level: "L1", state: "occupied" },
		{ level: "L1", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "L1", arrivals: 3 },
		{ level: "L2", arrivals: 1 },
	]);
});

test("normalises finite numeric levels with String and merges with matching strings", () => {
	const events = [
		{ level: 0, state: "occupied" },
		{ level: -1, state: "occupied" },
		{ level: 1, state: "occupied" },
		{ level: "1", state: "occupied" },
		{ level: 2, state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "1", arrivals: 2 },
		{ level: "-1", arrivals: 1 },
		{ level: "0", arrivals: 1 },
		{ level: "2", arrivals: 1 },
	]);
});

test("ignores free events and other non-occupied states", () => {
	const events = [
		{ level: "L1", state: "free" },
		{ level: "L1", state: "vacant" },
		{ level: "L1", state: "" },
		{ level: "L1", state: null },
		{ level: "L1" },
		{ level: "L2", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "L2", arrivals: 1 },
	]);
});

test("ignores missing, empty, whitespace, non-finite, and non-primitive levels", () => {
	const events = [
		{ state: "occupied" },
		{ level: undefined, state: "occupied" },
		{ level: null, state: "occupied" },
		{ level: "", state: "occupied" },
		{ level: "   ", state: "occupied" },
		{ level: Number.NaN, state: "occupied" },
		{ level: Number.POSITIVE_INFINITY, state: "occupied" },
		{ level: Number.NEGATIVE_INFINITY, state: "occupied" },
		{ level: true, state: "occupied" },
		{ level: {}, state: "occupied" },
		{ level: ["L1"], state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), []);
});

test("orders results by arrivals descending", () => {
	const events = [
		{ level: "L1", state: "occupied" },
		{ level: "L3", state: "occupied" },
		{ level: "L3", state: "occupied" },
		{ level: "L3", state: "occupied" },
		{ level: "L2", state: "occupied" },
		{ level: "L2", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "L3", arrivals: 3 },
		{ level: "L2", arrivals: 2 },
		{ level: "L1", arrivals: 1 },
	]);
});

test("breaks ties by level ascending", () => {
	const events = [
		{ level: "P3", state: "occupied" },
		{ level: "P1", state: "occupied" },
		{ level: "P2", state: "occupied" },
		{ level: "P2", state: "occupied" },
		{ level: "P1", state: "occupied" },
		{ level: "P3", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "P1", arrivals: 2 },
		{ level: "P2", arrivals: 2 },
		{ level: "P3", arrivals: 2 },
	]);
});

test("returns an empty array for non-array inputs and empty arrays", () => {
	assert.deepStrictEqual(levelArrivalCounts([]), []);
	assert.deepStrictEqual(levelArrivalCounts(null), []);
	assert.deepStrictEqual(levelArrivalCounts(undefined), []);
	assert.deepStrictEqual(levelArrivalCounts({}), []);
	assert.deepStrictEqual(levelArrivalCounts("L1"), []);
	assert.deepStrictEqual(levelArrivalCounts(42), []);
});

test("does not mutate the input array or event objects", () => {
	const events = [
		{ level: "B", state: "occupied" },
		{ level: 1, state: "occupied" },
		{ level: "A", state: "free" },
	];
	const snapshot = JSON.parse(JSON.stringify(events));

	const result = levelArrivalCounts(events);

	assert.deepStrictEqual(events, snapshot);
	assert.deepStrictEqual(result, [
		{ level: "1", arrivals: 1 },
		{ level: "B", arrivals: 1 },
	]);
});

test("ignores non-object entries in the events array", () => {
	const events = [
		null,
		undefined,
		"occupied",
		123,
		{ level: "B1", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "B1", arrivals: 1 },
	]);
});

test("handles Object.prototype property names safely as levels", () => {
	const events = [
		{ level: "constructor", state: "occupied" },
		{ level: "toString", state: "occupied" },
		{ level: "constructor", state: "occupied" },
	];

	assert.deepStrictEqual(levelArrivalCounts(events), [
		{ level: "constructor", arrivals: 2 },
		{ level: "toString", arrivals: 1 },
	]);
});

test("sort comparator treats an entry as equal to itself", () => {
	const originalSort = Array.prototype.sort;
	const selfCompare = [];
	Array.prototype.sort = function (compare) {
		if (typeof compare === "function" && this.length > 0) {
			selfCompare.push(compare(this[0], this[0]));
		}
		return originalSort.call(this, compare);
	};
	try {
		levelArrivalCounts([{ level: "1", state: "occupied" }]);
	} finally {
		Array.prototype.sort = originalSort;
	}
	assert.ok(selfCompare.length > 0);
	assert.ok(selfCompare.every((v) => v === 0));
});
