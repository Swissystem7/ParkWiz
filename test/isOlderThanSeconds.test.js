const test = require("node:test");
const assert = require("node:assert/strict");
const isOlderThanSeconds = require("../src/lib/isOlderThanSeconds");

const now = 1_700_000_000_000;

test("a timestamp 10 seconds old is fresh within a 60-second limit", () => {
	assert.equal(isOlderThanSeconds(now - 10_000, 60, now), false);
});

test("a timestamp 61 seconds old is stale with a 60-second limit", () => {
	assert.equal(isOlderThanSeconds(now - 61_000, 60, now), true);
});

test("a timestamp exactly at the age limit is fresh", () => {
	assert.equal(isOlderThanSeconds(now - 60_000, 60, now), false);
});

test("a future timestamp is stale", () => {
	assert.equal(isOlderThanSeconds(now + 1, 60, now), true);
});

test("missing and invalid timestamps are stale", () => {
	for (const ts of [null, undefined, NaN, "abc", "1700000000000"]) {
		assert.equal(isOlderThanSeconds(ts, 60, now), true);
	}
});

test("zero, negative, and non-finite age limits are stale", () => {
	for (const maxAgeSec of [0, -1, NaN]) {
		assert.equal(isOlderThanSeconds(now - 1_000, maxAgeSec, now), true);
	}
});

test("the default now value uses Date.now()", () => {
	assert.equal(isOlderThanSeconds(Date.now() - 1_000, 60), false);
});

test("a timestamp 59,999 milliseconds old is fresh", () => {
	assert.equal(isOlderThanSeconds(now - 59_999, 60, now), false);
});

test("a timestamp 60,000 milliseconds old is fresh", () => {
	assert.equal(isOlderThanSeconds(now - 60_000, 60, now), false);
});

test("a timestamp 60,001 milliseconds old is stale", () => {
	assert.equal(isOlderThanSeconds(now - 60_001, 60, now), true);
});

test("a timestamp equal to now is fresh", () => {
	assert.equal(isOlderThanSeconds(now, 60, now), false);
});

test("an undefined timestamp is stale", () => {
	assert.equal(isOlderThanSeconds(undefined, 60, now), true);
});

test("a null timestamp is stale", () => {
	assert.equal(isOlderThanSeconds(null, 60, now), true);
});

test("a NaN timestamp is stale", () => {
	assert.equal(isOlderThanSeconds(Number.NaN, 60, now), true);
});

test("a string timestamp is stale", () => {
	assert.equal(isOlderThanSeconds("1700000000000", 60, now), true);
});
