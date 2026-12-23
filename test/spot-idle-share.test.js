const test = require("node:test");
const assert = require("node:assert/strict");
const { spotIdleShare } = require("../src/lib/spot-idle-share");

const FROM = 0;
const TO = 10000; // 10 seconds window

test("computes correct idle share for partial busy time", () => {
	const sessions = [
		{ spotId: "A-1", startMs: 2000, endMs: 4000 }, // 2000ms busy
	];
	const spotIds = ["A-1"];
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result.length, 1);
	assert.equal(result[0].spotId, "A-1");
	assert.equal(result[0].busyMs, 2000);
	assert.equal(result[0].idleShare, 0.8); // 1 - 2000/10000 = 0.8
});

test("clips sessions extending outside the window [fromMs, toMs]", () => {
	const sessions = [
		{ spotId: "A-1", startMs: -2000, endMs: 3000 }, // overlaps from -2000 to 3000 -> clipped to [0, 3000] = 3000ms
		{ spotId: "B-1", startMs: 7000, endMs: 12000 }, // overlaps from 7000 to 12000 -> clipped to [7000, 10000] = 3000ms
	];
	const spotIds = ["A-1", "B-1"];
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result.length, 2);
	const rA = result.find((r) => r.spotId === "A-1");
	const rB = result.find((r) => r.spotId === "B-1");
	assert.equal(rA.busyMs, 3000);
	assert.equal(rA.idleShare, 0.7);
	assert.equal(rB.busyMs, 3000);
	assert.equal(rB.idleShare, 0.7);
});

test("fully busy spot gives idleShare of 0", () => {
	const sessions = [
		{ spotId: "A-1", startMs: 0, endMs: 10000 },
	];
	const spotIds = ["A-1"];
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result[0].busyMs, 10000);
	assert.equal(result[0].idleShare, 0);
});

test("unused spot gives idleShare of 1", () => {
	const sessions = [];
	const spotIds = ["A-1"];
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result.length, 1);
	assert.equal(result[0].spotId, "A-1");
	assert.equal(result[0].busyMs, 0);
	assert.equal(result[0].idleShare, 1);
});

test("sorts results by idleShare descending then spotId ascending", () => {
	const sessions = [
		{ spotId: "C-1", startMs: 1000, endMs: 3000 }, // busy 2000 -> idleShare 0.8
		{ spotId: "A-1", startMs: 1000, endMs: 5000 }, // busy 4000 -> idleShare 0.6
		{ spotId: "B-1", startMs: 1000, endMs: 5000 }, // busy 4000 -> idleShare 0.6
	];
	const spotIds = ["A-1", "B-1", "C-1", "D-1"]; // D-1 has idleShare 1.0
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result[0].spotId, "D-1"); // idleShare 1.0
	assert.equal(result[1].spotId, "C-1"); // idleShare 0.8
	assert.equal(result[2].spotId, "A-1"); // idleShare 0.6 (spotId 'A-1' < 'B-1')
	assert.equal(result[3].spotId, "B-1"); // idleShare 0.6
});

test("handles duplicate spotIds in spotIds array by returning unique entries", () => {
	const sessions = [
		{ spotId: "A-1", startMs: 1000, endMs: 2000 },
	];
	const spotIds = ["A-1", "A-1", "B-1", "B-1"];
	const result = spotIdleShare(sessions, spotIds, FROM, TO);
	assert.equal(result.length, 2);
	assert.deepEqual(result.map((r) => r.spotId).sort(), ["A-1", "B-1"]);
});

test("returns empty array for invalid range (toMs <= fromMs) or non-array inputs", () => {
	const sessions = [];
	const spotIds = ["A-1"];
	assert.deepEqual(spotIdleShare(sessions, spotIds, 10000, 10000), []);
	assert.deepEqual(spotIdleShare(sessions, spotIds, 10000, 5000), []);
	assert.deepEqual(spotIdleShare(null, spotIds, FROM, TO), []);
	assert.deepEqual(spotIdleShare(sessions, null, FROM, TO), []);
	assert.deepEqual(spotIdleShare(sessions, spotIds, "0", TO), []);
	assert.deepEqual(spotIdleShare(sessions, spotIds, FROM, NaN), []);
});

test("does not mutate input sessions or spotIds arrays", () => {
	const sessions = [{ spotId: "A-1", startMs: 0, endMs: 5000 }];
	const spotIds = ["A-1", "B-1"];
	const sessionsCopy = JSON.parse(JSON.stringify(sessions));
	const spotIdsCopy = [...spotIds];

	spotIdleShare(sessions, spotIds, FROM, TO);

	assert.deepEqual(sessions, sessionsCopy);
	assert.deepEqual(spotIds, spotIdsCopy);
});

test("malformed sessions, unknown spots and bad times are ignored", () => {
	const clean = spotIdleShare([], ["A"], 0, 1000);
	const noisy = spotIdleShare(
		[
			null,
			"s",
			{ spotId: "Z", startMs: 0, endMs: 500 },
			{ spotId: "A", startMs: "0", endMs: 500 },
			{ spotId: "A", startMs: 0, endMs: Number.NaN },
		],
		["A"],
		0,
		1000,
	);
	assert.deepEqual(noisy, clean);
});
