// Nobody measured the chances and nobody published the prices in the driver screens, so every
// one of them says «דמו» right beside the number, not only in a general note on the page.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { openHome } = require('./helpers/home-page.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const between = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('opening screen: every card, map tag and the open street label the chance beside it', (t) => {
  const env = openHome(t, { model: true });
  for (const c of env.cards()) {
    const number = c.el.querySelector('.pwh-pct');
    assert.equal(number.parentElement.textContent, `${c.pct}%הערכת דמו`, c.name);
  }
  for (const tag of env.$('tags').querySelectorAll('.pwh-tag')) {
    assert.match(tag.textContent, /^\d+%דמו$/);
    assert.match(tag.getAttribute('aria-label'), /סיכוי \d+ אחוז, הערכת דמו$/, 'and for a screen reader');
  }
  env.go('#street-herzl');
  assert.equal(env.$('stP').parentElement.parentElement.querySelector('.pwh-est').textContent, 'הערכת דמו');
  assert.match(env.$('stR').getAttribute('aria-valuetext'), /סיכוי \d+ אחוז, הערכת דמו$/);
  for (const id of ['stB', 'stWhyT']) assert.match(env.$(id).textContent, /\d%.*דמו|הדמו.*\d%/, id);
  assert.match(env.$('stWhy').children[0].textContent, /\(נתון דמו\)62%$/);
  assert.match(env.$('stPayW').textContent, /^₪6\.20 לשעה \(מחיר דמו\)/);
});

test('full map: the chance badge and the tariff carry the label themselves', () => {
  const ctx = vm.createContext({});
  vm.runInContext(between('function chanceLevel', 'function parkingTypeLabel') + between('const PARKING_PAY', '// ─── Leaflet overlays'), ctx);
  assert.equal(plain(ctx.chanceBadgeHTML(62)).trim(), 'סיכוי לחניה, הערכת דמו 62%');
  assert.equal(ctx.parkingTariffLabel('blue'), '💰 תעריף חניה: ₪6.20 לשעה (מחיר דמו) · כחול-לבן', 'the price itself is unchanged');
  for (const type of ['free', 'timed']) assert.match(ctx.parkingTariffLabel(type), /\(נתון דמו\)$/);
  assert.match(plain(between('<div class="sc-avail">', '<div class="sc-bar-track"')), /45% הערכת דמו/, 'the big number of the street card');
  assert.match(between('function shareWhatsApp', '\n}'), /% סיכוי \(הערכת דמו\)/, 'and the message people send on');
});

test('full map: no template writes a chance or an hourly price without the label next to it', () => {
  const script = html.slice(html.indexOf('// ─── Street Data'));
  const numbers = [
    /₪\$\{[^}]*price\}\/שעה/g, // an hourly price
    /סיכוי \$\{[^}]*\}%/g, // a chance
    /\$\{[^}]*(?:avail|predictedPct)\)?\}%(?=[ <])/g, // the same, in the lists
  ];
  let found = 0;
  for (const re of numbers) {
    for (const m of script.matchAll(re)) {
      found++;
      const next = plain(script.slice(m.index + m[0].length, m.index + m[0].length + 60));
      assert.match(next, /^( פנוי)? ?\(?(מחיר |הערכת )?דמו/, m[0] + next);
    }
  }
  assert.ok(found >= 14, `the patterns still match the page: ${found}`);
  assert.doesNotMatch(html, /הסתברויות אמיתיות/, 'nothing calls the demo numbers real');
});

test('the private-parking demo page labels its prices the same way', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'marketplace.html'), 'utf8');
  assert.match(plain(/<div class="price">.*?<\/div>/.exec(page)[0]), /₪\$\{s\.price\} \(מחיר דמו\)/);
});
