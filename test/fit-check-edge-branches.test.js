const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const fit = require("../src/lib/fit-check.js");

const srcPath = path.join(__dirname, "..", "src", "lib", "fit-check.js");
const source = fs.readFileSync(srcPath, "utf8");
const allTodos = fit.QUESTIONS.map((q) => q.todoHe);
const allIds = [
  "problem",
  "authority",
  "cameras",
  "network",
  "reception",
  "eligibility",
  "privacy",
  "metrics",
  "end",
];
const noteHe = "אין ציון ואין הבטחת התאמה — זו רשימה למה לברר בסיור.";

function loadInSandbox(sandbox) {
  vm.runInNewContext(source, sandbox, { filename: srcPath });
  return sandbox;
}

function assertUsableApi(api) {
  assert.equal(typeof api.toClarify, "function");
  assert.equal(api.QUESTIONS.length, 9);
  assert.equal(api.toClarify({}).items.length, 9);
  assert.equal(api.toClarify({ problem: "yes" }).items.length, 8);
  assert.equal(api.toClarify(null, "bogus").directionHe, api.LIMITS.unknown);
  assert.deepEqual(Array.from(api.QUESTIONS, (q) => q.id), allIds);
}

test("null, undefined and omitted answers give the full list with the unknown direction", () => {
  assert.deepEqual(fit.toClarify().items, allTodos);
  assert.deepEqual(fit.toClarify(undefined).items, allTodos);
  assert.deepEqual(fit.toClarify(null).items, allTodos);
  assert.deepEqual(fit.toClarify(null, undefined).items, allTodos);
  assert.equal(fit.toClarify(undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(null).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(null, null).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify().noteHe, noteHe);
  const withLimit = fit.toClarify(null, "install");
  assert.deepEqual(withLimit.items, allTodos);
  assert.equal(withLimit.directionHe, fit.LIMITS.install);
});

test("falsy and non-object answers never throw and give the full list", () => {
  for (const bad of ["", 0, false, NaN]) {
    assert.deepEqual(fit.toClarify(bad).items, allTodos, String(bad));
    assert.equal(fit.toClarify(bad).directionHe, fit.LIMITS.unknown, String(bad));
  }
  for (const bad of ["yes", "problem", 42, 1, true, ["yes"], () => "yes"]) {
    assert.deepEqual(fit.toClarify(bad).items, allTodos, String(bad));
  }
  assert.equal(fit.toClarify("yes", "video").directionHe, fit.LIMITS.video);
  assert.equal(fit.toClarify(42, "network").directionHe, fit.LIMITS.network);
});

test("null-prototype, inherited and named-property answers follow plain lookup", () => {
  const bare = Object.create(null);
  bare.problem = "yes";
  assert.equal(fit.toClarify(bare).items.length, 8);
  assert.equal(fit.toClarify(bare).items.includes(fit.QUESTIONS[0].todoHe), false);
  const inherited = Object.create({ problem: "yes", cameras: "yes" });
  assert.deepEqual(
    fit.toClarify(inherited).items,
    allTodos.filter((todo) => todo !== fit.QUESTIONS[0].todoHe && todo !== fit.QUESTIONS[2].todoHe),
  );
  const named = [];
  named.network = "yes";
  assert.equal(fit.toClarify(named).items.length, 8);
  assert.equal(fit.toClarify(named).items.includes(fit.QUESTIONS[3].todoHe), false);
});

test("only the exact primitive string yes removes an item, look-alikes stay", () => {
  const problemTodo = fit.QUESTIONS[0].todoHe;
  const lookAlikes = ["yess", "yes\n", "YES", "Yes", new String("yes"), { toString: () => "yes" }, ["yes"], true, 1];
  for (const value of lookAlikes) {
    const r = fit.toClarify({ problem: value });
    assert.equal(r.items.length, 9, String(value));
    assert.ok(r.items.includes(problemTodo), String(value));
  }
  assert.equal(fit.toClarify({ problem: "yes" }).items.length, 8);
  for (const value of ["YES", new String("yes")]) {
    const answers = {};
    for (const q of fit.QUESTIONS) answers[q.id] = value;
    assert.deepEqual(fit.toClarify(answers).items, allTodos);
  }
});

test("unknown, missing and look-alike limits fall back to the unknown direction", () => {
  for (const bad of ["bogus", "INSTALL", "Install", "install ", " install", "unknown ", "", " "]) {
    assert.equal(fit.toClarify({}, bad).directionHe, fit.LIMITS.unknown, JSON.stringify(bad));
  }
  assert.equal(fit.toClarify({}).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, null).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, NaN).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, 0).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, false).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(null, "bogus").directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify(undefined, undefined).directionHe, fit.LIMITS.unknown);
  assert.equal(fit.toClarify({}, "install").directionHe, fit.LIMITS.install);
  assert.equal(fit.toClarify({}, "unknown").directionHe, fit.LIMITS.unknown);
});

