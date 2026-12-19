const { test } = require("node:test");
const assert = require("node:assert/strict");
const calc = require("../src/lib/results-calc.js");

const NO_INPUT = { ok: false, textHe: "עדיין לא הוזנו נתונים — אין תוצאה להציג." };
const BAD_INPUT = { ok: false, textHe: "בדקו את ההזנה: צריך לפחות התראה אחת שנבדקה, והנכונות לא מעל הנבדקות." };

test("a missing input object gives no result", () => {
  assert.deepEqual(calc.alerts(), NO_INPUT);
  assert.deepEqual(calc.alerts(undefined), NO_INPUT);
  assert.deepEqual(calc.alerts(null), NO_INPUT);
});

test("empty-string fields give no result", () => {
  for (const input of [{ checked: "", correct: 5, missed: 1 }, { checked: 10, correct: "", missed: 1 }, { checked: 10, correct: 5, missed: "" }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("null fields give no result", () => {
  for (const input of [{ checked: null, correct: 5, missed: 1 }, { checked: 10, correct: null, missed: 1 }, { checked: 10, correct: 5, missed: null }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("undefined and missing fields give no result", () => {
  for (const input of [{ checked: undefined, correct: 5, missed: 1 }, { checked: 10, correct: undefined, missed: 1 }, { checked: 10, correct: 5, missed: undefined }, {}, { checked: 10, correct: 9 }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("negative values give no result", () => {
  for (const input of [{ checked: -1, correct: 0, missed: 0 }, { checked: 10, correct: -1, missed: 0 }, { checked: 10, correct: 5, missed: -1 }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("fractional values give no result", () => {
  for (const input of [{ checked: 2.5, correct: 1, missed: 0 }, { checked: 10, correct: 1.5, missed: 0 }, { checked: 10, correct: 5, missed: 0.5 }, { checked: "2.5", correct: 1, missed: 0 }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("non-numeric values give no result", () => {
  for (const input of [{ checked: "abc", correct: 5, missed: 0 }, { checked: 10, correct: "x", missed: 0 }, { checked: 10, correct: 5, missed: "nope" }, { checked: NaN, correct: 0, missed: 0 }, { checked: 10, correct: Infinity, missed: 0 }]) {
    assert.deepEqual(calc.alerts(input), NO_INPUT);
  }
});

test("checked below 1 is rejected as a bad entry", () => {
  for (const input of [{ checked: 0, correct: 0, missed: 0 }, { checked: 0, correct: 0, missed: 5 }, { checked: "0", correct: "0", missed: "0" }]) {
    assert.deepEqual(calc.alerts(input), BAD_INPUT);
  }
});

test("correct above checked is rejected as a bad entry", () => {
  for (const input of [{ checked: 5, correct: 6, missed: 0 }, { checked: 1, correct: 2, missed: 3 }]) {
    assert.deepEqual(calc.alerts(input), BAD_INPUT);
  }
});

test("exactly one checked alert is enough to produce a result", () => {
  const r = calc.alerts({ checked: 1, correct: 1, missed: 0 });
  assert.deepEqual(r, { ok: true, precision: 100, recall: 100, falseFree: 0, meetsPrecision: true, meetsRecall: true });
});

test("correct and missed both zero gives a null recall", () => {
  const r = calc.alerts({ checked: 10, correct: 0, missed: 0 });
  assert.equal(r.ok, true);
  assert.equal(r.precision, 0);
  assert.equal(r.recall, null);
  assert.equal(r.falseFree, 10);
  assert.equal(r.meetsPrecision, false);
  assert.equal(r.meetsRecall, false);
  const one = calc.alerts({ checked: 1, correct: 0, missed: 0 });
  assert.equal(one.precision, 0);
  assert.equal(one.recall, null);
  assert.equal(one.falseFree, 1);
  assert.equal(one.meetsRecall, false);
});

test("zero correct with missed spots gives a zero recall, not null", () => {
  const r = calc.alerts({ checked: 1, correct: 0, missed: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.precision, 0);
  assert.equal(r.recall, 0);
  assert.equal(r.falseFree, 1);
  assert.equal(r.meetsPrecision, false);
  assert.equal(r.meetsRecall, false);
});

test("values exactly at both proposed targets meet both targets", () => {
  const r = calc.alerts({ checked: 450, correct: 441, missed: 49 });
  assert.equal(r.ok, true);
  assert.equal(r.precision, 98);
  assert.equal(r.recall, 90);
  assert.equal(r.falseFree, 9);
  assert.equal(r.meetsPrecision, true);
  assert.equal(r.meetsRecall, true);
});

test("precision exactly at target meets precision but recall below target does not meet recall", () => {
  const r = calc.alerts({ checked: 50, correct: 49, missed: 6 });
  assert.equal(r.precision, 98);
  assert.equal(r.recall, 89.1);
  assert.equal(r.falseFree, 1);
  assert.equal(r.meetsPrecision, true);
  assert.equal(r.meetsRecall, false);
});

test("recall exactly at target meets recall but precision below target does not meet precision", () => {
  const r = calc.alerts({ checked: 100, correct: 90, missed: 10 });
  assert.equal(r.precision, 90);
  assert.equal(r.recall, 90);
  assert.equal(r.falseFree, 10);
  assert.equal(r.meetsPrecision, false);
  assert.equal(r.meetsRecall, true);
  const justBelow = calc.alerts({ checked: 100, correct: 97, missed: 3 });
  assert.equal(justBelow.precision, 97);
  assert.equal(justBelow.recall, 97);
  assert.equal(justBelow.meetsPrecision, false);
  assert.equal(justBelow.meetsRecall, true);
});
