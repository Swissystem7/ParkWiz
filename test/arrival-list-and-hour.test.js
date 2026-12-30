// The full map after a search: the list of parking within 300 m, and the arrival time that
// every chance on the screen follows. The app's own script from index.html runs here whole,
// on a page and a map that only remember what was written to them.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { openHome } = require('./helpers/home-page.js');
const model = require('../availability-model.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const from = html.indexOf('// ─── Street Data');
const APP = html.slice(from, html.indexOf('</script>', from));
const NAMES = 'STREETS_DEF, CURBS, CURB_TYPES, distM, arrivalMode, clearArrival, setArrivalOffset, toggleFilter, showRecommended, selectStreet, closeStreetCard, pushCommunityLeaving, renderAll, midMarkers, route, getCurrentHourAvailabilityPct';

// Hours in Israel, winter time. Wednesday 30.12.2026 unless a day is given.
const at = (hour, minute = 0, day = 30) => Date.UTC(2026, 11, day, hour - 2, minute);

function openMap(t, now) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now });
  t.mock.method(Math, 'random', () => 0.5);
  const element = (attrs = {}) => {
    const classes = new Set();
    return {
      style: {}, dataset: {}, value: '', innerHTML: '', textContent: '', offsetWidth: 390, offsetHeight: 700, attrs, classes,
      setAttribute(k, v) { attrs[k] = v; }, getAttribute: (k) => attrs[k] ?? null, addEventListener() {}, appendChild() {},
      querySelector: () => null, querySelectorAll: () => [], closest: () => null,
      classList: {
        add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c),
        toggle(c, on = !classes.has(c)) { if (on) classes.add(c); else classes.delete(c); },
      },
    };
  };
  const els = {}, el = (id) => (els[id] ??= element());
  const chips = [0, 30, 60, 120].map((m) => Object.assign(element(), { dataset: { offset: String(m) } }));
  // A Leaflet layer: every call is chained, and the tooltip and style can be read back.
  const layer = () => new Proxy({}, { get: (o, k) => (k in o || k === 'then' || typeof k === 'symbol' ? o[k] : (...a) => {
    if (k === 'bindTooltip') o.tooltip = a[0];
    if (k === 'setStyle') o.styled = a[0];
    if (k === 'latLngToContainerPoint') return { x: 0, y: 0 };
    return o.self;
  }) });
  const L = new Proxy({ control: { zoom: () => ({ addTo() {} }) } }, { get: (o, k) => o[k] ?? (() => { const l = layer(); l.self = l; return l; }) });
  const document = {
    body: element(), documentElement: element(), addEventListener() {}, createElement: () => element(),
    getElementById: el, querySelector: () => element(), querySelectorAll: (s) => (s === '.arrival-chip' ? chips : []),
  };
  const page = { document, L, localStorage: { getItem: () => null, setItem() {} }, navigator: {}, location: { search: '', hash: '' }, setTimeout, setInterval, clearTimeout, clearInterval, Date, Math, Intl, URLSearchParams, addEventListener() {}, open() {} };
  page.window = page;
  vm.createContext(page);
  for (const file of ['src/lib/availability.js', 'src/lib/probability.js', 'src/lib/home-street.js', 'availability-model.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), page);
  const app = vm.runInContext(`${APP}\n;({ ${NAMES} })`, page);
  t.mock.timers.tick(1200); // the map starts after its loading screen
  t.mock.timers.setTime(now);
  const words = (id) => el(id).innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const street = (name) => app.STREETS_DEF.findIndex((s) => s.name === name);
  return {
    app, el, chips, words, street,
    search(name) { const { a, b } = app.STREETS_DEF[street(name)]; app.arrivalMode((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, name); },
    // The rows of the 300 m list as a driver reads them.
    list: () => [...words('arrivalPanel').matchAll(/● (.+?) · (.+?) (\d+) מ' · (\d+)% פנוי \(דמו\)/g)]
      .map(([, name, kind, metres, pct]) => ({ name, free: /חינם/.test(kind), metres: Number(metres), pct: Number(pct) })),
    // The chance of every street, by street, as each part of the screen writes it.
    side: () => Object.fromEntries([...words('spotsList').matchAll(/📍 (.+?) (\d+)% דמו/g)].map(([, name, pct]) => [name, Number(pct)])),
    map: () => Object.fromEntries(app.midMarkers.map((m) => /^(.+) · סיכוי (\d+)%/.exec(m.tooltip).slice(1)).map(([name, pct]) => [name, Number(pct)])),
  };
}

test('PW-05: a search for הרצל lists each street within 300 m once', (t) => {
  const page = openMap(t, at(11));
  page.search('הרצל');
  const names = page.list().map((r) => r.name);
  assert.equal(names.filter((n) => n === 'הרצל').length, 1);
  assert.deepEqual(page.list().find((r) => r.name === 'הרצל'), { name: 'הרצל', free: false, metres: 39, pct: 62 });
  for (const s of page.app.STREETS_DEF) {
    page.search(s.name);
    const all = page.list().map((r) => r.name);
    assert.ok(all.includes(s.name), `${s.name} is on its own list`);
    assert.equal(new Set(all).size, all.length, `${s.name}: ${all}`);
  }
});

test('PW-05: two different streets are two rows even when they share a name', (t) => {
  const page = openMap(t, at(11));
  page.app.STREETS_DEF[page.street('רזיאל')].name = 'הרצל';
  page.search('הרצל');
  assert.deepEqual(page.list().filter((r) => r.name === 'הרצל').map((r) => r.metres), [119, 39]);
});

test('PW-06: free first, then by distance, from anywhere on the map', (t) => {
  const page = openMap(t, at(11));
  page.search('הרצל');
  assert.deepEqual(page.list().map((r) => [r.name, r.free]), [['רזיאל', true], ['שדרות בנימין', true], ['הרצל', false]]);
  let mixed = 0;
  for (let lat = 32.298; lat < 32.343; lat += 0.0015) {
    for (let lng = 34.845; lng < 34.873; lng += 0.0015) {
      page.app.arrivalMode(lat, lng, 'היעד שלך');
      const rows = page.list();
      const ordered = [...rows].sort((a, b) => b.free - a.free || a.metres - b.metres);
      assert.deepEqual(rows, ordered, `${lat},${lng}`);
      if (rows.some((r) => r.free) && rows.some((r) => !r.free)) mixed++;
    }
  }
  assert.ok(mixed > 10, `free and other streets do meet in one list: ${mixed}`);
});

test('PW-06: the order holds after another time, a filter and a new report', (t) => {
  const page = openMap(t, at(16, 30));
  page.search('הרצל');
  const order = () => page.list().map((r) => r.name).join();
  const first = order();
  page.app.setArrivalOffset(60);
  assert.equal(order(), first);
  page.app.toggleFilter('free');
  assert.equal(order(), first);
  page.app.pushCommunityLeaving(page.street('הרצל'), 3, at(16, 30));
  page.app.setArrivalOffset(0);
  assert.equal(order(), first);
  assert.ok(page.list().at(-1).pct > 62, 'the report reached the list');
});

test('PW-07: another arrival time changes the chance in every part of the full map', (t) => {
  const page = openMap(t, at(16, 30)); // an hour later is the weekday evening rush, −20 in the model
  page.search('הרצל');
  page.app.showRecommended(page.street('הרצל'));
  page.app.selectStreet(page.street('הרצל'));
  page.app.closeStreetCard();
  const read = () => ({
    side: page.side(), map: page.map(), list: Object.fromEntries(page.list().map((r) => [r.name, r.pct])),
    reco: Object.fromEntries([...page.words('recoList').matchAll(/\d\. (.+?) (\d+)% \(דמו\)/g)].map(([, n, p]) => [n, Number(p)])),
    route: [...page.words('routeParkList').matchAll(/סיכוי (\d+)% פנוי/g)].map(([, p]) => Number(p)),
  });
  const now = read();
  assert.equal(Object.keys(now.side).length, 9);
  assert.equal(now.route.length, 5);
  page.app.setArrivalOffset(60);
  const later = read();
  for (const [name, pct] of Object.entries(now.side)) {
    assert.equal(later.side[name], Math.max(0, pct - 20), name);
    assert.equal(later.map[name], later.side[name], `${name}: the map tooltip`);
  }
  for (const part of ['list', 'reco']) {
    assert.ok(Object.keys(later[part]).length > 1, part);
    for (const [name, pct] of Object.entries(later[part])) assert.equal(pct, later.side[name], `${part}: ${name}`);
  }
  assert.deepEqual(later.route, now.route.map((p) => p - 20), 'the spots along the drawn route');
  assert.deepEqual(page.chips.map((c) => c.attrs['aria-pressed']), ['false', 'false', 'true', 'false']);
  page.app.setArrivalOffset(0);
  assert.deepEqual(read(), now, 'and back to now');
});

test('PW-07: the arrival time crosses midnight into the next day', (t) => {
  // Thursday 22:30: an hour later is late night. Friday 07:30: an hour later is Friday morning.
  for (const [now, offset, delta] of [[at(22, 30, 31), 60, 12], [at(23, 30, 31), 60, 0], [at(5, 30, 31) + 864e5, 120, -12]]) {
    const page = openMap(t, now);
    page.search('הרצל');
    const before = page.list().at(-1).pct;
    page.app.setArrivalOffset(offset);
    assert.equal(page.list().at(-1).pct - before, delta);
    t.mock.timers.reset();
    t.mock.restoreAll();
  }
});

test('PW-07: a closed list stays closed when the time changes', (t) => {
  const page = openMap(t, at(16, 30));
  page.search('הרצל');
  page.app.clearArrival();
  page.app.setArrivalOffset(60);
  assert.equal(page.el('arrivalPanel').style.display, 'none');
});

test('PW-07: opening screen, «עוד שעה» gives all nine chances for the hour it names', (t) => {
  // [the hour now, how much the model moves in the hour after it]. It works in blocks of hours,
  // so from 11:30 to 12:30 the same nine numbers are the right answer.
  for (const [hour, moves] of [[6, true], [8, true], [11, false], [16, true], [20, true], [22, true]]) {
    const now = at(hour, 30), env = openHome(t, { model: true, now });
    const read = () => Object.fromEntries(env.cards().map((c) => [c.street, c.pct]));
    const expected = (ms) => Object.fromEntries(env.win.STREETS_DEF.map((s, i) => [i, model.calculate({ baseline: s.avail, streetIdx: i, now: ms }).score]));
    assert.equal(env.cards().length, 9);
    assert.deepEqual(read(), expected(now));
    env.click(env.button('when', 'עוד שעה'));
    assert.deepEqual(read(), expected(now + 3600e3), `${hour}:30`);
    assert[moves ? 'notDeepEqual' : 'deepEqual'](expected(now + 3600e3), expected(now), `${hour}:30`);
    const tags = env.$('tags').querySelectorAll('.pwh-tag');
    assert.deepEqual(tags.map((x) => Number(/סיכוי (\d+) אחוז/.exec(x.getAttribute('aria-label'))[1])), env.cards().map((c) => c.pct), 'the map and the screen reader say the same');
    env.click(env.button('when', 'עכשיו'));
    assert.deepEqual(read(), expected(now));
    t.mock.timers.reset();
  }
});
