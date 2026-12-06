/* View helpers for demo/live-lot.html, following the lot-screen mockup in
   design/live-lot.html: a KPI row (free / taken / occupancy %), an
   all / free / taken filter, and bay tiles with an id, a status tag and a
   spoken label. Pure functions; loaded with a plain <script src>. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ParkWizLiveLotView = api;
})(this, function () {
  'use strict';

  var FILTERS = ['all', 'free', 'occ'];

  // One bay as the page shows it. A claim only matters while the bay is free.
  function spotView(spot) {
    var s = spot || {};
    var id = String(s.id == null ? '' : s.id);
    var state;
    if (s.occupied) state = 'occupied';
    else if (s.claim === 'me') state = 'claim-me';
    else if (s.claim === 'other') state = 'claim-other';
    else state = 'free';
    var label = { occupied: 'תפוס', 'claim-me': 'שמור לך', 'claim-other': 'נהג בדרך', free: 'פנוי' }[state];
    var cls = 'spot ' + (s.occupied ? 'occupied' : 'free') + (state.indexOf('claim-') === 0 ? ' ' + state : '');
    return { id: id, state: state, label: label, cls: cls, ariaLabel: 'מקום ' + id + ': ' + label };
  }

  // Counts for the KPI row. "free" means nobody is parked there, claimed or not.
  function summarize(spots) {
    var list = Array.isArray(spots) ? spots : [];
    var total = 0, occupied = 0, enRoute = 0;
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      total++;
      if (list[i].occupied) occupied++;
      else if (list[i].claim) enRoute++;
    }
    return {
      total: total,
      free: total - occupied,
      occupied: occupied,
      enRoute: enRoute,
      rate: total ? Math.round((occupied / total) * 100) : 0,
    };
  }

  function normalizeFilter(filter) {
    return FILTERS.indexOf(filter) >= 0 ? filter : 'all';
  }

  function matchesFilter(spot, filter) {
    var f = normalizeFilter(filter);
    if (f === 'all') return true;
    var occupied = !!(spot && spot.occupied);
    return f === 'occ' ? occupied : !occupied;
  }

  return { FILTERS: FILTERS, spotView: spotView, summarize: summarize,
    normalizeFilter: normalizeFilter, matchesFilter: matchesFilter };
});
