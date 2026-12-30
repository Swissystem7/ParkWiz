// The street panel of the opening screen (src/lib/home-street.js): first the words and
// numbers on their own, then the panel as a driver opens, reads and closes it, on the app's
// own model (test/helpers/home-page.js). In a real browser: test/smoke/home.smoke.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { openHome } = require('./helpers/home-page.js');
const S = require('../src/lib/home-street.js');
const data = require('../src/lib/home-data.js');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const hours = (list) => list.map((pct, k) => ({ minutes: k * 60, hour: (11 + k) % 24, tomorrow: k > 12, pct }));

test('every street has its own address, and only a known one opens a panel', () => {
  const slugs = data.streets.map((s) => S.slug(s.en));
  assert.equal(new Set(slugs).size, data.streets.length);
  for (const s of slugs) assert.match(s, /^street-[a-z]+(-[a-z]+)*$/);
  assert.equal(S.streetOf('#street-ben-gurion', data.streets), data.streets.findIndex((s) => s.name === 'בן גוריון'));
  assert.equal(S.streetOf('#street-nowhere', data.streets), -1);
  assert.equal(S.streetOf('', data.streets), -1);
  assert.equal(S.streetTitle('הרצל'), 'רחוב הרצל');
  assert.equal(S.streetTitle('שדרות ויצמן'), 'שדרות ויצמן');
});

test('the day starts now and then moves from one round hour to the next', () => {
  const at = Date.UTC(2026, 11, 27, 9, 40, 30), asked = [];
  const day = S.nextHours((m) => { asked.push(m); return 50; }, (m) => new Date(at + m * 60000).getUTCHours() || 24, at);
  assert.equal(day.length, 24);
  assert.deepEqual(asked.slice(0, 3), [0, 20, 80]);
  assert.deepEqual(day.slice(0, 3).map((c) => c.hour), [9, 10, 11]);
  assert.deepEqual([day[14].hour, day[14].tomorrow, day[15].hour, day[15].tomorrow], [23, false, 0, true], 'an hour called 24 is midnight');
  assert.equal(day[23].tomorrow, true);
});

test('the easiest hours are one stretch, said the way people say hours', () => {
  const noon = hours([50, 60, 60, 60, 40, 60]);
  assert.deepEqual(S.bestHours(noon), { from: 1, to: 3, pct: 60 });
  assert.equal(S.bestWords(noon), 'הכי קל בין 12:00 ל-15:00, סיכוי של 60% (הערכת דמו)');
  assert.equal(S.bestWords(hours([70, 70, 50])), 'הכי קל עכשיו ועד 13:00, סיכוי של 70% (הערכת דמו)');
  assert.equal(S.bestWords(hours([80, 70, 70])), 'הכי קל עכשיו, סיכוי של 80% (הערכת דמו)');
  assert.equal(S.bestWords(hours([...Array(12).fill(5), 9])), 'הכי קל בין 23:00 ל-00:00, סיכוי של 9% (הערכת דמו)');
  assert.equal(S.bestHours(hours([50, 50])), null);
  assert.equal(S.bestWords(hours([50, 50])), 'אותו סיכוי בכל שעות היממה.');
});

test('chance, payment, reports and certainty in plain words', () => {
  assert.match(S.chanceWords(70), /סיכוי טוב/);
  assert.match(S.chanceWords(69), /סיכוי בינוני/);
  assert.match(S.chanceWords(30), /סיכוי בינוני/);
  assert.match(S.chanceWords(29), /סיכוי נמוך.*רחוב אחר/);

  const pay = { blueRate: '₪6.20', timedHours: 3 };
  assert.match(S.payWords('blue', pay).join(' '), /בתשלום.*₪6\.20 לשעה \(מחיר דמו\)/);
  assert.match(S.payWords('free', pay).join(' '), /חינם.*לא משלמים/);
  assert.match(S.payWords('timed', pay).join(' '), /מוגבל בזמן.*עד 3 שעות/);
  assert.match(S.payWords('permit', pay).join(' '), /לא ידוע/, 'no invented rule');
  for (const type of ['blue', 'free', 'timed', 'permit']) assert.match(S.payWords(type, pay)[1], /שלט ברחוב/, type);

  assert.equal(S.reportWords({ count: 0, minutes: -Infinity }), 'אין דיווחים מהשעתיים האחרונות');
  assert.equal(S.reportWords({ count: 1, minutes: 0.2 }), 'דיווח אחד על מקום שהתפנה, לפני פחות מדקה');
  assert.equal(S.reportWords({ count: 3, minutes: 1.5 }), '3 דיווחים על מקומות שהתפנו, האחרון לפני דקה');
  assert.equal(S.agoWords(14.9), 'לפני 14 דקות');
  assert.equal(S.agoWords(61), 'לפני יותר משעה');

  assert.equal(S.sureWords(0.35), 'ודאות ההערכה: נמוכה (35%)');
  assert.match(S.sureWords(0.5), /בינונית/);
  assert.match(S.sureWords(0.8), /גבוהה/);
});

