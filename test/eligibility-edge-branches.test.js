const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const el = require("../src/lib/eligibility.js");

const SOURCE = fs.readFileSync(
  path.join(__dirname, "..", "src/lib/eligibility.js"),
  "utf8",
);

const loadInSandbox = (sandbox) => {
  vm.createContext(sandbox);
  vm.runInContext(SOURCE, sandbox);
  return sandbox;
};

test("ALLOWED pins the exact kind table", () => {
  assert.deepEqual(el.ALLOWED, {
    regular: ["visitor", "reserved", "ev", "accessible"],
    reserved: ["reserved"],
    ev: ["ev"],
    accessible: ["accessible"],
  });
});

test("isAllowed: special kinds allow only their own driver type", () => {
  assert.equal(el.isAllowed("reserved", "reserved"), true);
  assert.equal(el.isAllowed("reserved", "visitor"), false);
  assert.equal(el.isAllowed("reserved", "ev"), false);
  assert.equal(el.isAllowed("reserved", "accessible"), false);
  assert.equal(el.isAllowed("ev", "ev"), true);
  assert.equal(el.isAllowed("ev", "visitor"), false);
  assert.equal(el.isAllowed("ev", "reserved"), false);
  assert.equal(el.isAllowed("ev", "accessible"), false);
  assert.equal(el.isAllowed("accessible", "accessible"), true);
  assert.equal(el.isAllowed("accessible", "visitor"), false);
  assert.equal(el.isAllowed("accessible", "reserved"), false);
  assert.equal(el.isAllowed("accessible", "ev"), false);
});

test("isAllowed: regular spots allow every known driver type", () => {
  for (const user of ["visitor", "reserved", "ev", "accessible"]) {
    assert.equal(el.isAllowed("regular", user), true);
  }
});

test("isAllowed: unknown, empty and null kinds allow nobody", () => {
  for (const user of ["visitor", "reserved", "ev", "accessible"]) {
    assert.equal(el.isAllowed("vip", user), false);
    assert.equal(el.isAllowed("unknown", user), false);
    assert.equal(el.isAllowed("", user), false);
    assert.equal(el.isAllowed(null, user), false);
    assert.equal(el.isAllowed(undefined, user), false);
  }
  assert.equal(el.isAllowed(null, null), false);
  assert.equal(el.isAllowed(undefined, undefined), false);
  assert.equal(el.isAllowed("", ""), false);
});

test("isAllowed: unknown, empty and null users are allowed nowhere", () => {
  const kinds = ["regular", "reserved", "ev", "accessible", "vip"];
  for (const kind of kinds) {
    assert.equal(el.isAllowed(kind, "stranger"), false);
    assert.equal(el.isAllowed(kind, ""), false);
    assert.equal(el.isAllowed(kind, null), false);
    assert.equal(el.isAllowed(kind, undefined), false);
  }
});

test("isAllowed is case- and whitespace-sensitive", () => {
  assert.equal(el.isAllowed("Regular", "visitor"), false);
  assert.equal(el.isAllowed("REGULAR", "visitor"), false);
  assert.equal(el.isAllowed("regular", "Visitor"), false);
  assert.equal(el.isAllowed("EV", "ev"), false);
  assert.equal(el.isAllowed("ev", "EV"), false);
  assert.equal(el.isAllowed("Accessible", "accessible"), false);
  assert.equal(el.isAllowed(" regular", "visitor"), false);
  assert.equal(el.isAllowed("regular ", "visitor"), false);
  assert.equal(el.isAllowed("regular", " visitor"), false);
  assert.equal(el.isAllowed("regular", "visitor "), false);
});

test("isAllowed: non-string kind or user values match nothing", () => {
  assert.equal(el.isAllowed(0, "visitor"), false);
  assert.equal(el.isAllowed(42, "ev"), false);
  assert.equal(el.isAllowed("regular", 0), false);
  assert.equal(el.isAllowed("ev", 42), false);
  assert.equal(el.isAllowed(true, "visitor"), false);
});

test("judge: a free spot of unknown kind is not-allowed for every user", () => {
  const expected = { verdict: "not-allowed", textHe: "פנוי — אבל לא מותר לך" };
  for (const user of ["visitor", "reserved", "ev", "accessible"]) {
    assert.deepEqual(el.judge({ kind: "vip", state: "free" }, user), expected);
  }
  assert.deepEqual(el.judge({ kind: "", state: "free" }, "visitor"), expected);
  assert.deepEqual(el.judge({ kind: null, state: "free" }, "ev"), expected);
  assert.deepEqual(
    el.judge({ kind: undefined, state: "free" }, "accessible"),
    expected,
  );
});

