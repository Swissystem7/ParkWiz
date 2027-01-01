"use strict";

function zoneWeekdayExits(sessions) {
  if (!Array.isArray(sessions)) {
    return [];
  }

  const map = {};

  sessions.forEach((item) => {
    if (item === null || typeof item !== "object") {
      return;
    }

    const zoneRaw = item.zone;
    if (typeof zoneRaw !== "string") {
      return;
    }
    const zone = zoneRaw.trim();
    if (!zone) {
      return;
    }

    const ew = item.endWeekday;
    if (
      typeof ew !== "number" ||
      !Number.isInteger(ew) ||
      ew < 0 ||
      ew > 6
    ) {
      return;
    }

    if (!Object.hasOwn(map, zone)) {
      map[zone] = [0, 0, 0, 0, 0, 0, 0];
    }

    map[zone][ew] += 1;
  });

  const zones = Object.keys(map).sort();

  return zones.map((zone) => {
    return {
      zone,
      weekdays: [...map[zone]],
    };
  });
}

module.exports = { zoneWeekdayExits };
