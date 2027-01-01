const test = require('node:test');
const assert = require('node:assert/strict');

const sf = require('../src/lib/spot-freed');

test('edge: first frame baseline and invalid spot inputs', () => {
  const t = sf.createFreedTracker({ lot: null, confirmFrames: 'invalid' });
  assert.equal(t.lot, 'atidim');
  assert.equal(t.confirmFrames, 1);

  const res = t.observe(null, 'not-a-number');
  assert.deepEqual(res.events, []);
  assert.deepEqual(res.states, {});

  const res2 = t.observe([null, { occupied: true }, { id: null, occupied: true }, { id: 'A-01', occupied: false }], 1000);
  assert.deepEqual(res2.events, []);
  assert.equal(res2.states['A-01'], sf.FREE);
});

test('edge: clamp01 and normalizeType edge cases', () => {
  assert.equal(sf.normalizeType(null), 'visitor');
  assert.equal(sf.normalizeType(undefined), 'visitor');
  assert.equal(sf.normalizeType('UNKNOWN'), 'visitor');
  assert.equal(sf.normalizeType('tenant'), 'tenant');

  const tracker = sf.createFreedTracker({ minConfidence: 0.5 });
  tracker.observe([{ id: 'A-01', occupied: true, confidence: 'bad' }], 100);
  assert.equal(tracker.stateOf('A-01'), sf.OCCUPIED);
});

test('edge: normalizeAllowed with duplicates and non-arrays', () => {
  assert.deepEqual(sf.normalizeAllowed(null), sf.DEFAULT_ALLOWED);
  assert.deepEqual(sf.normalizeAllowed([]), sf.DEFAULT_ALLOWED);
  assert.deepEqual(sf.normalizeAllowed(['ev', 'EV', 'visitor', 'nope']), ['ev', 'visitor']);
});

test('edge: labelGrid and demoSpotTypes edge cases', () => {
  assert.deepEqual(sf.labelGrid(0, 0), []);
  assert.deepEqual(sf.labelGrid('abc', -5), []);
  const longGrid = sf.labelGrid(1, 30);
  assert.equal(longGrid.length, 30);

  const demoTypes = sf.demoSpotTypes('not-an-array');
  assert.deepEqual(demoTypes, {});
  const demoTypesArr = sf.demoSpotTypes(['A-01', 'A-03', 'A-05', 'A-07']);
  assert.equal(typeof demoTypesArr, 'object');
});

test('edge: flicker shorter than hold time vs exactly hold time', () => {
  const t = sf.createFreedTracker({ confirmFrames: 3 });
  t.observe([{ id: 'A-01', occupied: true }], 0);
  
  let r = t.observe([{ id: 'A-01', occupied: false }], 1000);
  assert.deepEqual(r.events, []);
  assert.equal(r.states['A-01'], sf.UNCERTAIN);

  r = t.observe([{ id: 'A-01', occupied: false }], 2000);
  assert.deepEqual(r.events, []);
  assert.equal(r.states['A-01'], sf.UNCERTAIN);

  r = t.observe([{ id: 'A-01', occupied: false }], 3000);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].kind, 'freed');
  assert.equal(r.events[0].at, 3000);
  assert.equal(r.states['A-01'], sf.FREE);
});

test('edge: low confidence gives yellow (UNCERTAIN) and not green', () => {
  const t = sf.createFreedTracker({ confirmFrames: 1, minConfidence: 0.7 });
  t.observe([{ id: 'A-01', occupied: true }], 0);
  
  const r = t.observe([{ id: 'A-01', occupied: false, confidence: 0.5 }], 1000);
  assert.deepEqual(r.events, []);
  assert.equal(r.states['A-01'], sf.UNCERTAIN);
  assert.equal(t.stateOf('A-01'), sf.OCCUPIED);
});

test('edge: uncertain frame restarts confirmation window', () => {
  const t = sf.createFreedTracker({ confirmFrames: 2, minConfidence: 0.6 });
  t.observe([{ id: 'A-01', occupied: true }], 0);
  
  t.observe([{ id: 'A-01', occupied: false, confidence: 0.9 }], 1000);
  t.observe([{ id: 'A-01', occupied: false, confidence: 0.4 }], 2000);
  t.observe([{ id: 'A-01', occupied: false, confidence: 0.9 }], 3000);
  const r = t.observe([{ id: 'A-01', occupied: false, confidence: 0.9 }], 4000);
  assert.equal(r.events.length, 1);
});

