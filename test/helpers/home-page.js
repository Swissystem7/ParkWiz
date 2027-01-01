// The opening screen on a document made for tests: no browser, no dependency.
// The markup, the app's street list, its model and both inline scripts are read from
// index.html and the libraries run as page scripts, so a test drives what a driver gets.
// The app behind the screen (chance, report, panels) is a stand-in that writes down what it
// was asked; with `model: true` the chance and the reports are the app's own too.
// The same flow in a real browser is test/smoke/home.smoke.js.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const between = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
const SCREEN = between('<div class="pwh" id="pwHome"', '<script>\n/* Pick the first view');
const FIRST_VIEW = between('/* Pick the first view', '</script>');
const WIRING = between('/* The opening screen runs on', '</script>');
const STREETS = /const STREETS_DEF = (\[[\s\S]*?\n\]);/.exec(html)[1];
const APP = between('const STREET_BASELINE_AVAILABILITY', '// Canned demo messages only') + between('const COMMUNITY_PCT_PER_UNIT', 'let activeFilters')
  + between('// What the demo says about paying', 'function parkingTariffLabel');
const APP_CHANCE = between('function getCurrentHourAvailabilityPct', 'function chanceLevel') + between('function pushCommunityLeaving', '// Same buyer-view rule')
  + 'startLeaving = () => pushCommunityLeaving(selectedStreetIdx, 1, Date.now());';
const REST = ['atidimWelcomeHero', 'sidePanel', 'vacDest', 'pwConsumerToggle', 'btnOpenHero', 'reserveConfirmBtn'].map((id) => `<div id="${id}"></div>`).join('')
  + '<div id="reserveModal" class="reserve-modal"></div><div id="pwFbOverlay" class="pw-overlay"></div>'
  + '<section id="sitePreset" hidden></section><a class="pwh-back" href="#map">למפה הראשית</a>';

const VOID = new Set(['br', 'img', 'input']);
const plain = (s) => s.replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

class El {
  constructor(tag, parent) { Object.assign(this, { tagName: tag, parent, attrs: {}, childNodes: [], on: {}, scrollLeft: 0, scrollTop: 0 }); this.style = { setProperty(k, v) { this[k] = v; } }; }
  get children() { return this.childNodes.filter((n) => n instanceof El); }
  get parentElement() { return this.parent; }
  get id() { return this.attrs.id; }
  get hash() { return this.attrs.href; }
  get hidden() { return 'hidden' in this.attrs; }
  set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; }
  get src() { return this.attrs.src; }
  set src(v) { this.attrs.src = v; }
  get dataset() { return Object.fromEntries(Object.entries(this.attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v])); }
  get classList() {
    const now = new Set((this.attrs.class || '').split(' ').filter(Boolean));
    const save = (change) => { change(); this.attrs.class = [...now].join(' '); };
    return {
      contains: (c) => now.has(c),
      add: (c) => save(() => now.add(c)),
      remove: (c) => save(() => now.delete(c)),
      toggle: (c, on) => save(() => (on ? now.add(c) : now.delete(c))),
    };
  }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  get textContent() { return this.childNodes.map((n) => n.textContent ?? n).join(''); }
  set textContent(v) { this.childNodes = [String(v)]; }
  set innerHTML(source) {
    this.childNodes = [];
    let top = this;
    for (const [, close, open, attrs, single, text] of source.matchAll(/<\/(\w+)>|<(\w+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
      if (text) { top.childNodes.push(plain(text)); continue; }
      if (close) { assert.equal(close, top.tagName, 'tags close in order'); top = top.parent; continue; }
      const el = new El(open, top);
      for (const a of attrs.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) el.attrs[a[1]] = plain(a[2] ?? '');
      top.childNodes.push(el);
      if (!single && !VOID.has(open)) top = el;
    }
    assert.equal(top, this, 'every tag is closed');
  }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  path() { return this.parent ? [this, ...this.parent.path()] : [this]; }
  matches(selector) { // a comma list of tag, .class and [attr]
    return selector.split(',').some((one) => [...one.matchAll(/\.([\w-]+)|\[([\w-]+)\]|^(\w+)/g)].every(([, cls, attr, tag]) =>
      (cls && this.classList.contains(cls)) || (attr && attr in this.attrs) || (tag && tag === this.tagName)));
  }
  closest(selector) { return this.path().find((el) => el.matches(selector)) ?? null; }
  querySelectorAll(selector) { return this.all().filter((el) => el.matches(selector)); }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  getElementById(id) { return this.all().find((el) => el.id === id) ?? null; }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); }
  fire(type, more) {
    const e = { type, target: this, prevented: false, preventDefault() { this.prevented = true; }, ...more };
    for (const el of this.path()) for (const fn of el.on[type] ?? []) fn(e);
    return e;
  }
  focus() { this.path().at(-1).activeElement = this; }
  click() { this.clicks = (this.clicks ?? 0) + 1; }
  scrollIntoView() { this.path().at(-1).inView = this; }
  scrollTo({ left = 0, top = 0, behavior }) { Object.assign(this, { scrollLeft: left, scrollTop: top, behavior }); }
  setPointerCapture(id) { this.captured = id; }
  // Sizes come from layout() below, in the shape src/ui/home.css gives the page.
  get box() { return this.path().some((el) => el.hidden) ? [0, 0, 0, 0] : this.path().at(-1).layout(this); }
  get offsetLeft() { return this.box[0]; }
  get offsetTop() { return this.box[1]; }
  get offsetWidth() { return this.box[2]; }
  get offsetHeight() { return this.box[3]; }
  get clientWidth() { return this.box[2]; }
  getBoundingClientRect() {
    const [x, y, width, height] = this.box, left = x - this.parent.scrollLeft;
    return { left, right: left + width, top: y - this.parent.scrollTop, width, height };
  }
}

