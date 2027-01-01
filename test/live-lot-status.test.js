const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../src/lib/live-lot-status');

const now = 1_700_000_000_000;
const bay = (id, status, ageSec) => ({ id, status, ts: now - ageSec * 1000 });

test('stale threshold is 60 seconds', () => {
  assert.equal(L.STALE_AFTER_MS, 60_000);
  assert.deepEqual([...L.STATES], ['free', 'occupied', 'stale']);
  assert.deepEqual([...L.FILTERS], ['all', 'free', 'occupied', 'stale']);
});

test('a fresh report keeps its free / occupied status', () => {
  assert.equal(L.bayState(bay('A', 'free', 0), now), 'free');
  assert.equal(L.bayState(bay('A', 'occupied', 30), now), 'occupied');
  assert.equal(L.bayState(bay('A', 'something-else', 30), now), 'occupied');
});

test('a report exactly 60 s old is still fresh; one ms more is stale', () => {
  assert.equal(L.bayState(bay('A', 'free', 60), now), 'free');
  assert.equal(L.bayState({ id: 'A', status: 'free', ts: now - 60_001 }, now), 'stale');
});

test('missing, invalid and future timestamps are stale', () => {
  for (const ts of [undefined, null, NaN, Infinity, '1700000000000', now + 1]) {
    assert.equal(L.bayState({ id: 'A', status: 'free', ts }, now), 'stale', String(ts));
    assert.equal(L.ageMs({ id: 'A', ts }, now), Infinity);
  }
  assert.equal(L.bayState(null, now), 'stale');
  assert.equal(L.ageMs(undefined, now), Infinity);
});

test('ageMs is the time since the last report', () => {
  assert.equal(L.ageMs(bay('A', 'free', 12), now), 12_000);
  assert.equal(L.ageMs({ id: 'A', ts: now }, now), 0);
});

test('summarize counts each state and rates occupancy over fresh bays only', () => {
  const bays = [bay('1', 'free', 1), bay('2', 'occupied', 1), bay('3', 'occupied', 2), bay('4', 'free', 120)];
  assert.deepEqual(L.summarize(bays, now), { total: 4, free: 1, occupied: 2, stale: 1, rate: 67 });
});

test('summarize has no rate when every bay is stale or the list is empty', () => {
  assert.deepEqual(L.summarize([bay('1', 'free', 90)], now), { total: 1, free: 0, occupied: 0, stale: 1, rate: null });
  assert.deepEqual(L.summarize([], now), { total: 0, free: 0, occupied: 0, stale: 0, rate: null });
  assert.deepEqual(L.summarize(undefined, now), { total: 0, free: 0, occupied: 0, stale: 0, rate: null });
});

test('filterBays returns the bays in the chosen state; all / unknown return a copy', () => {
  const bays = [bay('1', 'free', 1), bay('2', 'occupied', 1), bay('3', 'free', 200)];
  assert.deepEqual(L.filterBays(bays, 'free', now).map((b) => b.id), ['1']);
  assert.deepEqual(L.filterBays(bays, 'occupied', now).map((b) => b.id), ['2']);
  assert.deepEqual(L.filterBays(bays, 'stale', now).map((b) => b.id), ['3']);
  const all = L.filterBays(bays, 'all', now);
  assert.deepEqual(all, bays);
  assert.notEqual(all, bays);
  assert.equal(L.filterBays(bays, 'nope', now).length, 3);
  assert.deepEqual(L.filterBays(null, 'free', now), []);
});

test('ageLabel reads as short Hebrew', () => {
  assert.equal(L.ageLabel(Infinity), 'אין דיווח');
  assert.equal(L.ageLabel(-5), 'עכשיו');
  assert.equal(L.ageLabel(4_999), 'עכשיו');
  assert.equal(L.ageLabel(12_000), 'לפני 12 שנ׳');
  assert.equal(L.ageLabel(95_000), 'לפני 1 דק׳');
  assert.equal(L.ageLabel(59 * 60_000), 'לפני 59 דק׳');
  assert.equal(L.ageLabel(2 * 3_600_000), 'לפני 2 שע׳');
});

test('bayAriaLabel names the bay, its state and, when stale, the last known status', () => {
  assert.equal(L.bayAriaLabel(bay('B6-04', 'free', 1), now), 'מקום B6-04: פנוי');
  assert.equal(L.bayAriaLabel(bay('B6-01', 'occupied', 1), now), 'מקום B6-01: תפוס');
  assert.equal(L.bayAriaLabel(bay('B6-13', 'occupied', 95), now), 'מקום B6-13: לא עודכן מעל דקה, מצב אחרון תפוס');
  assert.equal(L.bayAriaLabel(bay('B6-14', 'free', 95), now), 'מקום B6-14: לא עודכן מעל דקה, מצב אחרון פנוי');
});

