// ParkWiz — peak hour detection from occupancy samples.
//
// Pure UMD/CommonJS module exporting hourlyProfile and findPeakHours.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizPeakHours = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const DEFAULT_THRESHOLD = 0.85;

  function round3(value) {
    return Math.round(value * 1000) / 1000;
  }

  function isValidSample(sample) {
    if (!sample || typeof sample !== 'object') return false;
    const { hour, occupied, capacity } = sample;
    if (typeof hour !== 'number' || !Number.isInteger(hour) || hour < 0 || hour > 23) {
      return false;
    }
    if (typeof occupied !== 'number' || !Number.isFinite(occupied)) return false;
    if (typeof capacity !== 'number' || !Number.isFinite(capacity)) return false;
    if (capacity <= 0 || occupied < 0 || occupied > capacity) return false;
    return true;
  }

  function hourlyProfile(samples) {
    const counts = new Array(24).fill(0);
    const sums = new Array(24).fill(0);

    if (Array.isArray(samples)) {
      for (const sample of samples) {
        if (!isValidSample(sample)) continue;
        counts[sample.hour] += 1;
        sums[sample.hour] += sample.occupied / sample.capacity;
      }
    }

    const profile = [];
    for (let hour = 0; hour < 24; hour += 1) {
      const count = counts[hour];
      profile.push({
        hour,
        samples: count,
        avgRate: count > 0 ? round3(sums[hour] / count) : 0,
      });
    }
    return profile;
  }

  function mergeConsecutiveRanges(hours) {
    const ranges = [];
    if (!hours.length) return ranges;

    let from = hours[0];
    let to = hours[0];
    for (let i = 1; i < hours.length; i += 1) {
      const hour = hours[i];
      if (hour === to + 1) {
        to = hour;
      } else {
        ranges.push({ from, to });
        from = hour;
        to = hour;
      }
    }
    ranges.push({ from, to });
    return ranges;
  }

  function findPeakHours(samples, threshold = DEFAULT_THRESHOLD) {
    const cutoff =
      typeof threshold === 'number' && Number.isFinite(threshold)
        ? threshold
        : DEFAULT_THRESHOLD;
    const profile = hourlyProfile(samples);

    const peakHours = [];
    let busiest = null;
    let maxRate = -1;

    for (const entry of profile) {
      if (entry.samples > 0) {
        if (entry.avgRate > maxRate) {
          maxRate = entry.avgRate;
          busiest = entry.hour;
        }
        if (entry.avgRate >= cutoff) {
          peakHours.push(entry.hour);
        }
      }
    }

    return {
      peakHours,
      busiest,
      ranges: mergeConsecutiveRanges(peakHours),
    };
  }

  return {
    hourlyProfile,
    findPeakHours,
  };
});
