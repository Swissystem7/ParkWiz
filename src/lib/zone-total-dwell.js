/* eslint-disable strict */
// Summarize total occupied time per parking zone.
// Input: array of session objects { zone, startMs, endMs }
//   - zone: non‑empty string
//   - startMs, endMs: finite numbers, endMs >= startMs
// Invalid sessions are ignored.
// Output: array of { zone, totalMs } sorted by totalMs descending,
// then zone ascending. Returns [] for non‑array input.

"use strict";

function zoneTotalDwell(sessions) {
  if (!Array.isArray(sessions)) {
    return [];
  }

  const totals = Object.create(null);

  sessions.forEach((s) => {
    if (!s || typeof s !== "object") return;
    const zone = typeof s.zone === "string" ? s.zone.trim() : "";
    if (!zone) return;
    const start = s.startMs;
    const end = s.endMs;
    if (typeof start !== "number" || typeof end !== "number") return;
    if (!Number.isFinite(start) || !Number.isFinite(end)) return;
    if (end < start) return;
    const diff = end - start;
    totals[zone] = (totals[zone] || 0) + diff;
  });

  const result = Object.keys(totals).map((z) => ({
    zone: z,
    totalMs: totals[z],
  }));

  result.sort((a, b) => {
    if (b.totalMs !== a.totalMs) return b.totalMs - a.totalMs;
    return a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0;
  });

  return result;
}

module.exports = { zoneTotalDwell };
