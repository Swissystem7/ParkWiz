const { normalizeSpotId } = require("./normalizeSpotId")

function validateReservation(r) {
    const errors = []

    if (r === null || typeof r !== "object" || Array.isArray(r)) {
        return { valid: false, errors: ["Reservation must be a non-null object"] }
    }

    if (typeof r.id !== "string" || r.id.trim().length === 0) {
        errors.push("id must be a non-empty string")
    }

    if (typeof r.spotId !== "string" || r.spotId.trim().length === 0) {
        errors.push("spotId must be a non-empty string")
    }

    const normSpot = typeof r.spotId === "string" ? normalizeSpotId(r.spotId) : null
    if (!normSpot) {
        errors.push("spotId is invalid")
    }

    const parseTime = (t) => {
        if (typeof t === "number" && Number.isFinite(t) && t > 0) return t
        if (typeof t === "string") {
            const ms = Date.parse(t)
            if (!Number.isNaN(ms) && ms > 0) return ms
        }
        return null
    }

    const start = parseTime(r.start)
    const end = parseTime(r.end)

    if (start === null) {
        errors.push("start must be a positive timestamp")
    }
    if (end === null) {
        errors.push("end must be a positive timestamp")
    }
    if (start !== null && end !== null && end <= start) {
        errors.push("end must be after start")
    }

    if (errors.length > 0) {
        return { valid: false, errors }
    }

    return {
        valid: true,
        reservation: {
            id: r.id,
            spotId: normSpot,
            start,
            end,
        },
    }
}

function overlaps(a, b) {
    if (a.spotId !== b.spotId) return false
    return a.start < b.end && b.start < a.end
}

function findConflicts(reservations) {
    const valid = []
    const invalid = []

    for (const r of reservations) {
        const v = validateReservation(r)
        if (v.valid) {
            valid.push(v.reservation)
        } else {
            invalid.push({ id: r && r.id, errors: v.errors })
        }
    }

    const pairs = []
    for (let i = 0; i < valid.length; i++) {
        for (let j = i + 1; j < valid.length; j++) {
            if (overlaps(valid[i], valid[j])) {
                const a = valid[i].id
                const b = valid[j].id
                if (a < b) {
                    pairs.push({ a, b })
                } else {
                    pairs.push({ a: b, b: a })
                }
            }
        }
    }

    pairs.sort((p1, p2) => {
        if (p1.a < p2.a) return -1
        if (p1.a > p2.a) return 1
        if (p1.b < p2.b) return -1
        if (p1.b > p2.b) return 1
        return 0
    })

    return { conflicts: pairs, invalid }
}

function canReserve(existing, candidate) {
    const candVal = validateReservation(candidate)
    if (!candVal.valid) {
        return { ok: false, errors: candVal.errors }
    }
    const cand = candVal.reservation

    const existingValid = []
    for (const r of existing) {
        const v = validateReservation(r)
        if (v.valid) {
            existingValid.push(v.reservation)
        }
    }

    const conflicts = []
    for (const ev of existingValid) {
        if (overlaps(ev, cand)) {
            conflicts.push(ev.id)
        }
    }

    if (conflicts.length > 0) {
        return { ok: false, conflicts }
    }
    return { ok: true }
}

module.exports = {
    validateReservation,
    overlaps,
    findConflicts,
    canReserve,
}
