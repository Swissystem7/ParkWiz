'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../src/lib/occupancy-boundary');
const VO = require('../src/lib/vision-occupancy');
const CZ = require('../src/lib/cityzone-connector');

const T0 = Date.parse('2026-11-06T10:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
// Synthetic fixtures only: invented cell ids and timestamps, no media/PII.
const freshFree = { id: 'A-01', status: 'free', ts: iso(T0), confidence: 0.9 };
const freshOcc = { id: 'A-02', status: 'occupied', ts: iso(T0), confidence: 0.9 };

test('fresh confident cells keep free/occupied with per-cell id+status+ts', () => {
  const out = B.serializeSnapshot({ ts: iso(T0), cells: [freshFree, freshOcc] }, { now: T0 + 1000 });
  assert.deepEqual(out, { ts: iso(T0), cells: [
    { id: 'A-01', status: 'free', ts: iso(T0) },
    { id: 'A-02', status: 'occupied', ts: iso(T0) },
  ] });
});

test('stale >60s is unknown; exactly 60s is still known', () => {
  const at60 = B.serializeCell(freshFree, { now: T0 + 60000 });
  assert.equal(at60.status, 'free');
  const over = B.serializeCell(freshFree, { now: T0 + 60001 });
  assert.equal(over.status, 'unknown');
});

test('uncertain, low/missing/non-finite confidence, bad state => unknown', () => {
  const cases = [
    { ...freshOcc, uncertain: true },
    { ...freshOcc, confidence: 0.49 },
    { id: 'A-02', status: 'occupied', ts: iso(T0) },
    { ...freshOcc, confidence: NaN },
    { ...freshOcc, confidence: 'high' },
    { ...freshOcc, status: 'reserved' },
    { ...freshOcc, status: 'maybe' },
  ];
  for (const c of cases) assert.equal(B.serializeCell(c, { now: T0 }).status, 'unknown', JSON.stringify(c));
});

test('missing, unparseable or future timestamp => unknown', () => {
  for (const ts of [undefined, '', 'not-a-date', iso(T0 + 1)]) {
    const cell = B.serializeCell({ id: 'A-01', status: 'free', confidence: 1, ts }, { now: T0 });
    assert.equal(cell.status, 'unknown');
  }
  assert.equal(B.serializeCell({ id: 'A-01', status: 'free', confidence: 1 }, { now: T0 }).ts, null);
});

test('boolean occupied maps to status; cells without id are dropped', () => {
  const out = B.serializeSnapshot([
    { id: 'A-01', occupied: true, ts: iso(T0), confidence: 1 },
    { id: 'A-02', occupied: false, ts: iso(T0), confidence: 1 },
    { status: 'free', ts: iso(T0), confidence: 1 },
    { id: '  ', status: 'free', ts: iso(T0), confidence: 1 },
  ], { now: T0 });
  assert.deepEqual(out.cells.map((c) => [c.id, c.status]), [['A-01', 'occupied'], ['A-02', 'free']]);
});

test('strict allowlist: plates/frames/images/geometry never serialize, even under long names', () => {
  const dirty = {
    ts: iso(T0), licencePlateNumber: 'SYNTHETIC-PLATE', frameData: 'AAAA', rawImage: {}, videoUrl: 'x',
    spots: [{ id: 'A-01', status: 'free', ts: iso(T0), confidence: 0.9,
      plate: 'P', license_plate: 'P', image: 'i', frame: 'f', x: 0.1, y: 0.2, w: 0.3, h: 0.4, score: 0.9,
      nested: { vehicleIdentificationNumber: 'V', faceEmbedding: [1] } }],
  };
  const out = B.serializeSnapshot(dirty, { now: T0 });
  assert.deepEqual(Object.keys(out).sort(), ['cells', 'ts']);
  assert.deepEqual(Object.keys(out.cells[0]).sort(), ['id', 'status', 'ts']);
  const json = JSON.stringify(out);
  for (const leak of ['SYNTHETIC-PLATE', 'AAAA', 'plate', 'frame', 'image', 'nested', 'score']) {
    assert.ok(!json.includes(leak), 'leaked ' + leak);
  }
});

test('vision tracker adapter: unobserved and pre-debounce cells are unknown, debounced parked car is occupied', () => {
  const spots = [{ id: 'A-01', x: 0.05, y: 0.4, w: 0.2, h: 0.25 }];
  const tracker = VO.createTracker(spots);
  // No frame yet: tracker snapshot alone must not claim free.
  let pub = B.fromVisionSnapshot(tracker.snapshot(iso(T0)), { now: T0 });
  assert.equal(pub.cells[0].status, 'unknown');
  const car = [{ x: 0.06, y: 0.42, w: 0.18, h: 0.21, cls: 'car', score: 0.9 }];
  tracker.update(car, iso(T0));
  pub = B.fromVisionSnapshot(tracker.snapshot(iso(T0)), { now: T0 });
  assert.equal(pub.cells[0].status, 'unknown', 'one frame is not yet debounced');
  tracker.update(car, iso(T0)); tracker.update(car, iso(T0));
  pub = B.fromVisionSnapshot(tracker.snapshot(iso(T0)), { now: T0 });
  assert.equal(pub.cells[0].status, 'occupied');
  // Same reading viewed 61s later is stale.
  pub = B.fromVisionSnapshot(tracker.snapshot(iso(T0)), { now: T0 + 61000 });
  assert.equal(pub.cells[0].status, 'unknown');
});

test('vision tracker adapter: debounced empty lot reads free', () => {
  const tracker = VO.createTracker([{ id: 'A-01', x: 0.05, y: 0.4, w: 0.2, h: 0.25 }]);
  let s;
  for (let i = 0; i < 3; i++) s = tracker.update([], iso(T0));
  assert.equal(B.fromVisionSnapshot(s, { now: T0 }).cells[0].status, 'free');
});

test('boundary output flows through CityZone connector with unknown + per-cell ts, nothing else', () => {
  const pub = B.serializeSnapshot({ ts: iso(T0), cells: [freshFree, { ...freshOcc, confidence: 0.1 }] }, { now: T0 });
  const snap = B.toCityZoneSnapshot(pub);
  assert.equal(snap.total, 2); assert.equal(snap.occupied, 0); assert.equal(snap.free, 1);
  const c = CZ.createCityZoneConnector();
  assert.deepEqual(c.pushOccupancy('lot-synthetic', snap), { accepted: true });
  const payload = c.transport.calls[0].payload;
  assert.deepEqual(payload.spots, [
    { id: 'A-01', state: 'free', ts: iso(T0) },
    { id: 'A-02', state: 'unknown', ts: iso(T0) },
  ]);
});

test('a cell with no usable status and no boolean occupied flag is unknown', () => {
  const noStatus = B.serializeCell({ id: 'A-09', ts: iso(T0), confidence: 0.9 }, { now: T0 + 1000 });
  assert.deepEqual(noStatus, { id: 'A-09', status: 'unknown', ts: iso(T0) });
  const notBoolean = B.serializeCell({ id: 'A-10', occupied: 'yes', ts: iso(T0), confidence: 0.9 }, { now: T0 + 1000 });
  assert.equal(notBoolean.status, 'unknown');
});

test('cells without their own timestamp take the snapshot timestamp, and go stale with it', () => {
  const cells = [{ id: 'A-01', status: 'free', confidence: 0.9 }];
  const fresh = B.serializeSnapshot({ ts: iso(T0), cells }, { now: T0 + 1000 });
  assert.deepEqual(fresh.cells, [{ id: 'A-01', status: 'free', ts: iso(T0) }]);
  const stale = B.serializeSnapshot({ ts: iso(T0), cells }, { now: T0 + 60001 });
  assert.deepEqual(stale.cells, [{ id: 'A-01', status: 'unknown', ts: iso(T0) }]);
  assert.equal('ts' in cells[0], false);
});

// --- PW-BOUNDARY-20261209-01: fail-closed boundary edge cases ---

const at = (now, cell, opts) => B.serializeCell(cell, { now, ...(opts || {}) });
const cell = (over) => ({ id: 'A-01', status: 'free', ts: iso(T0), confidence: 0.9, ...(over || {}) });

test('exported constants match the freshness and confidence contract', () => {
  assert.equal(B.STALE_MS, 60000);
  assert.equal(B.DEFAULT_MIN_CONFIDENCE, 0.5);
  assert.deepEqual([...B.STATUSES], ['free', 'occupied', 'unknown']);
  assert.ok(Object.isFrozen(B.STATUSES));
});

test('timestamp parsing: Date objects, valid and invalid', () => {
  assert.deepEqual(at(T0, cell({ ts: new Date(T0) })), { id: 'A-01', status: 'free', ts: iso(T0) });
  assert.deepEqual(at(T0, cell({ ts: new Date(T0 + 5000) })), { id: 'A-01', status: 'unknown', ts: iso(T0 + 5000) });
  for (const bad of [new Date(NaN), new Date('bogus')]) {
    const out = at(T0, cell({ ts: bad }));
    assert.equal(out.status, 'unknown');
    assert.equal(out.ts, null);
  }
});

test('timestamp parsing: finite numbers pass, non-finite numbers fail closed', () => {
  assert.deepEqual(at(T0, cell({ ts: T0 })), { id: 'A-01', status: 'free', ts: iso(T0) });
  assert.deepEqual(at(T0, cell({ ts: T0 - 60000 })), { id: 'A-01', status: 'free', ts: iso(T0 - 60000) });
  for (const bad of [NaN, Infinity, -Infinity]) {
    const out = at(T0, cell({ ts: bad }));
    assert.equal(out.status, 'unknown', String(bad));
    assert.equal(out.ts, null, String(bad));
  }
});

test('timestamp parsing: ISO strings pass, blank and garbage strings fail closed', () => {
  assert.equal(at(T0, cell({ ts: iso(T0) })).status, 'free');
  assert.equal(at(T0, cell({ ts: '2026-11-06T10:00:00.000+00:00' })).status, 'free');
  for (const bad of ['', '   ', '\t\n ', 'not-a-date', 'garbage', '2026-13-40T99:99:99Z']) {
    const out = at(T0, cell({ ts: bad }));
    assert.equal(out.status, 'unknown', JSON.stringify(bad));
    assert.equal(out.ts, null, JSON.stringify(bad));
  }
  for (const bad of [null, true, false, {}, []]) {
    const out = at(T0, cell({ ts: bad }));
    assert.equal(out.status, 'unknown', String(bad));
    assert.equal(out.ts, null, String(bad));
  }
});

test('timestamp fallbacks: timestamp and observedAt are used when ts is absent', () => {
  assert.equal(at(T0, { id: 'A-01', status: 'free', timestamp: iso(T0), confidence: 0.9 }).status, 'free');
  assert.equal(at(T0, { id: 'A-01', status: 'free', observedAt: iso(T0), confidence: 0.9 }).status, 'free');
  assert.deepEqual(at(T0, { id: 'A-01', status: 'free', timestamp: iso(T0), confidence: 0.9 }).ts, iso(T0));
  assert.deepEqual(at(T0, { id: 'A-01', status: 'free', observedAt: T0, confidence: 0.9 }).ts, iso(T0));
  // ts wins over timestamp, timestamp wins over observedAt.
  assert.equal(at(T0, { id: 'A-01', status: 'free', ts: iso(T0), timestamp: 'garbage', observedAt: 'garbage', confidence: 0.9 }).status, 'free');
  assert.equal(at(T0, { id: 'A-01', status: 'free', timestamp: iso(T0), observedAt: 'garbage', confidence: 0.9 }).status, 'free');
  // A null ts falls through to timestamp; a present-but-garbage ts does not.
  assert.equal(at(T0, { id: 'A-01', status: 'free', ts: null, timestamp: iso(T0), confidence: 0.9 }).status, 'free');
  assert.equal(at(T0, { id: 'A-01', status: 'free', ts: 'garbage', timestamp: iso(T0), confidence: 0.9 }).status, 'unknown');
});

test('now option accepts Date, number and ISO string; missing or garbage now falls back to wall clock', () => {
  assert.equal(at(new Date(T0), cell()).status, 'free');
  assert.equal(at(iso(T0), cell()).status, 'free');
  assert.equal(B.serializeCell(cell(), {}).status, 'unknown', 'T0 fixture is stale against wall clock');
  const live = { id: 'A-01', status: 'free', ts: new Date(Date.now()).toISOString(), confidence: 0.9 };
  assert.equal(B.serializeCell(live).status, 'free');
  assert.equal(B.serializeCell(live, { now: 'garbage' }).status, 'free');
  assert.equal(B.serializeCell(live, { now: null }).status, 'free');
  assert.equal(B.serializeCell(live, { now: NaN }).status, 'free');
});

test('status is read from status, then state, then the occupied boolean', () => {
  assert.equal(at(T0, cell({ status: 'occupied' })).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', state: 'occupied', ts: iso(T0), confidence: 0.9 }).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', state: 'free', ts: iso(T0), confidence: 0.9 }).status, 'free');
  assert.equal(at(T0, { id: 'A-01', status: null, state: 'occupied', ts: iso(T0), confidence: 0.9 }).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', status: undefined, state: 'free', ts: iso(T0), confidence: 0.9 }).status, 'free');
  // A present status wins over state and over the boolean.
  assert.equal(at(T0, cell({ status: 'free', state: 'occupied', occupied: true })).status, 'free');
  assert.equal(at(T0, cell({ status: 'occupied', state: 'free', occupied: false })).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', occupied: true, ts: iso(T0), confidence: 0.9 }).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', occupied: false, ts: iso(T0), confidence: 0.9 }).status, 'free');
});

