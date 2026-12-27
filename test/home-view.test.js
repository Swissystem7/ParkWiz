'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const home = require('../src/lib/home-view.js');
const data = require('../src/lib/home-data.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('src/ui/home.css');
const streetsSrc = /const STREETS_DEF = (\[[\s\S]*?\n\]);/.exec(html)[1];
const STREETS = [...vm.runInNewContext(streetsSrc)];
const screen = html.slice(html.indexOf('id="pwHome"'), html.indexOf('/* Pick the first view before paint'));

test('/ opens the new map; links that were already sent still open what they did', () => {
  assert.equal(home.viewFor('', ''), 'map');
  assert.equal(home.viewFor('?utm_source=x', ''), 'map');
  assert.equal(home.viewFor('', '#lot'), 'lot');
  assert.equal(home.viewFor('', '#more'), 'more');
  for (const old of ['#mainContent', '#searchInput', '#pwContact', '#classic']) assert.equal(home.viewFor('', old), 'classic', old);
  assert.equal(home.viewFor('?site=atidim', ''), 'classic', 'the operator preset keeps its panel');
  assert.equal(home.viewFor('?utm=1&site=atidim', ''), 'classic');
  assert.equal(home.viewFor('?site=atidim', '#map'), 'map', 'and it is not a trap');
});

test('every traced street is a street of the app, so chance and type have one source', () => {
  const joined = home.joinStreets(data, STREETS);
  assert.equal(joined.length, STREETS.length);
  assert.deepEqual(joined.map((s) => s.idx).sort((a, b) => a - b), STREETS.map((_, i) => i));
  for (const s of joined) assert.equal(s.type, STREETS[s.idx].type);
  assert.doesNotMatch(read('src/lib/home-data.js'), /avail/, 'the geometry file must not carry its own numbers');
});

test('map pixels convert to real coordinates: destinations match the trip planner', () => {
  const planner = [...html.matchAll(/\{ name:'([^']+)',\s*lat:([\d.]+), lng:([\d.]+) \}/g)];
  for (const d of data.destinations) {
    const p = planner.find((m) => m[1] === d.name);
    assert.ok(p, d.name + ' is a destination of the trip planner');
    const [lat, lng] = home.toLatLng(data, d.at);
    assert.ok(Math.abs(lat - p[2]) < 1e-4 && Math.abs(lng - p[3]) < 1e-4, `${d.name}: ${lat},${lng}`);
  }
});

test('Waze gets the end of the street that is nearest to the destination', () => {
  const s = data.streets.find((x) => x.name === 'הרצל');
  const west = home.wazeUrl(data, s.pts, data.destinations[0].at);
  const east = home.wazeUrl(data, s.pts, data.destinations[1].at);
  assert.match(west, /^https:\/\/waze\.com\/ul\?ll=32\.\d{5},34\.\d{5}&navigate=yes$/);
  assert.notEqual(west, east);
});

test('geometry helpers', () => {
  assert.deepEqual(home.nearestOnLine([[0, 0], [10, 0]], [4, 3]), [3, [4, 0]]);
  assert.deepEqual(home.nearestOnLine([[0, 0], [10, 0]], [20, 0]), [10, [10, 0]]);
  assert.deepEqual(home.midpoint([[0, 0], [10, 0], [10, 10]]), [10, 0]);
  assert.deepEqual(home.nearestOnLine([[5, 5], [5, 5]], [5, 9]), [4, [5, 5]], 'a doubled point is still a place');
  assert.deepEqual(home.midpoint([[5, 5], [5, 5]]), [5, 5]);
  assert.deepEqual(home.midpoint([[7, 8]]), [7, 8]);
  assert.equal(home.walkMinutes([[0, 0], [10, 0]], [0, 0], 1), 1, 'never "0 minutes"');
  assert.equal(home.walkMinutes([[0, 0], [10, 0]], [0, 624], 1), 10);
  assert.deepEqual(home.rankStreets([{ chance: 80, walk: 20 }, { chance: 60, walk: 2 }, { chance: 60, walk: 2 }]), [1, 2, 0]);
});

test('percentages, free spaces and the map credit are labelled where they are shown', () => {
  const part = (id, next) => screen.slice(screen.indexOf(`id="${id}"`), screen.indexOf(`id="${next}"`));
  const map = part('pwh-map', 'pwh-lot');
  assert.match(map, /הדגמה\. הסיכוי הוא הערכה לפי שעה ודיווחים, לא הבטחה\./);
  assert.match(map, /openstreetmap\.org\/copyright/);
  const lot = part('pwh-lot', 'pwh-more');
  assert.match(lot.slice(0, lot.indexOf('pwh-iso')), /הדגמה, לא מצלמה חיה/);
});

test('the index reaches every page and every tool of the full map', () => {
  const pages = [...fs.readdirSync(root).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => './' + f),
    ...fs.readdirSync(path.join(root, 'demo')).filter((f) => f.endsWith('.html')).map((f) => './demo/' + f)];
  for (const p of pages) assert.ok(screen.includes(`href="${p}"`), p + ' is not reachable from the opening screen');
  const wiring = html.slice(html.indexOf('const ACTIONS = {'), html.indexOf('window.ParkWizHome.mount({'));
  const acts = [...screen.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]);
  assert.ok(acts.length >= 13);
  for (const a of acts) assert.match(wiring, new RegExp(`\\n    ${a}\\(`), a + ' has no action');
  assert.match(html, /<a class="pwh-back" href="#map">/, 'and the full map has a way back');
});

test('the leave button goes through the app\'s own report, not a copy of it', () => {
  const adapter = html.slice(html.indexOf('window.ParkWizHome.mount({'));
  assert.match(adapter, /selectedStreetIdx = i;\s*startLeaving\(\);/);
  assert.match(adapter, /chance: \(i, minutes\) => getCurrentHourAvailabilityPct\(i, minutes\)/);
  assert.doesNotMatch(read('src/lib/home-view.js'), /USER_REPORTS|expiresAt|localStorage/);
});

test('home styles stay inside the home screen and use local fonts only', () => {
  assert.doesNotMatch(css + read('src/ui/tokens.css'), /url\(\s*["']?https?:/);
  const scoped = css.slice(0, css.indexOf('page shell while'));
  for (const m of scoped.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) {
    for (const sel of m[1].split(/,(?![^(]*\))/)) assert.match(sel.trim(), /^\.pwh\b/, sel);
  }
});

test('the opening screen works offline: every file it needs is in the shell', () => {
  const sw = read('sw.js');
  const fonts = [...read('src/ui/tokens.css').matchAll(/url\((fonts\/[^)]+)\)/g)].map((m) => './src/ui/' + m[1]);
  assert.equal(fonts.length, 9);
  for (const f of ['./src/ui/home.css', './src/ui/netanya-map.webp', './src/lib/home-data.js', './src/lib/home-view.js', ...fonts]) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
    assert.ok(sw.includes(`'${f}'`), f + ' missing from sw.js');
  }
});
