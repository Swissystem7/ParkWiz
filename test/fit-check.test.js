const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const fit = require("../src/lib/fit-check.js");

test("with no answers every digest item is on the to-clarify list", () => {
  const r = fit.toClarify({});
  assert.equal(r.items.length, fit.QUESTIONS.length);
  assert.equal(fit.QUESTIONS.length, 9);
  assert.match(r.directionHe, /לברר עם IT/);
});

test("'no' and 'unknown' stay on the list, only 'yes' is removed", () => {
  const answers = {};
  for (const q of fit.QUESTIONS) answers[q.id] = "yes";
  answers.eligibility = "no";
  answers.privacy = "unknown";
  const r = fit.toClarify(answers, "install");
  assert.deepEqual(r.items, [fit.QUESTIONS[5].todoHe, fit.QUESTIONS[6].todoHe]);
  assert.match(r.items[0], /פנוי/);
  assert.match(r.directionHe, /אין צורך להתקין/);
});

test("each IT limit gives its own direction and none gives a score", () => {
  const seen = new Set();
  for (const k of Object.keys(fit.LIMITS)) {
    const r = fit.toClarify({}, k);
    seen.add(r.directionHe);
    assert.match(r.noteHe, /אין ציון/);
    assert.equal(Object.keys(r).includes("score"), false);
  }
  assert.equal(seen.size, Object.keys(fit.LIMITS).length);
});

test("meeting-ops page wires the fit check and keeps the original fields", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "demo/meeting-ops.html"), "utf8");
  assert.match(html, /src="\.\.\/src\/lib\/fit-check\.js"/);
  for (const id of ["camType", "zone", "compatBtn", "compatOut", "fitQs", "fitLimit", "fitList"]) assert.match(html, new RegExp('id="' + id + '"'));
});

test("undefined, null and omitted answers give the full to-clarify list", () => {
  const all = fit.QUESTIONS.map((q) => q.todoHe);
  assert.deepEqual(fit.toClarify().items, all);
  assert.deepEqual(fit.toClarify(undefined).items, all);
  assert.deepEqual(fit.toClarify(null).items, all);
  assert.deepEqual(fit.toClarify(undefined, "install").items, all);
  assert.deepEqual(fit.toClarify(null, "install").items, all);
  assert.equal(fit.toClarify(undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(null).directionHe, fit.LIMITS.unknown);
});

test("an empty object and empty non-object answers give the full list", () => {
  const all = fit.QUESTIONS.map((q) => q.todoHe);
  assert.deepEqual(fit.toClarify({}).items, all);
  for (const bad of ["", 0, false]) {
    assert.deepEqual(fit.toClarify(bad).items, all, String(bad));
    assert.equal(fit.toClarify(bad).directionHe, fit.LIMITS.unknown);
  }
});

test("answers that are not plain objects give the full list and do not throw", () => {
  const all = fit.QUESTIONS.map((q) => q.todoHe);
  for (const bad of ["yes", "problem", 42, 1, true]) {
    assert.deepEqual(fit.toClarify(bad).items, all, String(bad));
  }
  assert.deepEqual(fit.toClarify(["yes"]).items, all);
  assert.deepEqual(fit.toClarify("yes", "video").items, all);
  assert.equal(fit.toClarify("yes", "video").directionHe, fit.LIMITS.video);
  assert.equal(fit.toClarify(42, "network").directionHe, fit.LIMITS.network);
});

test("unknown extra keys in answers are ignored", () => {
  const all = fit.QUESTIONS.map((q) => q.todoHe);
  assert.deepEqual(fit.toClarify({ bogus: "yes", extra: "yes", unknown: "yes" }).items, all);
  const r = fit.toClarify({ problem: "yes", cameras: "yes", bogus: "yes", extra: 1, another: true });
  assert.deepEqual(r.items, [
    fit.QUESTIONS[1].todoHe,
    fit.QUESTIONS[3].todoHe,
    fit.QUESTIONS[4].todoHe,
    fit.QUESTIONS[5].todoHe,
    fit.QUESTIONS[6].todoHe,
    fit.QUESTIONS[7].todoHe,
    fit.QUESTIONS[8].todoHe,
  ]);
  assert.equal(r.items.length, 7);
});

test("only the exact string yes removes an item, every other value stays", () => {
  const problemTodo = fit.QUESTIONS[0].todoHe;
  const nonYes = ["no", "unknown", true, 1, "YES", "Yes", " yes", "yes ", 0, "", null, undefined];
  for (const value of nonYes) {
    const r = fit.toClarify({ problem: value });
    assert.equal(r.items.length, fit.QUESTIONS.length, String(value));
    assert.ok(r.items.includes(problemTodo), String(value));
  }
  assert.equal(fit.toClarify({ problem: [] }).items.length, fit.QUESTIONS.length);
  assert.equal(fit.toClarify({ problem: {} }).items.length, fit.QUESTIONS.length);
  assert.equal(fit.toClarify({ problem: "yes" }).items.includes(problemTodo), false);
  assert.equal(fit.toClarify({ problem: "yes" }).items.length, fit.QUESTIONS.length - 1);
  for (const value of ["no", "unknown", true, 1, "YES"]) {
    const answers = {};
    for (const q of fit.QUESTIONS) answers[q.id] = value;
    const r = fit.toClarify(answers);
    assert.equal(r.items.length, fit.QUESTIONS.length, String(value));
    assert.deepEqual(r.items, fit.QUESTIONS.map((q) => q.todoHe), String(value));
  }
});

test("a single yes removes only that question and all yes removes everything", () => {
  for (const q of fit.QUESTIONS) {
    const r = fit.toClarify({ [q.id]: "yes" });
    assert.equal(r.items.length, fit.QUESTIONS.length - 1, q.id);
    assert.equal(r.items.includes(q.todoHe), false, q.id);
  }
  const allYes = {};
  for (const q of fit.QUESTIONS) allYes[q.id] = "yes";
  const done = fit.toClarify(allYes, "images");
  assert.deepEqual(done.items, []);
  assert.equal(done.directionHe, fit.LIMITS.images);
  assert.match(done.noteHe, /אין ציון/);
});

test("each known limit returns its own direction text", () => {
  for (const key of Object.keys(fit.LIMITS)) {
    assert.equal(fit.toClarify({}, key).directionHe, fit.LIMITS[key], key);
    assert.equal(fit.toClarify({ problem: "yes" }, key).directionHe, fit.LIMITS[key], key);
  }
  assert.equal(fit.toClarify({}, "unknown").directionHe, fit.LIMITS.unknown);
});

test("an unknown, empty or missing limit falls back to the unknown direction", () => {
  for (const bad of ["bogus", "does-not-exist", "UNKNOWN", "Install", "unknown ", "", " "]) {
    assert.equal(fit.toClarify({}, bad).directionHe, fit.LIMITS.unknown, JSON.stringify(bad));
  }
  assert.equal(fit.toClarify({}).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, null).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, "").directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, 0).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, false).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(undefined, undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(null, null).directionHe, fit.LIMITS.unknown);
});