test('status normalisation trims whitespace and ignores case', () => {
  for (const s of ['free', 'FREE', ' Free ', '\tfree\n', 'fReE']) {
    assert.equal(at(T0, cell({ status: s })).status, 'free', JSON.stringify(s));
  }
  for (const s of ['occupied', 'OCCUPIED', ' Occupied ', 'oCcUpIeD']) {
    assert.equal(at(T0, cell({ status: s })).status, 'occupied', JSON.stringify(s));
  }
  assert.equal(at(T0, { id: 'A-01', state: ' FREE ', ts: iso(T0), confidence: 0.9 }).status, 'free');
  assert.equal(at(T0, { id: 'A-01', state: ' OcCuPiEd', ts: iso(T0), confidence: 0.9 }).status, 'occupied');
});

test('unknown and unrecognised status values fail closed', () => {
  for (const s of ['unknown', 'UNKNOWN', ' Unknown ', 'reserved', 'maybe', 'vacant', 'taken', '0', '']) {
    assert.equal(at(T0, cell({ status: s })).status, 'unknown', JSON.stringify(s));
  }
  // An unrecognised status string does not fall back to state or the boolean.
  assert.equal(at(T0, cell({ status: 'reserved', state: 'free', occupied: false })).status, 'unknown');
  assert.equal(at(T0, cell({ status: '', state: 'free' })).status, 'unknown');
  assert.equal(at(T0, { id: 'A-01', state: 'reserved', ts: iso(T0), confidence: 0.9 }).status, 'unknown');
  // Non-string status falls through to the boolean; without one it is unknown.
  assert.equal(at(T0, { id: 'A-01', status: 1, occupied: true, ts: iso(T0), confidence: 0.9 }).status, 'occupied');
  assert.equal(at(T0, { id: 'A-01', status: 1, ts: iso(T0), confidence: 0.9 }).status, 'unknown');
  assert.equal(at(T0, { id: 'A-01', state: 1, occupied: false, ts: iso(T0), confidence: 0.9 }).status, 'free');
  for (const occ of ['yes', 'true', 1, 0, null]) {
    assert.equal(at(T0, { id: 'A-01', occupied: occ, ts: iso(T0), confidence: 0.9 }).status, 'unknown', String(occ));
  }
});

