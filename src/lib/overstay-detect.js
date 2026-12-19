// ParkWiz — pure overstay detection for timed parking spots.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MS_PER_MINUTE = 60 * 1000;

  function isWellFormedSession(session) {
    return (
      typeof session === 'object' &&
      session !== null &&
      (typeof session.spotId === 'string'
        ? session.spotId.length > 0
        : Number.isFinite(session.spotId)) &&
      Number.isFinite(session.enteredMs)
    );
  }

  function overstayMinutes(enteredMs, nowMs, limitMinutes) {
    if (
      !Number.isFinite(enteredMs) ||
      !Number.isFinite(nowMs) ||
      !Number.isFinite(limitMinutes) ||
      nowMs < enteredMs ||
      limitMinutes <= 0
    ) {
      return null;
    }
    const overMs = nowMs - enteredMs - limitMinutes * MS_PER_MINUTE;
    if (overMs <= 0) return 0;
    return Math.floor(overMs / MS_PER_MINUTE);
  }

  function findOverstays(sessions, nowMs, limitMinutes) {
    if (
      !Array.isArray(sessions) ||
      !Number.isFinite(nowMs) ||
      !Number.isFinite(limitMinutes) ||
      limitMinutes <= 0
    ) {
      return [];
    }
    const results = [];
    for (const session of sessions) {
      if (!isWellFormedSession(session)) continue;
      const overMinutes = overstayMinutes(session.enteredMs, nowMs, limitMinutes);
      if (overMinutes !== null && overMinutes > 0) {
        results.push({ spotId: session.spotId, overMinutes });
      }
    }
    results.sort((a, b) => {
      if (b.overMinutes !== a.overMinutes) return b.overMinutes - a.overMinutes;
      const aId = String(a.spotId);
      const bId = String(b.spotId);
      if (aId < bId) return -1;
      if (aId > bId) return 1;
      return 0;
    });
    return results;
  }

  function overstayLevel(overMinutes) {
    if (!Number.isFinite(overMinutes) || overMinutes < 0) return 'unknown';
    if (overMinutes === 0) return 'ok';
    if (overMinutes <= 15) return 'warn';
    return 'violation';
  }

  return { overstayMinutes, findOverstays, overstayLevel };
});