test('the reasons add up to the chance on the screen', () => {
  assert.deepEqual(S.whyRows({ base: 62, time: 'ערב אמצע שבוע', delta: -20 }, 42), [['בדרך כלל ברחוב הזה (נתון דמו)', '62%'], ['ערב אמצע שבוע', '−20'], ['דיווחי נהגים', 'אין']]);
  assert.deepEqual(S.whyRows({ base: 62, time: 'ללא התאמת שעה/יום', delta: 0 }, 75).slice(1), [['השעה', 'בלי שינוי'], ['דיווחי נהגים', '+13']]);
  assert.deepEqual(S.whyRows({ base: 18, time: 'ערב אמצע שבוע', delta: -20 }, 0)[2], ['דיווחי נהגים', 'אין'], 'a chance that stops at zero is not a report');
});

/* ── the panel ── */
const text = (env, id) => env.$(id).textContent;
const open = (env, name) => env.click(env.cards().find((c) => c.name === name).el.querySelector('button'));
const isOpen = (env) => !env.$('street').hidden;
const kerb = (env) => env.$('stK').children.filter((s) => s.classList.contains('pwh-f')).length;
const slide = (env, k) => { env.$('stR').value = String(k); env.$('stR').fire('input'); };

test('a card opens its street over the map, with the same chance, and everything about it', (t) => {
  const env = openHome(t, { model: true });
  const card = env.selected();
  open(env, card.name);
  assert.equal(env.view(), 'map', 'the driver never leaves the new design');
  assert.deepEqual(env.asked, []);
  assert.equal(env.win.location.hash, '#street-herzl');
  assert.equal(isOpen(env), true);
  assert.equal(env.doc.activeElement.id, 'pwh-stN', 'the keyboard goes in');
  assert.deepEqual(['stN', 'stE', 'stT', 'stP'].map((id) => text(env, id)), ['הרצל', 'Herzl', 'עכשיו', String(card.pct)]);
  assert.equal(kerb(env), card.free);
  assert.match(env.$('stK').getAttribute('aria-label'), new RegExp(`^איור: ${card.free} מתוך 10`));
  assert.match(env.$('stK').getAttribute('class'), /pwh-k-blue/);
  assert.equal(text(env, 'stPay'), card.meta[0]);
  assert.match(text(env, 'stPayW'), /₪6\.20 לשעה \(מחיר דמו\)/);
  assert.equal(text(env, 'stWalk'), '6 דק׳ הליכה אל עיריית נתניה');
  assert.equal(text(env, 'stRep'), 'אין דיווחים מהשעתיים האחרונות');
  assert.equal(text(env, 'stWhyT'), 'למה הערכת הדמו היא 62%?');
  assert.deepEqual(env.$('stWhy').children.map((r) => r.textContent), ['בדרך כלל ברחוב הזה (נתון דמו)62%', 'השעהבלי שינוי', 'דיווחי נהגיםאין']);
  assert.match(text(env, 'stSure'), /נמוכה/);
  assert.match(text(env, 'stLot'), /^הקרוב לרחוב: [1-9]\d* דק׳ הליכה\. מיקום בלבד, בלי תפוסה$/);
  assert.equal(env.$('stGo').getAttribute('href'), card.waze);
});