test('future-dated readings fail closed, readings at exactly now pass', () => {
  assert.equal(at(T0, cell({ ts: iso(T0) })).status, 'free');
  assert.equal(at(T0, cell({ ts: iso(T0 + 1) })).status, 'unknown');
  assert.equal(at(T0, cell({ ts: iso(T0 + 60000) })).status, 'unknown');
  assert.equal(at(T0, cell({ ts: T0 + 1 })).status, 'unknown');
  assert.equal(at(T0, { id: 'A-01', occupied: true, ts: iso(T0 + 1000), confidence: 1 }).status, 'unknown');
});

test('stale boundary: older than 60 seconds fails, exactly 60 seconds passes', () => {
  assert.equal(at(T0 + 59999, cell()).status, 'free');
  assert.equal(at(T0 + 60000, cell()).status, 'free');
  assert.equal(at(T0 + 60001, cell()).status, 'unknown');
  assert.equal(at(T0 + 120000, cell()).status, 'unknown');
  assert.equal(at(T0 + 60000, { id: 'A-01', occupied: true, ts: T0, confidence: 1 }).status, 'occupied');
  assert.equal(at(T0 + 60001, { id: 'A-01', occupied: true, ts: T0, confidence: 1 }).status, 'unknown');
});

test('the uncertain flag fails closed only when truthy', () => {
  for (const u of [true, 1, 'yes', {}]) {
    assert.equal(at(T0, cell({ uncertain: u })).status, 'unknown', String(u));
  }
  for (const u of [false, 0, '', null, undefined]) {
    assert.equal(at(T0, cell({ uncertain: u })).status, 'free', String(u));
  }
  assert.equal(at(T0, cell()).status, 'free', 'absent uncertain flag passes');
});

