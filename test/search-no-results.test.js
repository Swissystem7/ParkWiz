// The street search of the full map: a search that finds nothing says so, next to the box,
// and leaves the map and the typed text alone. The functions are the ones index.html runs.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));

function openSearch() {
  const element = () => {
    const el = {
      kids: [], attrs: {}, classes: new Set(), on: {}, value: '', writes: 0,
      get firstChild() { return el.kids[0] ?? null; },
      set innerHTML(v) { el.kids = [v]; el.writes++; },
      get text() { return el.kids.map((k) => (typeof k === 'string' ? k.replace(/<[^>]+>/g, ' ') : k.textContent)).join('|'); },
      replaceChildren() { el.kids = []; },
      appendChild(k) { el.kids.push(k); },
      setAttribute(k, v) { el.attrs[k] = v; },
      addEventListener(type, fn) { el.on[type] = fn; },
      classList: { add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c) },
    };
    return el;
  };
  const els = { searchInput: element(), autocomplete: element(), searchNone: element() };
  const map = [], page = {};
  const ctx = vm.createContext({
    document: { getElementById: (id) => els[id] ?? null, createElement: element, addEventListener: (type, fn) => { page[type] = fn; } },
    STREETS_DEF: [{ name: 'הרצל', a: [32, 34], b: [32, 35] }],
    arrivalMode: (...a) => map.push(['arrivalMode', ...a]), selectStreet: (i) => map.push(['selectStreet', i]),
    showRecommended: () => {}, showToast: () => {},
  });
  vm.runInContext(between('const TA_STREETS', '\n') + '\n' + between('// Case-, niqqud-', '// ─── "אני עוזב" multi-step'), ctx);
  const input = els.searchInput;
  const key = (k, more) => ctx.onSearchKey({ key: k, target: input, ...more });
  return {
    input, map, key, none: els.searchNone, list: els.autocomplete,
    type(text) { for (let i = 1; i <= text.length || i === 1; i++) { input.value = text.slice(0, i); ctx.onSearch(input.value); } },
    turnTo(type, inSearch) { page[type]({ target: { closest: (s) => (s === '.search-wrap' && inSearch ? {} : null) } }); },
  };
}

test('the page has a status region for it beside the search box, and Enter is wired', () => {
  const wrap = between('<div class="search-wrap">', '<button');
  assert.match(wrap, /<div id="searchNone" role="status"><\/div>/, 'empty from the start, so filling it is announced');
  assert.match(wrap, /id="searchInput"[^>]*onkeydown="onSearchKey\(event\)"/);
});

for (const query of ['דיזנגוף תל אביב', 'ירושלים']) {
  test(`«${query}» + Enter: a clear message, the text stays and the map does not move`, () => {
    const s = openSearch();
    s.type(query);
    s.key('Enter');
    assert.match(s.none.text, /לא נמצאו תוצאות/);
    assert.match(s.none.text, /בהדגמה יש רק 9 רחובות בנתניה/, 'and why');
    assert.equal(s.input.value, query);
    assert.deepEqual(s.map, []);
    assert.equal(s.list.classes.has('open'), false);
    assert.equal(s.input.attrs['aria-expanded'], 'false');
  });
}

test('the message is written once while typing, and again on Enter', () => {
  const s = openSearch();
  s.type('ירושלים');
  assert.equal(s.none.writes, 1, 'a screen reader does not hear it on every letter');
  s.key('Enter');
  assert.equal(s.none.writes, 2);
  s.key('Enter', { isComposing: true });
  assert.equal(s.none.writes, 2, 'an Enter that only ends a composed word is not a search');
});

test('an empty box and a box of spaces are not a failed search', () => {
  for (const text of ['', '   ']) {
    const s = openSearch();
    s.type(text);
    s.key('Enter');
    assert.equal(s.none.text, '');
  }
});

test('a new search takes the message away: a partial name, a full name, a cleared box', () => {
  const s = openSearch();
  s.type('ירושלים');
  s.type('הרצ');
  assert.equal(s.none.text, '');
  assert.equal(s.list.text, 'רחוב הרצל');
  assert.ok(s.list.classes.has('open'));
  s.key('Enter');
  assert.equal(s.none.text, '', 'Enter on a street that exists is not «no results»');
  s.list.kids[0].on.click();
  assert.deepEqual(s.map.map(([what]) => what), ['arrivalMode', 'selectStreet'], 'a real street still opens on the map');

  s.type('ירושלים');
  s.type('');
  assert.equal(s.none.text, '');
});

test('it leaves with Escape or when the driver turns to something else, not on a tap in the box', () => {
  const s = openSearch();
  for (const leave of [() => s.key('Escape'), () => s.turnTo('pointerdown', false), () => s.turnTo('focusin', false)]) {
    s.type('ירושלים');
    s.turnTo('pointerdown', true);
    s.turnTo('focusin', true);
    assert.match(s.none.text, /לא נמצאו/);
    leave();
    assert.equal(s.none.text, '');
  }
});