test('the day is drawn from the app\'s own model, and every hour can be read', (t) => {
  // Monday, 11:20 in Israel: the evening is hard, the night is easy.
  const env = openHome(t, { model: true, url: '#street-herzl', now: Date.UTC(2026, 11, 28, 9, 20) });
  const bars = () => env.$('stC').querySelectorAll('rect');
  assert.equal(bars().length, 24);
  const fill = (color) => bars().flatMap((b, i) => (b.getAttribute('fill') === color ? [i] : []));
  assert.deepEqual(fill('#ffc90a'), [0], 'now');
  assert.deepEqual(fill('#fff'), [12, 13, 14, 15, 16, 17, 18], '23:00 to 06:00');
  assert.equal(text(env, 'stB'), 'הכי קל בין 23:00 ל-06:00, סיכוי של 74% (הערכת דמו)');
  assert.deepEqual(env.$('stM').children.map((s) => s.textContent), ['עכשיו', '18', '00מחר', '06']);

  slide(env, 7);
  assert.deepEqual([text(env, 'stT'), text(env, 'stP'), kerb(env)], ['היום ב-18:00', '42', 4]);
  assert.equal(env.$('stR').getAttribute('aria-valuetext'), 'היום ב-18:00, סיכוי 42 אחוז, הערכת דמו');
  assert.equal(text(env, 'stWhyT'), 'למה הערכת הדמו היא 42%?');
  assert.deepEqual(env.$('stWhy').children[1].children.map((c) => c.textContent), ['ערב אמצע שבוע', '−20']);
  assert.match(text(env, 'stW'), /בינוני/);
  slide(env, 14);
  assert.deepEqual([text(env, 'stT'), text(env, 'stP')], ['מחר ב-01:00', '74']);
  slide(env, 0);
  assert.equal(text(env, 'stT'), 'עכשיו');
});

test('a tap on a bar and a drag along them read the hour under the finger', (t) => {
  const env = openHome(t, { model: true, url: '#street-herzl' });
  const chart = env.$('stC'), step = (390 - 46) / 23;
  const finger = (type, k) => chart.fire(type, { pointerId: 1, clientX: 23 + step * k });
  finger('pointermove', 5);
  assert.equal(env.$('stR').value, 0, 'a mouse that passes by changes nothing');
  finger('pointerdown', 9.2);
  assert.equal(env.$('stR').value, 9);
  assert.equal(chart.captured, 1);
  finger('pointermove', 40);
  assert.equal(env.$('stR').value, 23, 'past the end is the last hour');
  finger('pointermove', -3);
  assert.equal(env.$('stR').value, 0);
  finger('pointerup', 0);
  finger('pointermove', 12);
  assert.equal(env.$('stR').value, 0);
});

test('a hard street says so, and a day with no better hour does not invent one', (t) => {
  const env = openHome(t, { url: '#street-petah-tikva' });
  assert.match(text(env, 'stW'), /סיכוי נמוך/);
  t.mock.timers.reset();
  const flat = openHome(t, { url: '#street-herzl' }); // the stand-in chance has no hours
  assert.equal(text(flat, 'stB'), 'אותו סיכוי בכל שעות היממה.');
  assert.equal(flat.$('stC').querySelectorAll('text').length, 0);
});

test('the panel starts at the arrival time chosen on the map', (t) => {
  const env = openHome(t, { model: true, now: Date.UTC(2026, 11, 28, 14, 30) }); // Monday 16:30
  env.click(env.button('when', 'עוד שעה'));
  const card = env.selected();
  env.click(card.el.querySelector('button'));
  assert.deepEqual([text(env, 'stT'), text(env, 'stP')], ['עוד שעה', String(card.pct)]);
  assert.equal(env.$('stR').value, 1);
});

test('Back, the close button, Escape and the dimmed map all close it, and the focus returns to the card', (t) => {
  const env = openHome(t);
  const third = env.cards()[2].name;
  const closed = (how) => {
    env.settle();
    assert.equal(isOpen(env), false, how);
    assert.equal(env.view(), 'map');
    assert.equal(env.selected().name, third, how);
    assert.equal(env.doc.activeElement.dataset.street, String(env.selected().street), how);
    assert.deepEqual(env.visited, [''], how + ': no extra step is left in the history');
  };
  open(env, third);
  env.win.history.back();
  closed('Back');
  open(env, third);
  env.click(env.$('stX'));
  closed('the button');
  open(env, third);
  env.$('stN').fire('keydown', { key: 'Enter' });
  assert.equal(isOpen(env), true);
  env.$('stN').fire('keydown', { key: 'Escape' });
  closed('Escape');
  open(env, third);
  env.click(env.$('dim'));
  closed('the map behind it');
});