test('confidence: missing, non-numeric, NaN and below-threshold fail closed', () => {
  const bare = { id: 'A-01', status: 'free', ts: iso(T0) };
  assert.equal(at(T0, bare).status, 'unknown', 'missing confidence');
  for (const c of [null, 'high', '0.9', true, {}, [], NaN, Infinity, -Infinity, -1, 0, 0.1, 0.49, 0.4999]) {
    assert.equal(at(T0, cell({ confidence: c })).status, 'unknown', String(c));
  }
  assert.equal(at(T0, cell({ confidence: 0.5 })).status, 'free', 'exactly at the default threshold passes');
  assert.equal(at(T0, cell({ confidence: 0.5001 })).status, 'free');
  assert.equal(at(T0, cell({ confidence: 1 })).status, 'free');
});

test('a custom minimum confidence replaces the default threshold', () => {
  assert.equal(at(T0, cell({ confidence: 0.8 }), { minConfidence: 0.9 }).status, 'unknown');
  assert.equal(at(T0, cell({ confidence: 0.9 }), { minConfidence: 0.9 }).status, 'free');
  assert.equal(at(T0, cell({ confidence: 0.95 }), { minConfidence: 0.9 }).status, 'free');
  assert.equal(at(T0, cell({ confidence: 0.2 }), { minConfidence: 0.1 }).status, 'free');
  assert.equal(at(T0, cell({ confidence: 0 }), { minConfidence: 0 }).status, 'free');
  assert.equal(at(T0, cell({ confidence: 0.8 }), { minConfidence: '0.9' }).status, 'unknown');
  assert.equal(at(T0, cell({ confidence: 0.95 }), { minConfidence: '0.9' }).status, 'free');
  assert.equal(at(T0, cell({ confidence: 0.6 }), { minConfidence: null }).status, 'free', 'null means default');
  assert.equal(at(T0, cell({ confidence: 0.6 }), {}).status, 'free');
});

