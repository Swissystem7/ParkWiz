const test = require('node:test');
const assert = require('node:assert/strict');
const parkingFee = require('../src/lib/parking-fee.js');

test('free minutes are deducted before billing', () => {
  const tariff = { freeMinutes: 30, firstHour: 12, nextHour: 6 };

  const within = parkingFee.estimateFee(20, tariff);
  assert.deepEqual(within, { minutes: 20, billableMinutes: 0, fee: 0, capped: false });

  const exactFree = parkingFee.estimateFee(30, tariff);
  assert.deepEqual(exactFree, { minutes: 30, billableMinutes: 0, fee: 0, capped: false });

  const over = parkingFee.estimateFee(90, tariff);
  assert.deepEqual(over, { minutes: 90, billableMinutes: 60, fee: 12, capped: false });
});

test('exact hour boundaries do not charge an extra hour', () => {
  const tariff = { firstHour: 12, nextHour: 6 };

  assert.deepEqual(parkingFee.estimateFee(60, tariff), {
    minutes: 60,
    billableMinutes: 60,
    fee: 12,
    capped: false,
  });

  assert.deepEqual(parkingFee.estimateFee(120, tariff), {
    minutes: 120,
    billableMinutes: 120,
    fee: 18,
    capped: false,
  });

  assert.deepEqual(parkingFee.estimateFee(180, tariff), {
    minutes: 180,
    billableMinutes: 180,
    fee: 24,
    capped: false,
  });
});

test('started-hour rounding bills any partial hour as a full started hour', () => {
  const tariff = { firstHour: 10, nextHour: 5 };

  const oneMin = parkingFee.estimateFee(1, tariff);
  assert.deepEqual(oneMin, { minutes: 1, billableMinutes: 1, fee: 10, capped: false });

  const sixtyOne = parkingFee.estimateFee(61, tariff);
  assert.deepEqual(sixtyOne, { minutes: 61, billableMinutes: 61, fee: 15, capped: false });

  const fractional = parkingFee.estimateFee(60.2, tariff);
  assert.deepEqual(fractional, { minutes: 60.2, billableMinutes: 60.2, fee: 15, capped: false });
});

test('daily cap limits a single 24h stay and flags capped', () => {
  const tariff = { firstHour: 10, nextHour: 8, dailyCap: 45 };

  const uncapped = parkingFee.estimateFee(180, tariff); // 10 + 2*8 = 26
  assert.equal(uncapped.fee, 26);
  assert.equal(uncapped.capped, false);

  const exactCap = parkingFee.estimateFee(360, tariff); // 10 + 5*8 = 50 -> capped to 45
  assert.equal(exactCap.fee, 45);
  assert.equal(exactCap.capped, true);

  const fullDay = parkingFee.estimateFee(1440, tariff);
  assert.equal(fullDay.fee, 45);
  assert.equal(fullDay.capped, true);
});

test('multi-day stays split into full days (each at most dailyCap) plus remainder', () => {
  const tariff = { firstHour: 10, nextHour: 5, dailyCap: 50 };

  // 25 hours = 1 full day (capped at 50) + 1 hour remainder (10) = 60
  const dayPlusOne = parkingFee.estimateFee(1500, tariff);
  assert.deepEqual(dayPlusOne, {
    minutes: 1500,
    billableMinutes: 1500,
    fee: 60,
    capped: true,
  });

  // 36 hours = 1 full day (50) + 12 hours remainder (10 + 11*5 = 65 -> capped at 50) = 100
  const dayAndHalf = parkingFee.estimateFee(2160, tariff);
  assert.deepEqual(dayAndHalf, {
    minutes: 2160,
    billableMinutes: 2160,
    fee: 100,
    capped: true,
  });

  // 50 hours with 30 free minutes = 2970 billable mins = 2 full days (100) + 90 mins (2h = 15) = 115
  const withFree = parkingFee.estimateFee(3000, { ...tariff, freeMinutes: 30 });
  assert.deepEqual(withFree, {
    minutes: 3000,
    billableMinutes: 2970,
    fee: 115,
    capped: true,
  });
});

test('zero and invalid minutes return zero fee with billableMinutes 0', () => {
  const tariff = { firstHour: 10, nextHour: 5 };

  for (const invalid of [0, -1, -60, Number.NaN, Number.POSITIVE_INFINITY, '60', null, undefined, {}]) {
    const res = parkingFee.estimateFee(invalid, tariff);
    assert.deepEqual(res, {
      minutes: 0,
      billableMinutes: 0,
      fee: 0,
      capped: false,
    });
  }
});

test('invalid tariffs return { ok: false, error }', () => {
  const badTariffs = [
    null,
    undefined,
    'flat',
    [],
    {},
    { firstHour: 10 },
    { nextHour: 5 },
    { firstHour: -5, nextHour: 5 },
    { firstHour: 10, nextHour: -1 },
    { firstHour: Number.NaN, nextHour: 5 },
    { firstHour: 10, nextHour: '5' },
    { firstHour: 10, nextHour: 5, freeMinutes: -10 },
    { firstHour: 10, nextHour: 5, dailyCap: -50 },
    { firstHour: 10, nextHour: 5, dailyCap: '50' },
  ];

  for (const bad of badTariffs) {
    const res = parkingFee.estimateFee(60, bad);
    assert.equal(res.ok, false);
    assert.equal(typeof res.error, 'string');
    assert.ok(res.error.length > 0);
  }
});

test('missing optional fields default freeMinutes to 0 and leave fee uncapped', () => {
  const tariff = { firstHour: 15, nextHour: 5 };

  // 25 hours with no dailyCap: 1 full day (15 + 23*5 = 130) + 1h remainder (15) = 145
  const longStay = parkingFee.estimateFee(1500, tariff);
  assert.deepEqual(longStay, {
    minutes: 1500,
    billableMinutes: 1500,
    fee: 145,
    capped: false,
  });
});

test('fees with fractional ILS amounts are rounded to 2 decimal places', () => {
  const tariff = { firstHour: 10.1, nextHour: 3.333 };
  // 3 hours = 10.1 + 2 * 3.333 = 16.766 -> 16.77
  const res = parkingFee.estimateFee(180, tariff);
  assert.equal(res.fee, 16.77);
});

test('compareTariffs sorts by fee ascending then name and omits invalid tariffs', () => {
  const tariffs = {
    zeta: { firstHour: 20, nextHour: 10 },
    beta: { firstHour: 10, nextHour: 5 },
    alpha: { firstHour: 10, nextHour: 5 },
    gamma: { firstHour: 10, nextHour: 5 },
    broken: { firstHour: -1, nextHour: 5 },
    missing: null,
  };

  assert.deepEqual(parkingFee.compareTariffs(90, tariffs), [
    { name: 'alpha', fee: 15 },
    { name: 'beta', fee: 15 },
    { name: 'gamma', fee: 15 },
    { name: 'zeta', fee: 30 },
  ]);

  assert.deepEqual(parkingFee.compareTariffs(60, null), []);
  assert.deepEqual(parkingFee.compareTariffs(60, []), []);
});

test('zero-rate tariff and explicit null dailyCap return 0 and uncapped', () => {
  const freeTariff = { firstHour: 0, nextHour: 0, dailyCap: null };
  assert.deepEqual(parkingFee.estimateFee(120, freeTariff), {
    minutes: 120,
    billableMinutes: 120,
    fee: 0,
    capped: false,
  });
});
