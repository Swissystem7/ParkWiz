// ParkWiz — Tiered parking fee estimator (ILS).
// Pure functions, zero dependencies, UMD pattern.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizParkingFee = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  const MINUTES_PER_HOUR = 60;
  const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

  function isNonNegativeNumber(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
  }

  function validateTariff(tariff) {
    if (!tariff || typeof tariff !== 'object' || Array.isArray(tariff)) {
      return { ok: false, error: 'Tariff must be a plain object.' };
    }
    if (!isNonNegativeNumber(tariff.firstHour)) {
      return { ok: false, error: 'Tariff firstHour must be a non-negative finite number.' };
    }
    if (!isNonNegativeNumber(tariff.nextHour)) {
      return { ok: false, error: 'Tariff nextHour must be a non-negative finite number.' };
    }
    if (tariff.freeMinutes !== undefined && !isNonNegativeNumber(tariff.freeMinutes)) {
      return { ok: false, error: 'Tariff freeMinutes must be a non-negative finite number.' };
    }
    if (tariff.dailyCap !== undefined && tariff.dailyCap !== null && !isNonNegativeNumber(tariff.dailyCap)) {
      return { ok: false, error: 'Tariff dailyCap must be a non-negative finite number.' };
    }
    return { ok: true };
  }

  function round2(amount) {
    const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
    return rounded === 0 ? 0 : rounded;
  }

  // Fee for a single period of at most 24h (1440 billable minutes).
  function estimateDayFee(dayBillableMinutes, tariff) {
    if (dayBillableMinutes <= 0) {
      return { fee: 0, capped: false };
    }
    const startedHours = Math.ceil(dayBillableMinutes / MINUTES_PER_HOUR);
    const rawFee = tariff.firstHour + Math.max(0, startedHours - 1) * tariff.nextHour;
    const hasCap = tariff.dailyCap !== undefined && tariff.dailyCap !== null;
    if (hasCap && rawFee > tariff.dailyCap) {
      return { fee: tariff.dailyCap, capped: true };
    }
    return { fee: rawFee, capped: false };
  }

  function estimateFee(minutes, tariff) {
    const check = validateTariff(tariff);
    if (!check.ok) {
      return check;
    }

    if (!isNonNegativeNumber(minutes)) {
      return {
        minutes: 0,
        billableMinutes: 0,
        fee: 0,
        capped: false,
      };
    }

    const freeMinutes = tariff.freeMinutes || 0;
    const billableMinutes = Math.max(0, minutes - freeMinutes);

    if (billableMinutes === 0) {
      return {
        minutes,
        billableMinutes: 0,
        fee: 0,
        capped: false,
      };
    }

    const fullDays = Math.floor(billableMinutes / MINUTES_PER_DAY);
    const remainderMinutes = billableMinutes % MINUTES_PER_DAY;

    let totalFee = 0;
    let capped = false;

    if (fullDays > 0) {
      const fullDay = estimateDayFee(MINUTES_PER_DAY, tariff);
      totalFee += fullDays * fullDay.fee;
      if (fullDay.capped) capped = true;
    }

    if (remainderMinutes > 0) {
      const remainder = estimateDayFee(remainderMinutes, tariff);
      totalFee += remainder.fee;
      if (remainder.capped) capped = true;
    }

    return {
      minutes,
      billableMinutes,
      fee: round2(totalFee),
      capped,
    };
  }

  function compareTariffs(minutes, tariffs) {
    if (!tariffs || typeof tariffs !== 'object' || Array.isArray(tariffs)) {
      return [];
    }

    const rows = [];
    for (const name of Object.keys(tariffs)) {
      const result = estimateFee(minutes, tariffs[name]);
      if (result && result.ok !== false) {
        rows.push({ name, fee: result.fee });
      }
    }

    rows.sort((a, b) => {
      if (a.fee !== b.fee) return a.fee - b.fee;
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });

    return rows;
  }

  return {
    estimateFee,
    compareTariffs,
  };
});
