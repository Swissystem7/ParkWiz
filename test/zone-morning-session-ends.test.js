import test from "node:test";
import assert from "node:assert/strict";
import { zoneMorningSessionEnds } from "../src/lib/zone-morning-session-ends.js";

test("basic counting and summing per zone", () => {
  const sessions = [
    { zone: "A", endHour: 7, durationMinutes: 10 },
    { zone: "A", endHour: 8, durationMinutes: 20 },
    { zone: "B", endHour: 9, durationMinutes: 15 },
  ];
  const expected = [
    { zone: "A", ends: 2, totalMinutes: 30 },
    { zone: "B", ends: 1, totalMinutes: 15 },
  ];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), expected);
});

test("boundary hours: include 6, exclude 12", () => {
  const sessions = [
    { zone: "C", endHour: 6, durationMinutes: 5 },
    { zone: "C", endHour: 11, durationMinutes: 7 },
    { zone: "C", endHour: 12, durationMinutes: 9 }, // should be ignored
  ];
  const expected = [{ zone: "C", ends: 2, totalMinutes: 12 }];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), expected);
});

test("hour outside morning window is ignored", () => {
  const sessions = [{ zone: "D", endHour: 5, durationMinutes: 10 }];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), []);
});

test("negative duration is ignored", () => {
  const sessions = [{ zone: "E", endHour: 8, durationMinutes: -5 }];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), []);
});

test("non‑integer endHour is ignored", () => {
  const sessions = [{ zone: "F", endHour: 8.5, durationMinutes: 10 }];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), []);
});

test("missing or empty zone is ignored", () => {
  const sessions = [
    { zone: "", endHour: 8, durationMinutes: 10 },
    { endHour: 9, durationMinutes: 10 },
  ];
  assert.deepStrictEqual(zoneMorningSessionEnds(sessions), []);
});

test("empty input array returns empty array", () => {
  assert.deepStrictEqual(zoneMorningSessionEnds([]), []);
});

test("non‑array input returns empty array", () => {
  assert.deepStrictEqual(zoneMorningSessionEnds(null), []);
  assert.deepStrictEqual(zoneMorningSessionEnds(undefined), []);
  assert.deepStrictEqual(zoneMorningSessionEnds({}), []);
});

test("input array is not mutated", () => {
  const sessions = [{ zone: "G", endHour: 7, durationMinutes: 10 }];
  const copy = JSON.parse(JSON.stringify(sessions));
  zoneMorningSessionEnds(sessions);
  assert.deepStrictEqual(sessions, copy);
});
