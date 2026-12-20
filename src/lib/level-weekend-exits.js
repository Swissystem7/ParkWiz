/* eslint-disable no-var */
/* eslint-disable strict */
// Splits parking exits into weekend and weekday counts per level.
// Pure function, no side‑effects, suitable for Node/CommonJS.

/** 
 * Compute weekend vs. weekday exit counts per parking level.
 *
 * @param {Array<{level:any, endWeekday:any}>} sessions - Array of exit records.
 *   Each record must contain a `level` (string or finite number) and an
 *   `endWeekday` integer in the range 0‑6 where 0 = Sunday.
 *   Friday (5) and Saturday (6) are considered weekend days.
 * @returns {Array<{level:string, weekend:number, weekday:number}>}
 *   Sorted by `level` ascending (lexicographically).
 *   Invalid records are ignored. Non‑array input yields an empty array.
 */
function levelWeekendExits(sessions) {
  if (!Array.isArray(sessions)) return [];

  const map = new Map(); // level string -> { weekend:0, weekday:0 }

  for (const rec of sessions) {
    if (!rec || typeof rec !== 'object') continue;

    // Normalise level to a non‑empty string.
    let lvl = rec.level;
    if (typeof lvl === 'number' && Number.isFinite(lvl)) {
      lvl = String(lvl);
    } else if (typeof lvl === 'string') {
      lvl = lvl.trim();
    } else {
      continue; // invalid level
    }
    if (!lvl) continue; // empty after trim\n+\n+    // Validate endWeekday.
    const wd = rec.endWeekday;
    if (!Number.isInteger(wd) || wd < 0 || wd > 6) continue;\n+\n+    const isWeekend = wd === 5 || wd === 6;\n+    if (!map.has(lvl)) map.set(lvl, { weekend: 0, weekday: 0 });\n+    const cnt = map.get(lvl);\n+    if (isWeekend) cnt.weekend += 1; else cnt.weekday += 1;\n+  }\n+\n+  // Convert map to sorted array.\n+  const result = Array.from(map.entries()).map(([level, { weekend, weekday }]) => ({\n+    level,\n+    weekend,\n+    weekday,\n+  }));\n+  result.sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : 0));\n+  return result;\n+}\n+\n+module.exports = { levelWeekendExits };\n*** End of File ***\n--- /dev/null
++ test/level-weekend-exits.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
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
