"use strict";

function zoneLoadBalance(spots) {
  if (!Array.isArray(spots)) {
    return { zones: [], spread: 0, balanced: true };
  }

  const zoneMap = {};

  spots.forEach((item) => {
    if (item === null || typeof item !== "object") {
      return;
    }
    const zone = typeof item.zone === "string" ? item.zone.trim() : "";
    if (!zone) {
      return;
    }
    if (typeof item.occupied !== "boolean") {
      return;
    }

    if (!Object.hasOwn(zoneMap, zone)) {
      zoneMap[zone] = { total: 0, occupied: 0 };
    }

    zoneMap[zone].total += 1;
    if (item.occupied) {
      zoneMap[zone].occupied += 1;
    }
  });

  const zoneKeys = Object.keys(zoneMap).sort();
  if (zoneKeys.length === 0) {
    return { zones: [], spread: 0, balanced: true };
  }

  const zones = zoneKeys.map((z) => {
    const data = zoneMap[z];
    const rawRatio = data.total > 0 ? data.occupied / data.total : 0;
    const ratio = Number(rawRatio.toFixed(3));
    return { zone: z, total: data.total, occupied: data.occupied, ratio };
  });

  const ratios = zones.map((z) => z.ratio);
  const maxRatio = Math.max(...ratios);
  const minRatio = Math.min(...ratios);
  const spread = Number((maxRatio - minRatio).toFixed(3));
  const balanced = spread <= 0.2;

  return { zones, spread, balanced };
}

module.exports = { zoneLoadBalance };

