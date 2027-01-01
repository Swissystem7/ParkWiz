// demo/live-lot.html aligned to the design/live-lot.html mockup: KPI row,
// all / free / taken filter and labelled bay tiles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const view = require('../src/lib/live-lot-view.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('spotView: state, Hebrew tag, classes and spoken label per bay', () => {
  assert.deepEqual(view.spotView({ id: 'P1', occupied: false }),
    { id: 'P1', state: 'free', label: 'פנוי', cls: 'spot free', ariaLabel: 'מקום P1: פנוי' });
  const taken = view.spotView({ id: 'P2', occupied: true, claim: 'me' });
  assert.equal(taken.state, 'occupied', 'a claim on a taken bay is ignored');
  assert.equal(taken.cls, 'spot occupied');
  assert.equal(taken.label, 'תפוס');
  assert.equal(view.spotView({ id: 'P3', claim: 'me' }).cls, 'spot free claim-me');
  assert.equal(view.spotView({ id: 'P3', claim: 'me' }).label, 'שמור לך');
  assert.equal(view.spotView({ id: 'P4', claim: 'other' }).cls, 'spot free claim-other');
  assert.equal(view.spotView({ id: 'P4', claim: 'other' }).label, 'נהג בדרך');
  assert.equal(view.spotView({ id: 7 }).id, '7');
  assert.equal(view.spotView(null).id, '');
  assert.equal(view.spotView(undefined).state, 'free');
});

test('summarize: free counts claimed bays, rate is rounded, junk is skipped', () => {
  assert.deepEqual(view.summarize([
    { id: 'P1', occupied: true },
    { id: 'P2', occupied: false, claim: 'other' },
    { id: 'P3', occupied: false },
    null,
  ]), { total: 3, free: 2, occupied: 1, enRoute: 1, rate: 33 });
  assert.deepEqual(view.summarize([]), { total: 0, free: 0, occupied: 0, enRoute: 0, rate: 0 });
  assert.deepEqual(view.summarize('nope'), { total: 0, free: 0, occupied: 0, enRoute: 0, rate: 0 });
  assert.equal(view.summarize([{ occupied: true }, { occupied: true }]).rate, 100);
});

test('filters: all / free / occ, unknown values fall back to all', () => {
  const spots = [{ id: 'a', occupied: true }, { id: 'b', occupied: false, claim: 'me' }, { id: 'c' }];
  const ids = (f) => spots.filter((s) => view.matchesFilter(s, f)).map((s) => s.id).join('');
  assert.equal(ids('all'), 'abc');
  assert.equal(ids('free'), 'bc');
  assert.equal(ids('occ'), 'a');
  assert.equal(ids('bogus'), 'abc');
  assert.equal(view.normalizeFilter(undefined), 'all');
  assert.equal(view.normalizeFilter('occ'), 'occ');
  assert.equal(view.matchesFilter(null, 'free'), true);
});

test('live-lot page loads the view module and has the design sections', () => {
  const html = read('demo/live-lot.html');
  assert.match(html, /<script src="\.\.\/src\/lib\/live-lot-view\.js"><\/script>/);
  for (const id of ['kpiFree', 'kpiOcc', 'kpiRate', 'cntAll', 'cntFree', 'cntOcc', 'grid']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  const filters = html.match(/class="filter-btn" data-filter="(all|free|occ)" aria-pressed="(true|false)"/g);
  assert.equal(filters.length, 3);
  assert.equal(filters.filter((f) => f.includes('"true"')).length, 1, 'exactly one filter starts pressed');
  assert.match(html, /<fieldset class="filter-group" aria-label="סינון מקומות">/);
  assert.doesNotMatch(html, /div\.textContent = `\$\{s\.id\}\\n/, 'bay text is structured, not newline-joined');
  assert.match(read('sw.js'), /'\.\/src\/lib\/live-lot-view\.js'/, 'precached for offline');
});

test('browser load: without CommonJS the helpers attach to the global object', () => {
  const sandbox = {};
  // Absolute filename so V8 coverage attributes this run to the real source file.
  const file = path.join(root, 'src/lib/live-lot-view.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  const api = sandbox.ParkWizLiveLotView;
  assert.equal(typeof api.spotView, 'function');
  assert.equal(api.summarize([{ occupied: true }, {}]).rate, 50);
});
