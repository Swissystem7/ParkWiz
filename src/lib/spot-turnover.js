// ParkWiz — spot turnover and stay-duration statistics.
// Pure functions, zero dependencies, UMD like the rest of src/lib.
// Input events are { spotId, state: 'occupied' | 'free', ts }, where ts is
// a millisecond timestamp (number, Date, or parseable date string).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizSpotTurnover = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function parseTs(value) {
    if (value instanceof Date) {
      const t = value.getTime();
      return Number.isFinite(t) ? t : null;
    }
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'string' && value.trim()) {
      const t = Date.parse(value);
      return Number.isFinite(t) ? t : null;
    }
    return null;
  }

  function normalizeEvent(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (raw.spotId === undefined || raw.spotId === null) return null;
    if (typeof raw.spotId !== 'string' && typeof raw.spotId !== 'number') return null;
    const spotId = String(raw.spotId).trim();
    if (!spotId) return null;
    if (typeof raw.state !== 'string') return null;
    const state = raw.state.trim().toLowerCase();
    if (state !== 'occupied' && state !== 'free') return null;
    const ts = parseTs(raw.ts);
    if (ts === null) return null;
    return { spotId, state, ts };
  }

  function computeTurnover(events, opts) {
    void opts;
    const perSpot = {};
    if (!Array.isArray(events) || events.length === 0) {
      return { perSpot, totalTurnovers: 0, avgStayMin: 0 };
    }
    const grouped = new Map();
    events.forEach((raw, index) => {
      const ev = normalizeEvent(raw);
      if (!ev) return;
      if (!grouped.has(ev.spotId)) grouped.set(ev.spotId, []);
      grouped.get(ev.spotId).push({ state: ev.state, ts: ev.ts, index });
    });
    let totalTurnovers = 0;
    let totalStayMin = 0;
    grouped.forEach((list, spotId) => {
      list.sort((a, b) => (a.ts - b.ts) || (a.index - b.index));
      let turnovers = 0;
      let sumMin = 0;
      let maxMin = 0;
      let lastState = null;
      let occupiedSince = null;
      list.forEach((ev) => {
        if (ev.state === lastState) return;
        if (ev.state === 'occupied') {
          occupiedSince = ev.ts;
        } else if (ev.state === 'free' && lastState === 'occupied' && occupiedSince !== null) {
          const stayMin = (ev.ts - occupiedSince) / 60000;
          turnovers += 1;
          sumMin += stayMin;
          if (stayMin > maxMin) maxMin = stayMin;
          occupiedSince = null;
        }
        lastState = ev.state;
      });
      perSpot[spotId] = {
        turnovers,
        avgStayMin: turnovers ? sumMin / turnovers : 0,
        maxStayMin: turnovers ? maxMin : 0,
      };
      totalTurnovers += turnovers;
      totalStayMin += sumMin;
    });
    return {
      perSpot,
      totalTurnovers,
      avgStayMin: totalTurnovers ? totalStayMin / totalTurnovers : 0,
    };
  }

  function busiestSpots(result, n) {
    const perSpot = result && typeof result === 'object' && result.perSpot && typeof result.perSpot === 'object'
      ? result.perSpot
      : {};
    let limit = 3;
    if (n !== undefined && n !== null) {
      const parsed = Math.trunc(Number(n));
      limit = Number.isFinite(parsed) ? Math.max(0, parsed) : 3;
    }
    return Object.keys(perSpot)
      .map((spotId) => ({
        spotId,
        turnovers: perSpot[spotId] && Number.isFinite(Number(perSpot[spotId].turnovers)) ? Number(perSpot[spotId].turnovers) : 0,
      }))
      .sort((a, b) => (b.turnovers - a.turnovers) || (a.spotId < b.spotId ? -1 : (a.spotId > b.spotId ? 1 : 0)))
      .slice(0, limit)
      .map((entry) => entry.spotId);
  }

  return { computeTurnover, busiestSpots };
});