test("judge: an occupied spot the user may not use says both facts", () => {
  const expected = { verdict: "not-free", textHe: "תפוס — וגם לא מותר לך" };
  assert.deepEqual(
    el.judge({ kind: "reserved", state: "occupied" }, "visitor"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "ev", state: "occupied" }, "visitor"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "accessible", state: "occupied" }, "ev"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "ev", state: "occupied" }, "accessible"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "vip", state: "occupied" }, "reserved"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "vip", state: "occupied" }, "visitor"),
    expected,
  );
});

test("judge: an occupied spot the user may use is plain not-free", () => {
  const expected = { verdict: "not-free", textHe: "תפוס" };
  assert.deepEqual(
    el.judge({ kind: "reserved", state: "occupied" }, "reserved"),
    expected,
  );
  assert.deepEqual(el.judge({ kind: "ev", state: "occupied" }, "ev"), expected);
  assert.deepEqual(
    el.judge({ kind: "accessible", state: "occupied" }, "accessible"),
    expected,
  );
  for (const user of ["visitor", "reserved", "ev", "accessible"]) {
    assert.deepEqual(
      el.judge({ kind: "regular", state: "occupied" }, user),
      expected,
    );
  }
});

test("judge: unknown state is unknown whatever the kind or user", () => {
  const expected = { verdict: "unknown", textHe: "לא ידוע — לא מוצע" };
  assert.deepEqual(
    el.judge({ kind: "regular", state: "unknown" }, "visitor"),
    expected,
  );
  assert.deepEqual(
    el.judge({ kind: "ev", state: "unknown" }, "visitor"),
    expected,
  );
  assert.deepEqual(el.judge({ kind: "ev", state: "unknown" }, "ev"), expected);
  assert.deepEqual(el.judge({ kind: "vip", state: "unknown" }, "visitor"), expected);
  assert.deepEqual(el.judge({ kind: null, state: "unknown" }, null), expected);
});

test("judge: free and allowed is suggest with its exact text", () => {
  const expected = { verdict: "suggest", textHe: "פנוי וגם מותר לך" };
  assert.deepEqual(el.judge({ kind: "regular", state: "free" }, "visitor"), expected);
  assert.deepEqual(
    el.judge({ kind: "reserved", state: "free" }, "reserved"),
    expected,
  );
  assert.deepEqual(el.judge({ kind: "ev", state: "free" }, "ev"), expected);
  assert.deepEqual(
    el.judge({ kind: "accessible", state: "free" }, "accessible"),
    expected,
  );
});

test("judge: only the exact strings free and unknown are special states", () => {
  const occupied = { verdict: "not-free", textHe: "תפוס" };
  const states = ["occupied", "", "FREE", "Free", " free", "free ", "UNKNOWN", "unknown "];
  for (const state of states) {
    assert.deepEqual(el.judge({ kind: "regular", state }, "visitor"), occupied);
  }
  assert.deepEqual(el.judge({ kind: "regular", state: null }, "visitor"), occupied);
  assert.deepEqual(
    el.judge({ kind: "regular", state: undefined }, "visitor"),
    occupied,
  );
  assert.deepEqual(el.judge({ kind: "ev", state: "" }, "visitor"), {
    verdict: "not-free",
    textHe: "תפוס — וגם לא מותר לך",
  });
});

test("judge: missing spot fields fall through by the same rules", () => {
  assert.deepEqual(el.judge({}, "visitor"), {
    verdict: "not-free",
    textHe: "תפוס — וגם לא מותר לך",
  });
  assert.deepEqual(el.judge({ kind: "regular" }, "visitor"), {
    verdict: "not-free",
    textHe: "תפוס",
  });
  assert.deepEqual(el.judge({ state: "free" }, "visitor"), {
    verdict: "not-allowed",
    textHe: "פנוי — אבל לא מותר לך",
  });
  assert.deepEqual(el.judge({ state: "unknown" }, "visitor"), {
    verdict: "unknown",
    textHe: "לא ידוע — לא מוצע",
  });
});

test("judge: null, empty and unknown users get not-allowed on free spots", () => {
  const expected = { verdict: "not-allowed", textHe: "פנוי — אבל לא מותר לך" };
  assert.deepEqual(el.judge({ kind: "regular", state: "free" }, null), expected);
  assert.deepEqual(
    el.judge({ kind: "regular", state: "free" }, undefined),
    expected,
  );
  assert.deepEqual(el.judge({ kind: "regular", state: "free" }, "stranger"), expected);
  assert.deepEqual(el.judge({ kind: "regular", state: "free" }, ""), expected);
  assert.deepEqual(el.judge({ kind: "ev", state: "free" }, ""), expected);
});

test("judge throws a TypeError for a null or missing spot", () => {
  assert.throws(() => el.judge(null, "visitor"), TypeError);
  assert.throws(() => el.judge(undefined, "visitor"), TypeError);
  assert.throws(() => el.judge(), TypeError);
});

test("suggest: an empty spot list suggests nothing, whatever the user", () => {
  assert.deepEqual(el.suggest([], "visitor"), []);
  assert.deepEqual(el.suggest([], "reserved"), []);
  assert.deepEqual(el.suggest([], null), []);
  assert.deepEqual(el.suggest([], undefined), []);
});