test('serializeCell validates ids and non-object input', () => {
  assert.equal(B.serializeCell(null, { now: T0 }), null);
  assert.equal(B.serializeCell(undefined, { now: T0 }), null);
  assert.equal(B.serializeCell('A-01', { now: T0 }), null);
  assert.equal(B.serializeCell(42, { now: T0 }), null);
  assert.equal(B.serializeCell(true, { now: T0 }), null);
  for (const bad of [{}, { id: null }, { id: undefined }, { id: '' }, { id: '   ' }]) {
    assert.equal(B.serializeCell({ status: 'free', ts: iso(T0), confidence: 1, ...bad }, { now: T0 }), null, JSON.stringify(bad));
  }
  assert.equal(at(T0, cell({ id: 42 })).id, '42');
  assert.equal(at(T0, cell({ id: 0 })).id, '0');
  assert.equal(at(T0, cell({ id: '  A-07  ' })).id, 'A-07');
  assert.equal(at(T0, cell({ id: 'A-01' })).id, 'A-01');
});

test('serializeCell output is exactly id, status and ts even when input carries extra fields', () => {
  const out = at(T0, cell({ plate: 'P-1', image: 'img', score: 0.99, frame: 'f', confidence: 0.9, uncertain: false, extra: { a: 1 } }));
  assert.deepEqual(out, { id: 'A-01', status: 'free', ts: iso(T0) });
  assert.deepEqual(Object.keys(out).sort(), ['id', 'status', 'ts']);
  const json = JSON.stringify(out);
  for (const leak of ['P-1', 'plate', 'image', 'score', 'frame', 'extra']) {
    assert.ok(!json.includes(leak), 'leaked ' + leak);
  }
});