test("the returned items always follow the QUESTIONS order", () => {
  const all = fit.QUESTIONS.map((q) => q.todoHe);
  assert.deepEqual(fit.toClarify({}).items, all);
  const reversed = {};
  for (const q of [...fit.QUESTIONS].reverse()) reversed[q.id] = "no";
  assert.deepEqual(fit.toClarify(reversed).items, all);
  const r = fit.toClarify({ end: "yes", problem: "yes", metrics: "yes" });
  assert.deepEqual(r.items, [
    fit.QUESTIONS[1].todoHe,
    fit.QUESTIONS[2].todoHe,
    fit.QUESTIONS[3].todoHe,
    fit.QUESTIONS[4].todoHe,
    fit.QUESTIONS[5].todoHe,
    fit.QUESTIONS[6].todoHe,
  ]);
  const mid = fit.toClarify({ reception: "yes" });
  assert.deepEqual(mid.items, all.filter((t) => t !== fit.QUESTIONS[4].todoHe));
});

test("the result always contains noteHe and never a score", () => {
  const cases = [
    fit.toClarify(),
    fit.toClarify(undefined, undefined),
    fit.toClarify(null, "bogus"),
    fit.toClarify({}, "install"),
    fit.toClarify({ problem: "yes" }, "video"),
    fit.toClarify("yes", ""),
    fit.toClarify(42, null),
  ];
  const allYes = {};
  for (const q of fit.QUESTIONS) allYes[q.id] = "yes";
  cases.push(fit.toClarify(allYes, "images"));
  for (const r of cases) {
    assert.equal(typeof r.noteHe, "string");
    assert.ok(r.noteHe.length > 0);
    assert.match(r.noteHe, /אין ציון/);
    assert.equal(Object.prototype.hasOwnProperty.call(r, "score"), false);
    assert.deepEqual(Object.keys(r).sort(), ["directionHe", "items", "noteHe"]);
    assert.ok(Array.isArray(r.items));
    assert.equal(typeof r.directionHe, "string");
    assert.ok(r.directionHe.length > 0);
  }
});

test("QUESTIONS and LIMITS tables keep their ids, keys and text", () => {
  assert.deepEqual(fit.QUESTIONS.map((q) => q.id), [
    "problem",
    "authority",
    "cameras",
    "network",
    "reception",
    "eligibility",
    "privacy",
    "metrics",
    "end",
  ]);
  assert.equal(new Set(fit.QUESTIONS.map((q) => q.id)).size, fit.QUESTIONS.length);
  assert.equal(new Set(fit.QUESTIONS.map((q) => q.todoHe)).size, fit.QUESTIONS.length);
  for (const q of fit.QUESTIONS) {
    assert.deepEqual(Object.keys(q), ["id", "qHe", "todoHe"], q.id);
    assert.equal(typeof q.qHe, "string", q.id);
    assert.ok(q.qHe.length > 0, q.id);
    assert.equal(typeof q.todoHe, "string", q.id);
    assert.ok(q.todoHe.length > 0, q.id);
  }
  assert.deepEqual(Object.keys(fit.LIMITS), ["unknown", "install", "network", "video", "images"]);
  for (const key of Object.keys(fit.LIMITS)) {
    assert.equal(typeof fit.LIMITS[key], "string", key);
    assert.ok(fit.LIMITS[key].length > 0, key);
  }
  assert.equal(new Set(Object.values(fit.LIMITS)).size, Object.keys(fit.LIMITS).length);
});