test("a limit key follows plain property lookup, including inherited members", () => {
  assert.equal(fit.toClarify({}, { toString: () => "install" }).directionHe, fit.LIMITS.install);
  assert.equal(fit.toClarify({}, ["video"]).directionHe, fit.LIMITS.video);
  assert.equal(fit.toClarify({}, "constructor").directionHe, Object);
  assert.equal(fit.toClarify({}, "toString").directionHe, Object.prototype.toString);
  assert.equal(fit.toClarify({}, "hasOwnProperty").directionHe, Object.prototype.hasOwnProperty);
  assert.equal(fit.toClarify({}, "valueOf").directionHe, Object.prototype.valueOf);
  assert.equal(fit.toClarify({}, "__proto__").directionHe, Object.prototype);
  assert.equal(typeof fit.toClarify({}, "constructor").directionHe, "function");
  assert.equal(typeof fit.toClarify({}, "__proto__").directionHe, "object");
});

test("the result shape is exact and calls neither share arrays nor mutate answers", () => {
  const frozen = Object.freeze({ problem: "yes", privacy: "unknown" });
  const frozenResult = fit.toClarify(frozen, "network");
  assert.deepEqual(frozenResult.items, allTodos.slice(1));
  assert.equal(frozenResult.directionHe, fit.LIMITS.network);
  assert.equal(frozenResult.noteHe, noteHe);
  for (const r of [frozenResult, fit.toClarify(null, null), fit.toClarify(undefined, "bogus"), fit.toClarify("", 0)]) {
    assert.deepEqual(Object.keys(r).sort(), ["directionHe", "items", "noteHe"]);
    assert.equal(Object.prototype.hasOwnProperty.call(r, "score"), false);
    assert.equal(r.noteHe, noteHe);
    assert.ok(Array.isArray(r.items));
  }
  const answers = { problem: "yes" };
  const first = fit.toClarify(answers, "install");
  assert.deepEqual(answers, { problem: "yes" });
  first.items.push("extra");
  const second = fit.toClarify(answers, "install");
  assert.equal(second.items.length, 8);
  assert.equal(second.items.includes("extra"), false);
  assert.notEqual(first.items, second.items);
});

test("browser load with self defined and no module sets PWFitCheck on self", () => {
  const fakeSelf = {};
  const sandbox = loadInSandbox({ self: fakeSelf });
  assert.equal(sandbox.PWFitCheck, undefined);
  assertUsableApi(fakeSelf.PWFitCheck);
  assert.deepEqual(Array.from(Object.keys(fakeSelf.PWFitCheck.LIMITS)), [
    "unknown",
    "install",
    "network",
    "video",
    "images",
  ]);
});

test("browser load with neither module nor self sets PWFitCheck on the global", () => {
  const sandbox = loadInSandbox({});
  assert.equal(sandbox.self, undefined);
  assertUsableApi(sandbox.PWFitCheck);
});

test("a module with falsy exports or a non-object module falls back to the global", () => {
  const emptyModule = {};
  const emptySelf = {};
  loadInSandbox({ self: emptySelf, module: emptyModule });
  assertUsableApi(emptySelf.PWFitCheck);
  assert.equal(emptyModule.exports, undefined);
  const nullExports = { exports: null };
  const nullSelf = {};
  loadInSandbox({ self: nullSelf, module: nullExports });
  assertUsableApi(nullSelf.PWFitCheck);
  assert.equal(nullExports.exports, null);
  const zeroExports = { exports: 0 };
  const zeroSelf = {};
  loadInSandbox({ self: zeroSelf, module: zeroExports });
  assertUsableApi(zeroSelf.PWFitCheck);
  assert.equal(zeroExports.exports, 0);
  const stringSelf = {};
  loadInSandbox({ self: stringSelf, module: "not-an-object" });
  assertUsableApi(stringSelf.PWFitCheck);
});

test("a truthy module.exports receives the api and the global stays untouched", () => {
  const cjsModule = { exports: {} };
  const fakeSelf = {};
  const sandbox = loadInSandbox({ self: fakeSelf, module: cjsModule });
  assertUsableApi(cjsModule.exports);
  assert.equal(fakeSelf.PWFitCheck, undefined);
  assert.equal(sandbox.PWFitCheck, undefined);
  const bareModule = { exports: {} };
  loadInSandbox({ module: bareModule });
  assertUsableApi(bareModule.exports);
});

test("a null module throws a TypeError when exports is read", () => {
  const sandbox = { self: {}, module: null };
  assert.throws(
    () => loadInSandbox(sandbox),
    (err) => err.name === "TypeError" && /exports/.test(err.message),
  );
  assert.equal(sandbox.PWFitCheck, undefined);
});
