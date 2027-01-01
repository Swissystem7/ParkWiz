const test = require("node:test");
const assert = require("node:assert/strict");

const { spotTotalDwell } = require("../src/lib/spot-total-dwell");

test("returns empty array for non‑array input", () => {
    assert.deepStrictEqual(spotTotalDwell(null), []);
    assert.deepStrictEqual(spotTotalDwell(undefined), []);
    assert.deepStrictEqual(spotTotalDwell({}), []);
});

test("ignores invalid sessions and computes totals per spot", () => {
    const sessions = [
        { spotId: "A1", startMs: 0, endMs: 1000 },
        { spotId: "A1", startMs: 2000, endMs: 3000 },
        { spotId: "B2", startMs: 500, endMs: 1500 },
        { spotId: "", startMs: 0, endMs: 100 },          // invalid spotId
        { spotId: "C3", startMs: 0, endMs: -100 },       // end before start
        { spotId: "D4", startMs: "not a number", endMs: 1000 }, // invalid start
        { spotId: "E5", startMs: 0, endMs: 0 },          // zero‑length session
    ];
    const result = spotTotalDwell(sessions);
    assert.deepStrictEqual(result, [
        { spotId: "A1", totalMs: 2000 },
        { spotId: "B2", totalMs: 1000 },
        { spotId: "E5", totalMs: 0 },
    ]);
});

test("sorting: descending totalMs then ascending spotId on ties", () => {
    const sessions = [
        { spotId: "Z9", startMs: 0, endMs: 500 },
        { spotId: "A1", startMs: 0, endMs: 500 },
        { spotId: "M5", startMs: 0, endMs: 1000 },
    ];
    const result = spotTotalDwell(sessions);
    assert.deepStrictEqual(result, [
        { spotId: "M5", totalMs: 1000 },
        { spotId: "A1", totalMs: 500 },
        { spotId: "Z9", totalMs: 500 },
    ]);
});

test("does not mutate the input array", () => {
    const sessions = [
        { spotId: "X1", startMs: 0, endMs: 100 },
        { spotId: "X1", startMs: 200, endMs: 300 },
    ];
    const copy = JSON.parse(JSON.stringify(sessions));
    spotTotalDwell(sessions);
    assert.deepStrictEqual(sessions, copy);
});

test("single valid session", () => {
    const sessions = [{ spotId: "S1", startMs: 10, endMs: 20 }];
    assert.deepStrictEqual(spotTotalDwell(sessions), [
        { spotId: "S1", totalMs: 10 },
    ]);
});

test("zero‑length session contributes zero but is kept", () => {
    const sessions = [{ spotId: "Z0", startMs: 100, endMs: 100 }];
    assert.deepStrictEqual(spotTotalDwell(sessions), [
        { spotId: "Z0", totalMs: 0 },
    ]);
});