test('serializeSnapshot accepts arrays, cells and spots shapes and fails closed on junk', () => {
  assert.deepEqual(B.serializeSnapshot([freshFree], { now: T0 }).cells, [{ id: 'A-01', status: 'free', ts: iso(T0) }]);
  assert.deepEqual(B.serializeSnapshot({ spots: [freshOcc] }, { now: T0 }).cells, [{ id: 'A-02', status: 'occupied', ts: iso(T0) }]);
  assert.deepEqual(B.serializeSnapshot({ cells: 'nope', spots: [freshFree] }, { now: T0 }).cells.map((c) => c.id), ['A-01']);
  assert.deepEqual(B.serializeSnapshot({ cells: [null, 'x', 7, freshFree] }, { now: T0 }).cells.map((c) => c.id), ['A-01']);
  assert.deepEqual(B.serializeSnapshot({}, { now: T0 }), { ts: iso(T0), cells: [] });
  assert.deepEqual(B.serializeSnapshot(null, { now: T0 }), { ts: iso(T0), cells: [] });
  assert.deepEqual(B.serializeSnapshot(undefined, { now: T0 }), { ts: iso(T0), cells: [] });
  assert.deepEqual(B.serializeSnapshot({ cells: [] }, { now: T0 }), { ts: iso(T0), cells: [] });
});

test('serializeSnapshot timestamp comes from ts or timestamp and defaults to now', () => {
  assert.equal(B.serializeSnapshot({ timestamp: iso(T0), cells: [] }, { now: T0 + 5000 }).ts, iso(T0));
  assert.equal(B.serializeSnapshot({ ts: iso(T0), timestamp: iso(T0 + 9000), cells: [] }, { now: T0 }).ts, iso(T0));
  assert.equal(B.serializeSnapshot({ cells: [] }, { now: T0 }).ts, iso(T0));
  assert.equal(B.serializeSnapshot({ ts: 'garbage', cells: [] }, { now: T0 }).ts, iso(T0));
  // A cell keeps its own ts; only a cell with no time fields inherits the snapshot ts.
  const mixed = B.serializeSnapshot({ ts: iso(T0 - 5000), cells: [freshFree, { id: 'A-03', status: 'free', confidence: 0.9 }] }, { now: T0 });
  assert.deepEqual(mixed.cells, [
    { id: 'A-01', status: 'free', ts: iso(T0) },
    { id: 'A-03', status: 'free', ts: iso(T0 - 5000) },
  ]);
  // A cell that only carries timestamp does not inherit; it uses its own field.
  const own = B.serializeSnapshot({ ts: iso(T0 - 5000), cells: [{ id: 'A-03', status: 'free', timestamp: iso(T0), confidence: 0.9 }] }, { now: T0 });
  assert.deepEqual(own.cells, [{ id: 'A-03', status: 'free', ts: iso(T0) }]);
});