test('a link to a street opens it, and closing it stays on the map', (t) => {
  const env = openHome(t, { url: '#street-dan-shomron' });
  assert.equal(env.firstPaint, true);
  assert.equal(text(env, 'stN'), 'דן שומרון');
  assert.equal(env.selected().name, 'דן שומרון', 'and it is the street in front on the map');
  env.click(env.$('stX'));
  assert.equal(isOpen(env), false);
  assert.deepEqual(env.visited, ['#map']);
  env.go('street-nowhere');
  assert.equal(env.view(), 'map', 'a street that is not here is just the map');
  assert.equal(isOpen(env), false);
});

test('phone: only the panel can be reached; desktop: the list next to it stays in use', (t) => {
  const phone = openHome(t, { url: '#street-herzl' });
  assert.equal(phone.$('street').getAttribute('aria-modal'), 'true');
  assert.deepEqual([phone.$('map').inert, phone.$('tabs').inert], [true, true]);
  phone.click(phone.$('stX'));
  assert.deepEqual([phone.$('map').inert, phone.$('tabs').inert, phone.$('dim').hidden], [false, false, true]);

  t.mock.timers.reset();
  const env = openHome(t, { url: '#street-herzl', width: 1280, height: 800 });
  assert.equal(env.$('street').getAttribute('aria-modal'), null);
  assert.deepEqual([env.$('map').inert, env.$('sheet').inert], [false, false]);
  for (const mark of [env.$('tags').querySelector('.pwh-pin'), env.$('tags').querySelector('.pwh-on')]) {
    const [x] = env.onScreen(mark);
    assert.ok(x > 0 && x < 1280 - 850, `${mark.textContent} is behind the panel: ${x}`);
  }
  // Another card, or a street on the map: the panel follows, and Back still closes it.
  env.click(env.cards()[4].el);
  assert.equal(text(env, 'stN'), env.cards()[4].name);
  env.click(env.$('tags').children[1]);
  assert.equal(text(env, 'stN'), env.cards()[1].name);
  assert.equal(env.visited.length, 1);

  env.win.innerWidth = 1000;
  env.win.fire('resize');
  assert.deepEqual([env.$('map').inert, env.$('sheet').inert, env.$('top').inert], [false, true, true], 'here it covers the list');
});

test('desktop: a new destination or arrival time updates the open street instead of switching it', (t) => {
  const env = openHome(t, { model: true, url: '#street-ben-gurion', width: 1280, height: 800 });
  slide(env, 5);
  env.click(env.$('destB'));
  env.$('destT').fire('keydown', { key: 'Escape' });
  assert.equal(isOpen(env), true, 'Escape closes the menu first');
  env.click(env.$('destB'));
  env.click(env.button('destL', 'כיכר האחדות'));
  assert.equal(text(env, 'stN'), 'בן גוריון');
  assert.equal(env.selected().name, 'בן גוריון');
  assert.match(text(env, 'stWalk'), /אל כיכר האחדות$/);
  assert.equal(env.$('stGo').getAttribute('href'), env.selected().waze);
  env.click(env.button('when', 'עוד חצי שעה'));
  assert.equal(text(env, 'stT'), 'עוד חצי שעה');
});

