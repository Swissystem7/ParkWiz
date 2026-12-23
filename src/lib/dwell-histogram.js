// ParkWiz — dwell-time histogram from spot occupancy events.
// Pure functions, zero dependencies, UMD pattern.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizDwellHistogram = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  function parseTimestamp(ts) {
    if (typeof ts === 'number') {
      return Number.isFinite(ts) ? ts : NaN;
    }
    if (typeof ts === 'string') {
      const parsed = Date.parse(ts);
      return Number.isFinite(parsed) ? parsed : NaN;
    }
    if (ts instanceof Date) {
      const time = ts.getTime();
      return Number.isFinite(time) ? time : NaN;
    }
    return NaN;
  }

  function computeDwells(events) {
    if (!Array.isArray(events)) {
      return [];
    }

    const validEvents = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (!ev || typeof ev !== 'object') continue;
      const spotId = ev.spotId !== undefined && ev.spotId !== null ? String(ev.spotId) : '';
      if (!spotId || spotId.trim() === '') continue;
      if (typeof ev.occupied !== 'boolean') continue;
      const ts = parseTimestamp(ev.ts);
      if (!Number.isFinite(ts)) continue;

      validEvents.push({
        spotId,
        occupied: ev.occupied,
        ts,
        originalIndex: i,
      });
    }

    // Sort stably by ts ascending (fallback to originalIndex)
    validEvents.sort((a, b) => {
      if (a.ts !== b.ts) {
        return a.ts - b.ts;
      }
      return a.originalIndex - b.originalIndex;
    });

    const activeStarts = {};
    const dwells = [];

    for (let i = 0; i < validEvents.length; i++) {
      const ev = validEvents[i];
      const spotId = ev.spotId;

      if (ev.occupied === true) {
        if (activeStarts[spotId] !== undefined) {
          // Duplicate state: already occupied, skip
          continue;
        }
        activeStarts[spotId] = ev.ts;
      } else {
        // occupied === false
        if (activeStarts[spotId] === undefined) {
          // Unpaired end or already free, skip
          continue;
        }
        const startTs = activeStarts[spotId];
        const endTs = ev.ts;
        delete activeStarts[spotId];

        if (endTs >= startTs) {
          const minutes = (endTs - startTs) / 60000;
          dwells.push({
            spotId,
            startTs,
            endTs,
            minutes,
          });
        }
      }
    }

    return dwells;
  }

  function validateEdges(edgesInput) {
    const DEFAULT_EDGES = [15, 30, 60, 120, 240];
    let candidate = null;

    if (Array.isArray(edgesInput)) {
      candidate = edgesInput;
    } else if (edgesInput && typeof edgesInput === 'object' && Array.isArray(edgesInput.edges)) {
      candidate = edgesInput.edges;
    }

    if (!candidate || candidate.length === 0) {
      return DEFAULT_EDGES;
    }

    const cleaned = [];
    for (let i = 0; i < candidate.length; i++) {
      const val = Number(candidate[i]);
      if (!Number.isFinite(val)) {
        return DEFAULT_EDGES;
      }
      cleaned.push(val);
    }

    for (let i = 0; i < cleaned.length - 1; i++) {
      if (cleaned[i] >= cleaned[i + 1]) {
        return DEFAULT_EDGES;
      }
    }

    return cleaned;
  }

  function buildHistogram(dwells, opts) {
    const edges = validateEdges(opts);
    const buckets = [];

    // First bucket: < edges[0]
    buckets.push({
      label: '<' + edges[0],
      min: 0,
      max: edges[0],
      count: 0,
    });

    // Intermediate buckets
    for (let i = 0; i < edges.length - 1; i++) {
      buckets.push({
        label: edges[i] + '-' + edges[i + 1],
        min: edges[i],
        max: edges[i + 1],
        count: 0,
      });
    }

    // Final open-ended bucket
    const lastEdge = edges[edges.length - 1];
    buckets.push({
      label: lastEdge + '+',
      min: lastEdge,
      max: null,
      count: 0,
    });

    const dwellList = Array.isArray(dwells) ? dwells : [];

    for (let i = 0; i < dwellList.length; i++) {
      const d = dwellList[i];
      let mins = NaN;
      if (typeof d === 'number') {
        mins = d;
      } else if (d && typeof d === 'object' && typeof d.minutes === 'number') {
        mins = d.minutes;
      }

      if (!Number.isFinite(mins)) {
        continue;
      }

      // Find bucket
      // Boundary rule: a value equal to an edge goes to the upper bucket.
      let placed = false;
      for (let b = 0; b < edges.length; b++) {
        if (mins < edges[b]) {
          buckets[b].count++;
          placed = true;
          break;
        }
      }
      if (!placed) {
        buckets[buckets.length - 1].count++;
      }
    }

    return buckets;
  }

  function medianDwell(dwells) {
    const dwellList = Array.isArray(dwells) ? dwells : [];
    const values = [];

    for (let i = 0; i < dwellList.length; i++) {
      const d = dwellList[i];
      let mins = NaN;
      if (typeof d === 'number') {
        mins = d;
      } else if (d && typeof d === 'object' && typeof d.minutes === 'number') {
        mins = d.minutes;
      }

      if (Number.isFinite(mins)) {
        values.push(mins);
      }
    }

    if (values.length === 0) {
      return 0;
    }

    values.sort((a, b) => a - b);
    const len = values.length;
    let median = 0;

    if (len % 2 === 1) {
      median = values[Math.floor(len / 2)];
    } else {
      median = (values[len / 2 - 1] + values[len / 2]) / 2;
    }

    return Number(median.toFixed(1));
  }

  return {
    computeDwells,
    buildHistogram,
    medianDwell,
  };
});