const SHEET = 290, TABS = 72, SIDE = 430, CARD = 343, STEP = CARD + 10, ROW = 260;

/**
 * Opens index.html's first screen. `width` 900 and up is the desktop layout.
 * `change(win)` edits the page's own data before the screen starts.
 * `now` is a time in UTC; the app counts in Israel time. The default is Sunday, 11:00.
 */
function openHome(t, { url = '', width = 390, height = 844, dpr = 2, oldBrowser = false, model = false, now = Date.UTC(2026, 11, 27, 9), change = () => {} } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now });
  const doc = new El('document');
  doc.documentElement = new El('html', doc);
  doc.body = new El('body', doc);
  doc.childNodes = [doc.body];
  doc.body.innerHTML = SCREEN + REST;
  const asked = [], next = [], shapes = [];
  const [search, hash] = [url.split('#')[0], url.includes('#') ? '#' + url.split('#')[1] : ''];
  const win = new El('window');
  const visited = [hash], moved = () => next.push(() => win.fire('hashchange'));
  const location = {
    search,
    get hash() { return visited.at(-1); },
    set hash(v) { const to = '#' + v.replace('#', ''); if (to !== visited.at(-1)) { visited.push(to); moved(); } },
    replace(to) { visited[visited.length - 1] = to; moved(); },
  };
  const history = { back() { visited.pop(); moved(); } };
  const note = (name) => (...args) => { asked.push([name, ...args].join(' ')); };
  Object.assign(win, {
    window: win, document: doc, location, history, innerWidth: width, innerHeight: height, devicePixelRatio: dpr, Date, setTimeout, setInterval, clearTimeout,
    // the app under the screen, as index.html names it
    selectedArrivalOffsetMin: 0, selectedStreetIdx: null, PW_COMMUNITY_REPORTS: [], realMap: null, heatmapActive: false, tlvOn: false, historyOpen: false, segLayers: [], foundStreetIdx: null,
    getCurrentHourAvailabilityPct: (i, minutes) => Math.max(0, Math.min(100, win.STREETS_DEF[i].avail - (minutes * (i % 4)) / 10 + 9 * win.PW_COMMUNITY_REPORTS.filter((r) => r === i).length)),
    setArrivalOffset(minutes) { win.selectedArrivalOffsetMin = minutes; },
    startLeaving() { win.PW_COMMUNITY_REPORTS.push(win.selectedStreetIdx); },
    showToast(text) { win.toast = text; },
    openReserve(i) { asked.push(`openReserve ${i}`); doc.getElementById('reserveModal').classList.add('show'); },
    closeReserve() { doc.getElementById('reserveModal').classList.remove('show'); },
    answerFound(answer) { asked.push(`answerFound ${win.foundStreetIdx} ${answer}`); },
    shareWhatsApp() { asked.push(`shareWhatsApp ${win.selectedStreetIdx}`); },
    ...Object.fromEntries(['selectStreet', 'closeStreetCard', 'startNavigation', 'switchNav', 'toggleHeatmap', 'toggleTlvLayer', 'toggleSideSheet', 'toggleHistory', 'pwGoContact', 'pwOpenFeedback', 'pwOpenLegal', 'pwWelcome'].map((name) => [name, note(name)])),
  });
  win.scrollTo = (x, y) => { win.scrolledTo = [x, y]; };
  const $ = (id) => doc.getElementById('pwh-' + id);
  doc.layout = (el) => {
    const W = win.innerWidth, H = win.innerHeight, wide = W >= 900, r = Number(el.dataset.r);
    if (el.id === 'pwh-map') return [0, 0, W, W && (wide ? H : H - TABS)];
    if (el.id === 'pwh-sheet') return [0, H - TABS - SHEET, W, SHEET]; // asked for on a phone only
    if (el.id === 'pwh-cards') return wide ? [W - SIDE, 160, SIDE, H - 200] : [0, 540, W, 200];
    if (el.matches('.pwh-st')) return wide ? [W - SIDE + 18, 172 + r * ROW, SIDE - 36, ROW - 12] : [W - 14 - CARD - r * STEP, 540, CARD, 200]; // right to left
    return [0, 0, Math.min(W, 1180), 0];
  };
  // A canvas that remembers the filled shapes of the last drawing.
  $('iso').getContext = () => {
    shapes.length = 0;
    let pts = [];
    const point = (x, y) => pts.push([x, y]);
    return { scale() {}, beginPath() { pts = []; }, moveTo: point, lineTo: point, closePath() {}, stroke() {}, setLineDash() {}, fill() { shapes.push({ color: this.fillStyle, pts }); } };
  };
  vm.createContext(win);
  if (oldBrowser) vm.runInContext('delete globalThis.globalThis', win);
  const run = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), win, { filename: path.join(root, file) });
  run('src/lib/home-view.js');
  vm.runInContext(FIRST_VIEW, win);
  const firstPaint = $('map').box[2] > 0;
  run('src/lib/atidim-lot.js');
  run('src/lib/home-data.js');
  run('src/lib/home-street.js');
  run('src/lib/availability.js');
  run('src/lib/probability.js');
  run('availability-model.js');
  vm.runInContext(`STREETS_DEF = ${STREETS}`, win);
  if (model) vm.runInContext(APP_CHANCE, win);
  change(win);
  vm.runInContext(APP, win);
  vm.runInContext(WIRING, win);

  const settle = () => { while (next.length) next.shift()(); };
  const env = { win, doc, $, asked, shapes, visited, firstPaint, settle, host: doc.getElementById('pwHome') };
  // Only what is on the screen can be pressed, and a link to #x goes there.
  env.click = (el) => {
    assert.ok(el.path().every((up) => !up.hidden && !up.inert), 'pressed something that is not on the screen');
    el.fire('click');
    const link = el.closest('a');
    if (link && link.hash.startsWith('#')) location.hash = link.hash;
    settle();
  };
  env.go = (to) => { location.hash = to; settle(); };
  env.view = () => (env.host.hidden ? 'classic' : ['map', 'lot', 'more'].filter((id) => !$(id).hidden).join());
  env.button = (part, text) => $(part).querySelectorAll('button').find((b) => b.textContent.startsWith(text));
  env.cards = () => $('cards').children.map((c) => ({
    el: c, on: c.classList.contains('pwh-on'), name: c.querySelector('h2').textContent, pct: parseInt(c.querySelector('.pwh-pct').textContent, 10),
    meta: c.querySelector('.pwh-meta').children.map((s) => s.textContent), free: c.querySelectorAll('.pwh-f').length, cars: c.querySelectorAll('svg').length,
    waze: c.querySelector('a').hash, street: Number(c.querySelector('button').dataset.street),
  }));
  env.selected = () => env.cards().find((c) => c.on);
  // Where the map stands, and where a mark on it lands on the screen.
  env.camera = () => { const [x, y, z] = $('world').style.transform.match(/-?[\d.]+(?:e-\d+)?/g).map(Number); return { x, y, z }; };
  env.onScreen = (el) => { const c = env.camera(); return [c.x + parseFloat(el.attrs.style.slice(5)) * c.z, c.y + parseFloat(el.attrs.style.split('top:')[1]) * c.z]; };
  return env;
}

module.exports = { openHome };