test('«אני עוזב» from the panel: the report counts at once and shows in plain words', (t) => {
  const env = openHome(t, { model: true, url: '#street-herzl' });
  slide(env, 6);
  env.click(env.$('stLeave'));
  assert.equal(text(env, 'stT'), 'עכשיו', 'a report is about right now');
  const pct = Number(text(env, 'stP'));
  assert.ok(pct > 62);
  assert.equal(env.selected().pct, pct);
  assert.equal(text(env, 'stRep'), 'דיווח אחד על מקום שהתפנה, לפני פחות מדקה');
  assert.equal(env.$('stWhy').children[2].textContent, `דיווחי נהגים+${pct - 62}`);
  assert.match(env.win.toast, /בדפדפן הזה בלבד \(דמו\)/);
  assert.equal(text(env, 'stB'), `הכי קל עכשיו, סיכוי של ${pct}% (הערכת דמו)`);
  t.mock.timers.tick(5 * 60000);
  assert.match(text(env, 'stRep'), /לפני [45] דקות$/, 'an open panel keeps up with the clock');
  assert.ok(Number(text(env, 'stP')) < pct, 'and the report fades');
  t.mock.timers.tick(120 * 60000);
  assert.match(text(env, 'stRep'), /^אין דיווחים/);
});

test('with nothing new to say, an open panel still moves to the next hour', (t) => {
  const env = openHome(t, { url: '#street-herzl', now: Date.UTC(2026, 11, 27, 9, 58) });
  t.mock.timers.tick(60000);
  const ticks = () => env.$('stM').children.map((s) => s.attrs.style);
  const before = ticks();
  t.mock.timers.tick(2 * 60000);
  assert.notDeepEqual(ticks(), before);
});

test('what the old street card offered is still here', (t) => {
  const env = openHome(t, { url: '#street-raziel' });
  const i = env.win.STREETS_DEF.findIndex((s) => s.name === 'רזיאל');
  env.click(env.button('street', 'שיתוף בוואטסאפ'));
  env.click(env.button('street', 'כן, מהר'));
  env.click(env.button('street', 'כן, לקח זמן'));
  env.click(env.button('street', 'לא'));
  assert.deepEqual(env.asked, [`shareWhatsApp ${i}`, `answerFound ${i} fast`, `answerFound ${i} slow`, `answerFound ${i} no`]);
  assert.equal(isOpen(env), true);

  // The booking demo opens on top; Escape and closing it bring back the panel, not the map.
  env.asked.length = 0;
  const booking = env.button('street', 'הזמנת מקום');
  booking.focus();
  env.click(booking);
  assert.deepEqual(env.asked, [`openReserve ${i}`]);
  assert.equal(env.doc.activeElement.id, 'reserveConfirmBtn');
  env.doc.activeElement.fire('keydown', { key: 'Escape' });
  assert.equal(isOpen(env), true);
  env.win.closeReserve();
  assert.equal(env.doc.activeElement, booking);

  env.asked.length = 0;
  env.click(env.button('street', 'הדמיית נסיעה'));
  assert.equal(env.view(), 'classic');
  assert.equal(isOpen(env), false);
  assert.deepEqual(env.asked, [`selectStreet ${i}`]);
  env.win.realMap = { invalidateSize() {} };
  t.mock.timers.tick(200);
  assert.deepEqual(env.asked, [`selectStreet ${i}`, 'startNavigation'], 'the drive starts when the full map is ready');
});

test('the panel says on itself that it is a demonstration and an estimate', () => {
  const panel = html.slice(html.indexOf('id="pwh-street"'), html.indexOf('id="pwh-tabs"'));
  assert.match(panel.slice(0, panel.indexOf('pwh-stBody')), /הדגמה, לא מדידה ברחוב/, 'above everything that scrolls');
  assert.match(panel, /הסיכוי הוא הערכה לפי שעה ודיווחים, לא מדידה ברחוב ולא הבטחה/);
  assert.match(panel, /לא ניווט אמיתי/);
  assert.match(panel, /בלי תשלום ובלי מקום שמור באמת/);
});

test('drivers meet no model names, constants or file names on the street card and the map', () => {
  const card = html.slice(html.indexOf('function renderStreetCard'), html.indexOf('function selectStreet('));
  assert.doesNotMatch(card, /modelVersion|COMMUNITY_REPORT|GeoJSON|GIS/);
  assert.match(card, /הדגמה, לא מדידה ברחוב/);
  const shown = html.split('\n').map((line) => line.split('// ')[0]).join('\n'); // code comments may keep them
  for (const word of ['pw-availability', 'COMMUNITY_REPORT ', 'marketplace.html\')', 'Tranzila', 'דטרמיניסטי', 'בריפו', 'AS-IS']) assert.ok(!shown.includes(word), word);
});
