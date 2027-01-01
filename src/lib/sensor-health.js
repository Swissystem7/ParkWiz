(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizSensorHealth = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  // Return the gaps (in ms) between consecutive valid timestamps.
  // Invalid or non‑finite timestamps are ignored. The result is always
  // sorted ascending because the input is sorted first.
  function heartbeatGaps(timestampsMs) {
    if (!Array.isArray(timestampsMs)) return [];
    const valid = timestampsMs
      .filter((t) => Number.isFinite(t))
      .sort((a, b) => a - b);
    if (valid.length < 2) return [];
    const gaps = [];
    for (let i = 1; i < valid.length; i++) {
      gaps.push(valid[i] - valid[i - 1]);
    }
    return gaps;
  }

  // Determine the health status of a single sensor.
  // Returns:
  //   'unknown' – no valid timestamps or bad input,
  //   'offline' – nowMs - latest > 3 * expectedIntervalMs,
  //   'late'    – nowMs - latest > 1.5 * expectedIntervalMs,
  //   'ok'      – otherwise.
  function sensorStatus(timestampsMs, nowMs, expectedIntervalMs) {
    if (!Array.isArray(timestampsMs) ||
        !Number.isFinite(nowMs) ||
        !Number.isFinite(expectedIntervalMs) ||
        expectedIntervalMs <= 0) {
      return 'unknown';
    }
    const valid = timestampsMs.filter((t) => Number.isFinite(t));
    if (valid.length === 0) return 'unknown';
    const latest = Math.max(...valid);
    const delta = nowMs - latest;
    if (delta > 3 * expectedIntervalMs) return 'offline';
    if (delta > 1.5 * expectedIntervalMs) return 'late';
    return 'ok';
  }

  // Aggregate health across a fleet of sensors.
  // `sensors` is an object mapping spotId -> timestamps array.
  // Returns an object:
  //   { ok, late, offline, unknown, offlineIds }
  function fleetHealth(sensors, nowMs, expectedIntervalMs) {
    const result = {
      ok: 0,
      late: 0,
      offline: 0,
      unknown: 0,
      offlineIds: [],
    };
    if (sensors == null || typeof sensors !== 'object' || Array.isArray(sensors)) {
      return result;
    }
    for (const spotId of Object.keys(sensors)) {
      const status = sensorStatus(sensors[spotId], nowMs, expectedIntervalMs);
      if (status === 'ok') result.ok++;
      else if (status === 'late') result.late++;
      else if (status === 'offline') {
        result.offline++;
        result.offlineIds.push(spotId);
      } else result.unknown++;
    }
    result.offlineIds.sort();
    return result;
  }

  return {
    heartbeatGaps,
    sensorStatus,
    fleetHealth,
  };
});