test('edge: bay driver may not use never alerts (eligible false, freedEvents filtering)', () => {
  const t = sf.createFreedTracker({
    confirmFrames: 1,
    spotTypes: { 'A-01': 'tenant', 'A-02': 'visitor' },
    allowedTypes: ['visitor'],
  });
  t.observe([{ id: 'A-01', occupied: true }, { id: 'A-02', occupied: true }], 0);
  const { events } = t.observe([{ id: 'A-01', occupied: false }, { id: 'A-02', occupied: false }], 1000);
  
  assert.equal(events.length, 2);
  const tenantEvent = events.find(e => e.spotId === 'A-01');
  assert.equal(tenantEvent.eligible, false);

  const filtered = sf.freedEvents(events);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].spotId, 'A-02');

  assert.deepEqual(sf.freedEvents(null), []);
  assert.deepEqual(sf.freedEvents([{ kind: 'taken' }, null, { kind: 'freed', eligible: false }], { onlyEligible: true }), []);
});

test('edge: stateOf unknown spot id returns null', () => {
  const t = sf.createFreedTracker();
  assert.equal(t.stateOf('nonexistent'), null);
});

test('edge: relayPayload handles non-freed events and missing properties', () => {
  assert.equal(sf.relayPayload(null), null);
  assert.equal(sf.relayPayload({ kind: 'taken', lot: 'a', spotId: 'b', at: 1 }), null);
  assert.deepEqual(sf.relayPayload({ kind: 'freed' }), { lot: '', spotId: '', freedAt: 0 });
  
  const event = { kind: 'freed', lot: 'atidim', spotId: 'A-01', at: 1234 };
  const payload = sf.relayPayload(event);
  assert.deepEqual(Object.keys(payload).sort(), ['freedAt', 'lot', 'spotId']);
  assert.deepEqual(payload, { lot: 'atidim', spotId: 'A-01', freedAt: 1234 });
});

test('edge: out-of-order timestamps and agoHe edge cases', () => {
  const t = sf.createFreedTracker({ confirmFrames: 1 });
  t.observe([{ id: 'A-01', occupied: true }], 5000);
  const r = t.observe([{ id: 'A-01', occupied: false }], 2000);
  assert.equal(r.events.length, 1);
  assert.equal(r.events[0].at, 2000);

  assert.equal(sf.agoHe(-100), 'ממש עכשיו');
  assert.equal(sf.agoHe(5000), 'ממש עכשיו');
  assert.equal(sf.agoHe(15000), 'לפני 15 שניות');
  assert.equal(sf.agoHe(60000), 'לפני דקה');
  assert.equal(sf.agoHe(120000), 'לפני 2 דקות');
  assert.equal(sf.agoHe(3600000), 'לפני שעה');
  assert.equal(sf.agoHe(7200000), 'לפני 2 שעות');
  assert.equal(sf.agoHe('bad'), 'ממש עכשיו');
});

test('edge: destinationHe and alertTextHe edge cases', () => {
  assert.equal(sf.destinationHe(null), '');
  assert.equal(sf.destinationHe({ spotId: 'A-01' }, { floors: { A: 'מפלס 1' }, lotName: 'חניון ראשי' }), 'חניון ראשי · מפלס 1 · מקום A-01');
  assert.equal(sf.destinationHe({ spotId: 'A-01' }), 'חניון פארק עתידים · מקום A-01');

  assert.equal(sf.alertTextHe(null), '');
  assert.equal(sf.alertTextHe({ kind: 'taken' }), '');
  const text = sf.alertTextHe({ kind: 'freed', spotId: 'A-01', spotType: 'visitor', at: 1000 }, { nowMs: 'invalid' });
  assert.ok(text.includes('A-01'));
});

test('edge: navigationLinks edge cases', () => {
  assert.equal(sf.navigationLinks({ lat: NaN, lon: 34 }), null);
  assert.equal(sf.navigationLinks({ lat: 32, lon: Infinity }), null);
  assert.equal(sf.navigationLinks({ lat: 32, lon: 'abc' }), null);
});
