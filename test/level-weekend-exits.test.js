/* eslint-disable no-var */
const test = require("node:test");
const assert = require("node:assert/strict");
const { levelWeekendExits } = require('../src/lib/level-weekend-exits');

test('basic weekend and weekday counting per level', () => {
  const sessions = [
    { level: 'L1', endWeekday: 5 }, // Friday – weekend
    { level: 'L1', endWeekday: 2 }, // Tuesday – weekday
    { level: 'L2', endWeekday: 6 }, // Saturday – weekend
    { level: 'L2', endWeekday: 0 }, // Sunday – weekday
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [
    { level: 'L1', weekend: 1, weekday: 1 },
    { level: 'L2', weekend: 1, weekday: 1 },
  ]);
});

test('Friday and Saturday are weekend, Sunday is weekday', () => {
  const sessions = [
    { level: 'A', endWeekday: 5 },
    { level: 'A', endWeekday: 6 },
    { level: 'A', endWeekday: 0 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [{ level: 'A', weekend: 2, weekday: 1 }]);
});

test('ignore out‑of‑range weekdays', () => {
  const sessions = [
    { level: 'B', endWeekday: -1 },
    { level: 'B', endWeekday: 7 },
    { level: 'B', endWeekday: 3 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [{ level: 'B', weekend: 0, weekday: 1 }]);
});

test('ignore non‑integer weekdays', () => {
  const sessions = [
    { level: 'C', endWeekday: 2.5 },
    { level: 'C', endWeekday: 4 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [{ level: 'C', weekend: 0, weekday: 1 }]);
});

test('ignore records missing level', () => {
  const sessions = [
    { endWeekday: 1 },
    { level: '', endWeekday: 2 },
    { level: null, endWeekday: 3 },
    { level: 'D', endWeekday: 1 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [{ level: 'D', weekend: 0, weekday: 1 }]);
});

test('numeric level is stringified', () => {
  const sessions = [
    { level: 10, endWeekday: 5 },
    { level: 2, endWeekday: 1 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out, [
    { level: '10', weekend: 1, weekday: 0 },
    { level: '2', weekend: 0, weekday: 1 },
  ]);
});

test('output is sorted by level ascending', () => {
  const sessions = [
    { level: 'Z', endWeekday: 1 },
    { level: 'A', endWeekday: 5 },
    { level: 'M', endWeekday: 2 },
  ];
  const out = levelWeekendExits(sessions);
  assert.deepStrictEqual(out.map((r) => r.level), ['A', 'M', 'Z']);
});

test('empty array returns empty result', () => {
  assert.deepStrictEqual(levelWeekendExits([]), []);
});

test('non‑array input returns empty result', () => {
  assert.deepStrictEqual(levelWeekendExits(null), []);
  assert.deepStrictEqual(levelWeekendExits(undefined), []);
  assert.deepStrictEqual(levelWeekendExits({}), []);
});

test('input array is not mutated', () => {
  const sessions = [{ level: 'X', endWeekday: 5 }];
  const copy = JSON.parse(JSON.stringify(sessions));
  levelWeekendExits(sessions);
  assert.deepStrictEqual(sessions, copy);
});