test("suggest: unknown kinds and not-allowed spots are never suggested", () => {
  const spots = [
    { id: "U1", kind: "vip", state: "free" },
    { id: "U2", kind: "", state: "free" },
    { id: "U3", kind: "reserved", state: "free" },
    { id: "U4", kind: "regular", state: "occupied" },
    { id: "U5", kind: "regular", state: "unknown" },
    { id: "U6", kind: "regular", state: "free" },
  ];
  const ids = (list) => list.map((s) => s.id);
  assert.deepEqual(ids(el.suggest(spots, "visitor")), ["U6"]);
  assert.deepEqual(ids(el.suggest(spots, "reserved")), ["U3", "U6"]);
  assert.deepEqual(ids(el.suggest(spots, null)), []);
});

test("suggest returns a new array holding the same spot objects", () => {
  const spots = [{ id: "S1", kind: "regular", state: "free" }];
  const result = el.suggest(spots, "visitor");
  assert.notEqual(result, spots);
  assert.equal(result[0], spots[0]);
  assert.deepEqual(spots, [{ id: "S1", kind: "regular", state: "free" }]);
});

test("suggest: spots with missing fields are silently never suggested", () => {
  assert.deepEqual(el.suggest([{}], "visitor"), []);
  assert.deepEqual(el.suggest([{ kind: "regular" }], "visitor"), []);
  assert.deepEqual(el.suggest([{ state: "free" }], "visitor"), []);
});

test("suggest throws a TypeError when spots is not an array", () => {
  assert.throws(() => el.suggest(null, "visitor"), TypeError);
  assert.throws(() => el.suggest(undefined, "visitor"), TypeError);
  assert.throws(() => el.suggest(), TypeError);
  assert.throws(() => el.suggest({}, "visitor"), TypeError);
  assert.throws(() => el.suggest("regular", "visitor"), TypeError);
  assert.throws(() => el.suggest(42, "visitor"), TypeError);
});

test("suggest throws a TypeError when a spot entry is null", () => {
  assert.throws(() => el.suggest([null], "visitor"), TypeError);
  assert.throws(() => el.suggest([undefined], "visitor"), TypeError);
  assert.throws(
    () =>
      el.suggest(
        [{ id: "S1", kind: "regular", state: "free" }, null],
        "visitor",
      ),
    TypeError,
  );
});

test("browser fallback: without module the factory lands on self", () => {
  const sandbox = {};
  sandbox.self = sandbox;
  loadInSandbox(sandbox);
  const api = sandbox.PWEligibility;
  assert.equal(sandbox.module, undefined);
  assert.equal(typeof api, "object");
  assert.equal(api.isAllowed("regular", "visitor"), true);
  assert.equal(api.isAllowed("vip", "visitor"), false);
  assert.equal([...api.ALLOWED.regular].join(","), "visitor,reserved,ev,accessible");
  const verdict = api.judge({ kind: "ev", state: "occupied" }, "visitor");
  assert.equal(verdict.verdict, "not-free");
  assert.equal(verdict.textHe, "תפוס — וגם לא מותר לך");
  const free = [{ kind: "regular", state: "free" }];
  assert.equal(api.suggest(free, "visitor").length, 1);
});

test("browser fallback: without self the factory lands on the global this", () => {
  const sandbox = loadInSandbox({});
  assert.equal(sandbox.PWEligibility.isAllowed("accessible", "accessible"), true);
  assert.equal(sandbox.PWEligibility.isAllowed("accessible", "visitor"), false);
  const verdict = sandbox.PWEligibility.judge(
    { kind: "regular", state: "free" },
    "visitor",
  );
  assert.equal(verdict.verdict, "suggest");
  assert.equal(verdict.textHe, "פנוי וגם מותר לך");
});

test("browser fallback: a module without exports still uses the global", () => {
  const sandbox = {};
  sandbox.self = sandbox;
  sandbox.module = {};
  loadInSandbox(sandbox);
  assert.equal(sandbox.module.exports, undefined);
  assert.equal(sandbox.PWEligibility.isAllowed("reserved", "reserved"), true);
  const verdict = sandbox.PWEligibility.judge(
    { kind: "vip", state: "free" },
    "visitor",
  );
  assert.equal(verdict.verdict, "not-allowed");
});

test("with module and exports the factory stays on module.exports", () => {
  const sandbox = {};
  sandbox.self = sandbox;
  sandbox.module = { exports: {} };
  loadInSandbox(sandbox);
  assert.equal(sandbox.PWEligibility, undefined);
  assert.equal(sandbox.module.exports.isAllowed("ev", "ev"), true);
  assert.equal(typeof sandbox.module.exports.judge, "function");
  assert.equal(typeof sandbox.module.exports.suggest, "function");
});
