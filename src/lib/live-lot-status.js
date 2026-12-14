// ParkWiz — live-lot bay status for the pilot live-lot screen
// (demo/atidim-live-lot.html). Pure functions, zero dependencies, UMD pattern.
//
// A bay is in one of three display states:
//   * free      — the edge device reported it free within the last 60 seconds
//   * occupied  — the edge device reported it taken within the last 60 seconds
//   * stale     — no report for more than 60 seconds (camera offline, network
//                 gap). Its last known status is kept for the label, but it is
//                 never counted as free: a driver must not be sent to a bay we
//                 cannot vouch for.
// The edge device sends only a bay id and free / taken (see edgePayload); the
// timestamp is stamped when the report is received, so it never leaves the lot
// with anything that identifies a person or a car.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizLiveLot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const STALE_AFTER_MS = 60 * 1000;
  const STATES = Object.freeze(['free', 'occupied', 'stale']);
  const FILTERS = Object.freeze(['all', 'free', 'occupied', 'stale']);
  const LABELS = Object.freeze({ free: 'פנוי', occupied: 'תפוס', stale: 'לא עודכן' });

  // Milliseconds since the bay's last report. A missing, non-numeric or future
  // timestamp has no usable age (Infinity), so the bay reads as stale — the
  // same rule as src/lib/isOlderThanSeconds.js. Report times are stamped on
  // receipt, so a future value means a broken clock, not a fresh report.
  function ageMs(bay, now) {
    const ts = bay ? bay.ts : undefined;
    if (typeof ts !== 'number' || !Number.isFinite(ts) || ts > now) return Infinity;
    return now - ts;
  }

  function bayState(bay, now) {
    if (ageMs(bay, now) > STALE_AFTER_MS) return 'stale';
    return bay.status === 'free' ? 'free' : 'occupied';
  }

  function summarize(bays, now) {
    const out = { total: 0, free: 0, occupied: 0, stale: 0, rate: null };
    for (const bay of bays || []) {
      out.total += 1;
      out[bayState(bay, now)] += 1;
    }
    const known = out.free + out.occupied;
    // Occupancy rate over the bays we can vouch for; stale bays are excluded
    // rather than guessed, and with none known there is no rate to show.
    if (known > 0) out.rate = Math.round((out.occupied / known) * 100);
    return out;
  }

  function filterBays(bays, filter, now) {
    const list = bays || [];
    if (filter === 'all' || !FILTERS.includes(filter)) return list.slice();
    return list.filter((bay) => bayState(bay, now) === filter);
  }

  // Short Hebrew age for a bay tile: "עכשיו", "לפני 12 שנ׳", "לפני 3 דק׳".
  function ageLabel(ms) {
    if (!Number.isFinite(ms)) return 'אין דיווח';
    const sec = Math.floor(Math.max(0, ms) / 1000);
    if (sec < 5) return 'עכשיו';
    if (sec < 60) return `לפני ${sec} שנ׳`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `לפני ${min} דק׳`;
    return `לפני ${Math.floor(min / 60)} שע׳`;
  }

  // Accessible name for a bay tile, e.g. "מקום B6-04: פנוי" or
  // "מקום B6-13: לא עודכן מעל דקה, מצב אחרון תפוס".
  function bayAriaLabel(bay, now) {
    const state = bayState(bay, now);
    if (state !== 'stale') return `מקום ${bay.id}: ${LABELS[state]}`;
    const last = bay.status === 'free' ? LABELS.free : LABELS.occupied;
    return `מקום ${bay.id}: לא עודכן מעל דקה, מצב אחרון ${last}`;
  }

  // Exactly what leaves the edge device: bay id and free / taken. Nothing else
  // on the bay object (timestamps, camera ids, row) is copied.
  function edgePayload(bay) {
    return { id: String(bay.id), status: bay.status === 'free' ? 'free' : 'occupied' };
  }

  return { STALE_AFTER_MS, STATES, FILTERS, LABELS, ageMs, bayState, summarize, filterBays, ageLabel, bayAriaLabel, edgePayload };
});
