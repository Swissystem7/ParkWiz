// ParkWiz — free grace period checks for a parking session.
//
// A session enters at enteredMs and gets graceMinutes of free parking before
// billing starts. All timestamps are epoch milliseconds; the grace length is
// given in minutes so it lines up with the prices shown to drivers.
//
// Invalid input (a non-finite or non-number timestamp, a negative grace, or
// an end time before the start time) yields null from the numeric helpers and
// false from isInGrace, rather than a misleading number — a session whose
// clock data is broken must never look like it still has free time.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MS_PER_SECOND = 1000;
  const MS_PER_MINUTE = 60 * MS_PER_SECOND;

  function isValidRange(startMs, endMs, graceMinutes) {
    return (
      Number.isFinite(startMs) &&
      Number.isFinite(endMs) &&
      Number.isFinite(graceMinutes) &&
      graceMinutes >= 0 &&
      endMs >= startMs
    );
  }

  // Whole seconds left in the grace period, rounded down, never below zero.
  // Returns null when the input is invalid.
  function graceRemainingSeconds(enteredMs, nowMs, graceMinutes) {
    if (!isValidRange(enteredMs, nowMs, graceMinutes)) return null;
    const graceMs = graceMinutes * MS_PER_MINUTE;
    const remainingMs = enteredMs + graceMs - nowMs;
    if (remainingMs <= 0) return 0;
    return Math.floor(remainingMs / MS_PER_SECOND);
  }

  // Inside the grace period only while a full second of it is left.
  function isInGrace(enteredMs, nowMs, graceMinutes) {
    const remaining = graceRemainingSeconds(enteredMs, nowMs, graceMinutes);
    return remaining !== null && remaining > 0;
  }

  // Minutes to bill once the grace period is subtracted, rounded up so any
  // started minute is billed in full. A stay inside grace bills zero minutes.
  // Returns null when the input is invalid.
  function billableMinutes(enteredMs, exitedMs, graceMinutes) {
    if (!isValidRange(enteredMs, exitedMs, graceMinutes)) return null;
    const graceMs = graceMinutes * MS_PER_MINUTE;
    const billableMs = exitedMs - enteredMs - graceMs;
    if (billableMs <= 0) return 0;
    return Math.ceil(billableMs / MS_PER_MINUTE);
  }

  return { graceRemainingSeconds, isInGrace, billableMinutes };
});
