'use strict';
const test = require('node:test');
const assert = require('assert/strict');
const { createCityZoneConnector } = require('../src/lib/cityzone-connector.js');

test('pushOccupancy: numeric ts throws TypeError "CityZone: ts must be a string"', () => {
  const c = createCityZoneConnector();
  assert.throws(
    () => c.pushOccupancy('lot-1', { total: 2, occupied: 1, ts: 123 }),
    { name: 'TypeError', message: 'CityZone: ts must be a string' },
  );
});

test('pushOccupancy: object timestamp throws TypeError "CityZone: timestamp must be a string"', () => {
  const c = createCityZoneConnector();
  assert.throws(
    () => c.pushOccupancy('lot-1', { total: 2, occupied: 1, timestamp: {} }),
    { name: 'TypeError', message: 'CityZone: timestamp must be a string' },
  );
});

test('pushOccupancy: numeric spot.ts throws TypeError "CityZone: spot.ts must be a string"', () => {
  const c = createCityZoneConnector();
  assert.throws(
    () => c.pushOccupancy('lot-1', {
      total: 2, occupied: 1,
      spots: [{ id: 'A1', state: 'free', ts: 5 }],
    }),
    { name: 'TypeError', message: 'CityZone: spot.ts must be a string' },
  );
});

test('pushOccupancy: invalid spot.state throws TypeError listing allowed states', () => {
  const c = createCityZoneConnector();
  assert.throws(
    () => c.pushOccupancy('lot-1', {
      total: 2, occupied: 1,
      spots: [{ id: 'A1', state: 'broken' }],
    }),
    {
      name: 'TypeError',
      message: 'CityZone: spot.state must be one of free, occupied, unknown, reserved, disabled',
    },
  );
});

test('pushOccupancy: valid spot ts string passes and recorded call carries that ts', () => {
  const c = createCityZoneConnector();
  const res = c.pushOccupancy('lot-1', {
    total: 2, occupied: 1,
    spots: [{ id: 'A1', state: 'free', ts: '2026-10-29T00:00:00Z' }],
  });
  assert.deepEqual(res, { accepted: true });
  assert.deepEqual(c.transport.calls, [{
    method: 'pushOccupancy', lotId: 'lot-1',
    payload: {
      total: 2, occupied: 1,
      spots: [{ id: 'A1', state: 'free', ts: '2026-10-29T00:00:00Z' }],
    },
  }]);
});