test('edgePayload carries only the bay id and free / occupied', () => {
  const full = { id: 'B6-07', status: 'free', ts: now, row: 'north', online: true, plate: '12-345-67' };
  assert.deepEqual(L.edgePayload(full), { id: 'B6-07', status: 'free' });
  assert.deepEqual(L.edgePayload({ id: 3, status: 'taken' }), { id: '3', status: 'occupied' });
});

test('the module attaches to globalThis for the browser page', () => {
  assert.equal(globalThis.ParkWizLiveLot, L);
});

// ── page: demo/atidim-live-lot.html ──
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'demo', 'atidim-live-lot.html'), 'utf8');
const style = page.slice(page.indexOf('<style>'), page.indexOf('</style>'));

test('live-lot page is Hebrew RTL and loads the design system before first paint', () => {
  assert.match(page, /<html lang="he" dir="rtl">/);
  const head = page.slice(0, page.indexOf('</head>'));
  assert.ok(head.includes('<link rel="stylesheet" href="../src/ui/tokens.css">'));
  assert.ok(head.includes('<script src="../src/lib/theme.js"></script>'));
  assert.match(page, /class="pw-theme-toggle" data-theme-toggle aria-label="[^"]+"/);
  assert.match(page, /<script src="\.\.\/src\/lib\/live-lot-status\.js"><\/script>/);
});

test('live-lot page styles use design tokens, not a hard-coded palette', () => {
  assert.doesNotMatch(style, /#[0-9a-f]{3,8}\b/i, 'hex colour in <style>');
  assert.doesNotMatch(style, /rgba?\(/i, 'rgb() colour in <style>');
  for (const token of ['--pw-free', '--pw-free-soft', '--pw-taken', '--pw-taken-soft', '--pw-attn', '--pw-attn-soft', '--pw-radius-card', '--pw-control']) {
    assert.ok(style.includes(`var(${token})`), token);
  }
});

test('live-lot page uses logical properties so the layout follows RTL', () => {
  assert.doesNotMatch(style, /(margin|padding|border)-(left|right)\s*:/);
  assert.doesNotMatch(style, /\b(left|right)\s*:\s*\d/);
});

test('live-lot page has free, occupied and stale bay styles and filters', () => {
  for (const state of ['free', 'occupied', 'stale']) {
    assert.match(style, new RegExp(`\\.bay\\.${state}\\s*\\{`), state);
    assert.match(page, new RegExp(`data-filter="${state}"`), state);
  }
  assert.match(page, /<fieldset class="filters" aria-label="סינון מקומות">/);
});

test('live-lot page keeps hidden bays and the hidden empty state out of the layout', () => {
  // .bay and .pw-empty set display, which beats the [hidden] attribute unless re-stated.
  assert.match(style, /\.bay\[hidden\] \{ display: none; \}/);
  assert.match(style, /\.empty\[hidden\] \{ display: none; \}/);
});

test('live-lot page is responsive: desktop two columns, phone one column and four bays a row', () => {
  assert.match(style, /\.layout \{[^}]*grid-template-columns: minmax\(0, 2fr\) minmax\(0, 1fr\)/);
  assert.match(style, /@media \(max-width: 900px\) \{\s*\.layout \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(style, /@media \(max-width: 600px\) \{[\s\S]*\.bays \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
  assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test('live-lot page has the privacy panel from the design', () => {
  const privacy = page.slice(page.indexOf('id="privacy"'), page.indexOf('</section>', page.indexOf('id="privacy"')));
  for (const text of ['הווידאו לא יוצא מהמכשיר ולא נשמר', 'יוצא מהמצלמה', 'לא יוצא לעולם', 'לוחיות רישוי', 'ספירת חניות פנויות, ללא זיהוי, ללא שמירת וידאו']) {
    assert.ok(privacy.includes(text), text);
  }
  assert.match(privacy, /id="payload"/);
});

test('live-lot page marks itself as a demo and is linked from the lot-manager page', () => {
  assert.match(page, /class="pw-tag-demo"/);
  assert.match(fs.readFileSync(path.join(root, 'demo', 'atidim.html'), 'utf8'), /href="\.\/atidim-live-lot\.html"/);
});
