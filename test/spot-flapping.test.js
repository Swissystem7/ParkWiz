const test = require('node:test');
const assert = require('node:assert/strict');

const { detectFlapping } = require('../src/lib/spot-flapping');

function makeAlternating(spotId, startState, timestamps) {
  let state = startState;
  return timestamps.map((ts) => {
    const ev = { spotId, state, ts };
    state = state === 'free' ? 'occupied' : 'free';
    return ev;
  });
}

test('stable spot with few state changes is not reported as flapping', () => {
  const events = [
    { spotId: 'A-01', state: 'free', ts: 1000 },
    { spotId: 'A-01', state: 'occupied', ts: 60000 },
    { spotId: 'A-01', state: 'free', ts: 120000 },
  ];
  assert.deepEqual(detectFlapping(events), []);
});

test('flapping spot exceeding threshold in default window is reported', () => {
  // 5 state changes in 50s (< 600s default window)
  const events = makeAlternating('B-02', 'free', [0, 10000, 20000, 30000, 40000, 50000]);
  assert.deepEqual(detectFlapping(events), [{ spotId: 'B-02', maxChanges: 5 }]);
});

test('spot exactly at threshold and exact window boundary is reported', () => {
  // 4 state changes at 1000, 201000, 401000, 601000 -> span is exactly 600000ms
  const atThreshold = makeAlternating('A-01', 'occupied', [0, 1000, 201000, 401000, 601000]);
  // 3 state changes -> below default minChanges (4)
  const belowThreshold = makeAlternating('A-02', 'occupied', [0, 1000, 2000, 3000]);
  assert.deepEqual(detectFlapping([...atThreshold, ...belowThreshold]), [
    { spotId: 'A-01', maxChanges: 4 },
  ]);
});

test('changes spread beyond the sliding window are not reported as flapping', () => {
  // 5 total changes, each 250000ms apart: any 600000ms window holds at most 3 changes
  const events = makeAlternating(
    'C-01',
    'free',
    [0, 250000, 500000, 750000, 1000000, 1250000]
  );
  assert.deepEqual(detectFlapping(events), []);
});

test('repeated identical states are ignored and do not count as changes', () => {
  const events = [
    { spotId: 'A-03', state: 'free', ts: 0 },
    { spotId: 'A-03', state: 'free', ts: 1000 },
    { spotId: 'A-03', state: 'occupied', ts: 2000 },
    { spotId: 'A-03', state: 'occupied', ts: 3000 },
    { spotId: 'A-03', state: 'occupied', ts: 4000 },
    { spotId: 'A-03', state: 'free', ts: 5000 },
    { spotId: 'A-03', state: 'free', ts: 6000 },
    { spotId: 'A-03', state: 'occupied', ts: 7000 },
  ];
  // Only 3 real transitions: free->occupied, occupied->free, free->occupied
  assert.deepEqual(detectFlapping(events), []);
});

test('invalid events are ignored without breaking valid spot detection', () => {
  const valid = makeAlternating('D-01', 'free', [0, 1000, 2000, 3000, 4000]);
  const invalid = [
    null,
    undefined,
    'not-an-object',
    { spotId: '', state: 'free', ts: 500 },
    { spotId: '   ', state: 'occupied', ts: 600 },
    { spotId: 'D-01', state: 'uncertain', ts: 1500 },
    { spotId: 'D-01', state: 'FREE', ts: 2500 },
    { spotId: 'D-01', state: 'free', ts: Number.NaN },
    { spotId: 'D-01', state: 'occupied', ts: Number.POSITIVE_INFINITY },
    { spotId: 'D-01', state: 'free', ts: '3500' },
    { state: 'occupied', ts: 4500 },
  ];
  assert.deepEqual(detectFlapping([...invalid, ...valid]), [{ spotId: 'D-01', maxChanges: 4 }]);
});

test('unsorted input is sorted by timestamp per spot before counting changes', () => {
  const events = [
    { spotId: 'E-01', state: 'free', ts: 4000 },
    { spotId: 'E-01', state: 'occupied', ts: 1000 },
    { spotId: 'E-01', state: 'occupied', ts: 3000 },
    { spotId: 'E-01', state: 'free', ts: 0 },
    { spotId: 'E-01', state: 'free', ts: 2000 },
  ];
  assert.deepEqual(detectFlapping(events), [{ spotId: 'E-01', maxChanges: 4 }]);
});

test('custom windowMs and minChanges options override defaults', () => {
  // Changes at 1000, 2000, 5000 (3 changes total; 2 within 1000ms, 3 within 4000ms)
  const events = makeAlternating('F-01', 'free', [0, 1000, 2000, 5000]);
  assert.deepEqual(detectFlapping(events, { windowMs: 1000, minChanges: 3 }), []);
  assert.deepEqual(detectFlapping(events, { windowMs: 1000, minChanges: 2 }), [
    { spotId: 'F-01', maxChanges: 2 },
  ]);
  assert.deepEqual(detectFlapping(events, { windowMs: 4000, minChanges: 3 }), [
    { spotId: 'F-01', maxChanges: 3 },
  ]);
});

test('results are sorted by maxChanges descending then spotId ascending', () => {
  const events = [
    ...makeAlternating('B-02', 'free', [0, 1000, 2000, 3000, 4000]), // 4 changes
    ...makeAlternating('A-01', 'free', [0, 1000, 2000, 3000, 4000]), // 4 changes
    ...makeAlternating('C-03', 'free', [0, 1000, 2000, 3000, 4000, 5000, 6000]), // 6 changes
    ...makeAlternating('A-02', 'free', [0, 1000, 2000, 3000, 4000, 5000]), // 5 changes
  ];
  assert.deepEqual(detectFlapping(events), [
    { spotId: 'C-03', maxChanges: 6 },
    { spotId: 'A-02', maxChanges: 5 },
    { spotId: 'A-01', maxChanges: 4 },
    { spotId: 'B-02', maxChanges: 4 },
  ]);
});

test('empty or non-array input returns an empty array', () => {
  assert.deepEqual(detectFlapping([]), []);
  assert.deepEqual(detectFlapping(null), []);
  assert.deepEqual(detectFlapping(undefined), []);
  assert.deepEqual(detectFlapping('events'), []);
  assert.deepEqual(detectFlapping({ spotId: 'A-01', state: 'free', ts: 0 }), []);
});

test('input events array, event objects, and options are not mutated', () => {
  const events = [
    { spotId: 'G-01', state: 'free', ts: 4000 },
    { spotId: 'G-01', state: 'occupied', ts: 1000 },
    { spotId: 'G-01', state: 'occupied', ts: 3000 },
    { spotId: 'G-01', state: 'free', ts: 0 },
    { spotId: 'G-01', state: 'free', ts: 2000 },
  ];
  const snapshot = structuredClone(events);
  const opts = { windowMs: 10000, minChanges: 4 };
  const optsSnapshot = structuredClone(opts);

  const result = detectFlapping(events, opts);
  assert.deepEqual(result, [{ spotId: 'G-01', maxChanges: 4 }]);
  assert.deepEqual(events, snapshot);
  assert.deepEqual(opts, optsSnapshot);
});

test('spots with equal change counts are ordered by spot id', () => {
  const ts = [0, 10000, 20000, 30000, 40000, 50000];
  const events = [
    ...makeAlternating('C-03', 'free', ts),
    ...makeAlternating('A-01', 'free', ts),
    ...makeAlternating('B-02', 'free', ts),
  ];
  assert.deepEqual(
    detectFlapping(events).map((f) => f.spotId),
    ['A-01', 'B-02', 'C-03'],
  );
});
