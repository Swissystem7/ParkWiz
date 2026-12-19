const test = require("node:test")
const assert = require("node:assert/strict")
const {
    validateReservation,
    overlaps,
    findConflicts,
    canReserve,
} = require("../src/lib/reservation-conflicts")

test("validateReservation accepts valid input and normalizes spotId", () => {
    const raw = { id: "r1", spotId: "a1", start: 1000, end: 2000 }
    const result = validateReservation(raw)
    assert.equal(result.valid, true)
    assert.deepEqual(result.reservation, {
        id: "r1",
        spotId: "A-01",
        start: 1000,
        end: 2000,
    })
})

test("validateReservation rejects end before start", () => {
    const raw = { id: "r2", spotId: "B-02", start: 3000, end: 2000 }
    const result = validateReservation(raw)
    assert.equal(result.valid, false)
    assert.ok(result.errors.includes("end must be after start"))
})

test("validateReservation rejects missing spotId", () => {
    const raw = { id: "r3", start: 1000, end: 2000 }
    const result = validateReservation(raw)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(e => e.includes("spotId")))
})

test("overlaps detects true overlap", () => {
    const a = { id: "a", spotId: "A-01", start: 1000, end: 2000 }
    const b = { id: "b", spotId: "A-01", start: 1500, end: 2500 }
    assert.equal(overlaps(a, b), true)
})

test("overlaps does not count touching edges as overlap", () => {
    const a = { id: "a", spotId: "A-01", start: 1000, end: 2000 }
    const b = { id: "b", spotId: "A-01", start: 2000, end: 3000 }
    assert.equal(overlaps(a, b), false)
})

test("overlaps false for different spots", () => {
    const a = { id: "a", spotId: "A-01", start: 1000, end: 2000 }
    const b = { id: "b", spotId: "B-01", start: 1500, end: 2500 }
    assert.equal(overlaps(a, b), false)
})

test("findConflicts returns deterministic ordered pairs", () => {
    const reservations = [
        { id: "c", spotId: "A-01", start: 1000, end: 2000 },
        { id: "a", spotId: "A-01", start: 1500, end: 2500 },
        { id: "b", spotId: "A-01", start: 1800, end: 1900 },
    ]
    const { conflicts, invalid } = findConflicts(reservations)
    assert.deepEqual(conflicts, [
        { a: "a", b: "b" },
        { a: "a", b: "c" },
        { a: "b", b: "c" },
    ])
    assert.deepEqual(invalid, [])
})

test("canReserve ok when no conflict", () => {
    const existing = [
        { id: "e1", spotId: "A-01", start: 1000, end: 2000 },
    ]
    const candidate = { id: "c1", spotId: "A-01", start: 2000, end: 3000 }
    const res = canReserve(existing, candidate)
    assert.deepEqual(res, { ok: true })
})

test("canReserve reports conflict", () => {
    const existing = [
        { id: "e1", spotId: "A-01", start: 1000, end: 2000 },
    ]
    const candidate = { id: "c1", spotId: "A-01", start: 1500, end: 2500 }
    const res = canReserve(existing, candidate)
    assert.deepEqual(res, { ok: false, conflicts: ["e1"] })
})

test("functions do not mutate inputs", () => {
    const original = [{ id: "x", spotId: "A-01", start: 1000, end: 2000 }]
    const copy = JSON.parse(JSON.stringify(original))
    canReserve(original, { id: "y", spotId: "A-01", start: 1500, end: 2500 })
    assert.deepEqual(original, copy)
})
