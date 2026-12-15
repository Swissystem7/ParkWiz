const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const occ = require('../src/lib/occupancy');
const cmp = require('../src/lib/compare');

const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

// Remove whatever a test installed, then put back the runtime's own descriptor when it had one.
function restoreLocalStorage() {
  delete globalThis.localStorage;
  const original = originalDescriptor ? { localStorage: originalDescriptor } : {};
  Object.defineProperties(globalThis, original);
}

afterEach(() => {
  restoreLocalStorage();
});

function createMockStorage(options = {}) {
  const store = new Map();
  const getCalls = [];
  const setCalls = [];
  return {
    _store: store,
    getCalls,
    setCalls,
    getItem(key) {
      getCalls.push(String(key));
      if (options.throwGet) {
        const err = new Error('SecurityError: storage access denied');
        err.name = 'SecurityError';
        throw err;
      }
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    setItem(key, value) {
      setCalls.push([String(key), String(value)]);
      if (options.throwSet) {
        const err = new Error('QuotaExceededError: storage quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      store.set(String(key), String(value));
    },
  };
}

const rawPairs = [
  { ts: '2026-08-12T08:00:00Z', street: 'הרצל', total: 10, systemOccupied: 7, manualOccupied: 5 },
  { ts: '2026-08-12T09:00:00Z', street: 'הרצל', total: 10, systemOccupied: 3, manualOccupied: 3 },
];

test('loadStoredPairs: empty storage gives []', () => {
  const mockStorage = createMockStorage();
  globalThis.localStorage = mockStorage;

  assert.deepEqual(cmp.loadStoredPairs(), []);
});

test('savePairs then loadStoredPairs: returns pairs equal to parsePairs of the same JSON', () => {
  const mockStorage = createMockStorage();
  globalThis.localStorage = mockStorage;

  cmp.savePairs(rawPairs);

  const expected = cmp.parsePairs(JSON.stringify(rawPairs));
  assert.equal(expected.length, 2);
  assert.deepEqual(cmp.loadStoredPairs(), expected);
});

test('loadStoredPairs and savePairs: use occ.LS.pairs as the storage key', () => {
  const mockStorage = createMockStorage();
  globalThis.localStorage = mockStorage;

  assert.equal(occ.LS.pairs, 'pw_pilot_pairs');

  cmp.savePairs(rawPairs);
  assert.deepEqual(mockStorage.setCalls, [[occ.LS.pairs, JSON.stringify(rawPairs)]]);
  assert.equal(mockStorage.getItem(occ.LS.pairs), JSON.stringify(rawPairs));

  mockStorage.getCalls.length = 0;
  cmp.loadStoredPairs();
  assert.deepEqual(mockStorage.getCalls, [occ.LS.pairs]);
});

test('loadStoredPairs: getItem that throws gives []', () => {
  const mockStorage = createMockStorage({ throwGet: true });
  globalThis.localStorage = mockStorage;

  assert.deepEqual(cmp.loadStoredPairs(), []);
});

test('savePairs: setItem that throws does not throw out of savePairs', () => {
  const mockStorage = createMockStorage({ throwSet: true });
  globalThis.localStorage = mockStorage;

  assert.doesNotThrow(() => {
    cmp.savePairs(rawPairs);
  });
});