test('serializeSnapshot drops plate, image and score from every cell', () => {
  const out = B.serializeSnapshot({ ts: iso(T0), cells: [{ id: 'A-01', status: 'occupied', ts: iso(T0), confidence: 0.9, plate: 'XYZ', image: 'data', score: 0.3, camera: 'c1' }] }, { now: T0 });
  assert.deepEqual(out, { ts: iso(T0), cells: [{ id: 'A-01', status: 'occupied', ts: iso(T0) }] });
  const json = JSON.stringify(out);
  for (const leak of ['XYZ', 'plate', 'image', 'score', 'camera', 'data']) {
    assert.ok(!json.includes(leak), 'leaked ' + leak);
  }
});

test('fromVisionSnapshot requires debounce observations and derives confidence from score', () => {
  const occupied = { ts: iso(T0), spots: [{ id: 'A-01', occupied: true, score: 0.9, observations: 3 }] };
  assert.equal(B.fromVisionSnapshot(occupied, { now: T0 }).cells[0].status, 'occupied');
  assert.equal(B.fromVisionSnapshot(occupied, { now: T0, debounceFrames: 4 }).cells[0].status, 'unknown');
  assert.equal(B.fromVisionSnapshot(occupied, { now: T0, debounceFrames: 2 }).cells[0].status, 'occupied');
  assert.equal(B.fromVisionSnapshot(occupied, { now: T0, debounceFrames: 0 }).cells[0].status, 'occupied', 'debounce clamps to at least 1');
  const free = { ts: iso(T0), spots: [{ id: 'A-01', occupied: false, score: 0.1, observations: 5 }] };
  assert.equal(B.fromVisionSnapshot(free, { now: T0 }).cells[0].status, 'free');
  // Free confidence is 1 - score, so a high overlap score makes a free claim fail.
  const weakFree = { ts: iso(T0), spots: [{ id: 'A-01', occupied: false, score: 0.9, observations: 5 }] };
  assert.equal(B.fromVisionSnapshot(weakFree, { now: T0 }).cells[0].status, 'unknown');
  // Missing or non-numeric score and missing observations fail closed.
  assert.equal(B.fromVisionSnapshot({ ts: iso(T0), spots: [{ id: 'A-01', occupied: true, observations: 9 }] }, { now: T0 }).cells[0].status, 'unknown');
  assert.equal(B.fromVisionSnapshot({ ts: iso(T0), spots: [{ id: 'A-01', occupied: true, score: NaN, observations: 9 }] }, { now: T0 }).cells[0].status, 'unknown');
  assert.equal(B.fromVisionSnapshot({ ts: iso(T0), spots: [{ id: 'A-01', occupied: true, score: 0.9 }] }, { now: T0 }).cells[0].status, 'unknown');
  assert.deepEqual(B.fromVisionSnapshot(null, { now: T0 }), { ts: iso(T0), cells: [] });
  assert.deepEqual(B.fromVisionSnapshot({ ts: iso(T0), spots: 'nope' }, { now: T0 }).cells, []);
  assert.deepEqual(B.fromVisionSnapshot({}, { now: T0 }).cells, []);
});

test('toCityZoneSnapshot counts unknowns in total only and tolerates junk input', () => {
  const pub = B.serializeSnapshot({ ts: iso(T0), cells: [freshFree, freshOcc, { id: 'A-03', status: 'free', ts: iso(T0), confidence: 0.1 }] }, { now: T0 });
  assert.deepEqual(B.toCityZoneSnapshot(pub), {
    total: 3, occupied: 1, free: 1, timestamp: iso(T0),
    spots: [
      { id: 'A-01', state: 'free', ts: iso(T0) },
      { id: 'A-02', state: 'occupied', ts: iso(T0) },
      { id: 'A-03', state: 'unknown', ts: iso(T0) },
    ],
  });
  assert.deepEqual(B.toCityZoneSnapshot(null), { total: 0, occupied: 0, free: 0, timestamp: undefined, spots: [] });
  assert.deepEqual(B.toCityZoneSnapshot({}), { total: 0, occupied: 0, free: 0, timestamp: undefined, spots: [] });
  assert.deepEqual(B.toCityZoneSnapshot({ cells: 'nope', ts: iso(T0) }), { total: 0, occupied: 0, free: 0, timestamp: iso(T0), spots: [] });
});
