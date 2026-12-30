// What a driver sees on the opening screen, tapped through from end to end without a
// browser (test/helpers/home-page.js). In a real browser: test/smoke/home.smoke.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openHome } = require('./helpers/home-page.js');
const home = require('../src/lib/home-view.js');
const lot = require('../src/lib/atidim-lot.js');

const chosen = (env, part, attr) => env.$(part).querySelectorAll('button').filter((b) => b.getAttribute(attr) === 'true').map((b) => b.textContent).join();
const tag = (env) => env.$('tags').querySelector('.pwh-on');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} is not ${b}`);

test('the screen opens on the street map with the best street first', (t) => {
  const env = openHome(t);
  assert.equal(env.firstPaint, true, 'the map is there before the scripts at the bottom');
  assert.equal(env.view(), 'map');
  assert.equal(env.$('img').src, 'src/ui/netanya-map.webp');
  assert.equal(env.$('destT').textContent, 'עיריית נתניה');
  assert.equal(chosen(env, 'when', 'aria-pressed'), 'עכשיו');
  assert.deepEqual(env.$('tabs').querySelectorAll('a').map((a) => a.getAttribute('aria-current')), ['page', null, null]);
  const cards = env.cards();
  assert.equal(cards.length, 9);
  assert.equal(cards[0].on, true);
  const worth = cards.map((c) => c.pct - 4 * parseInt(c.meta[1], 10));
  assert.deepEqual(worth, [...worth].sort((a, b) => b - a), 'chance against walking, best first');
  assert.equal(env.win.toast, undefined);
  assert.deepEqual(env.asked, []);
});

test('a card shows one chance everywhere: number, kerb drawing and map tag', (t) => {
  const env = openHome(t);
  const kinds = { blue: 'כחול-לבן, בתשלום', free: 'חינם', timed: 'מוגבל בזמן' };
  for (const [r, c] of env.cards().entries()) {
    const street = env.win.STREETS_DEF[c.street];
    assert.equal(c.name, street.name.replace(/"/g, '״'));
    assert.equal(c.pct, street.avail);
    assert.equal(c.meta[0], kinds[street.type]);
    assert.match(c.meta[1], /^[1-9]\d* דק׳ הליכה ליעד$/);
    assert.equal(c.free, Math.round(c.pct / 10));
    assert.equal(c.free + c.cars, 10);
    assert.equal(env.$('tags').children[r].getAttribute('aria-label'), `${c.name}, סיכוי ${c.pct} אחוז, הערכת דמו`);
    assert.equal(env.$('tags').children[r].textContent, c.pct + '%דמו');
  }
});

for (const [name, size] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) {
  test(`${name}: every destination is reachable, and stays in view next to its street`, (t) => {
    const env = openHome(t, size);
    const desktop = size.width > 900;
    const [right, bottom] = desktop ? [1280 - 430, 800] : [390, 844 - 72 - 290];
    for (const d of env.win.ParkWizHomeData.destinations) {
      env.click(env.$('destB'));
      assert.equal(env.$('destL').hidden, false);
      assert.equal(env.$('destB').getAttribute('aria-expanded'), 'true');
      env.click(env.button('destL', d.name));
      assert.equal(env.$('destT').textContent, d.name);
      assert.equal(chosen(env, 'destL', 'aria-current'), d.name);
      assert.equal(env.$('destL').hidden, true);
      assert.equal(env.doc.activeElement.id, 'pwh-destB', 'the keyboard stays where it was');
      const pin = env.$('tags').querySelector('.pwh-pin');
      assert.equal(pin.textContent, d.name);
      const best = env.selected();
      assert.equal(env.cards()[0].on, true, 'the best street is in front');
      assert.equal(best.meta[1], `${home.walkMinutes(env.win.ParkWizHomeData.streets.find((s) => s.name.replace(/"/g, '״') === best.name).pts, d.at, env.win.ParkWizHomeData.metersPerUnit)} דק׳ הליכה ליעד`);
      for (const mark of [pin, tag(env)]) {
        const [x, y] = env.onScreen(mark);
        assert.ok(x > 0 && x < right && y > 0 && y < bottom, `${d.name}: ${mark.textContent} is at ${x},${y}`);
      }
    }
  });
}

test('the route goes to the end of the street that is closest to the destination', (t) => {
  const env = openHome(t);
  const herzl = () => env.cards().find((c) => c.name === 'הרצל').waze;
  const fromCityHall = herzl();
  assert.match(fromCityHall, /^https:\/\/waze\.com\/ul\?ll=32\.\d{5},34\.\d{5}&navigate=yes$/);
  env.click(env.$('destB'));
  env.click(env.button('destL', 'קניון השרון'));
  assert.notEqual(herzl(), fromCityHall);
  const [, lat, lng] = /ll=([\d.]+),([\d.]+)/.exec(herzl());
  const [wantLat, wantLng] = home.toLatLng(env.win.ParkWizHomeData, [2086, 2062]);
  assert.ok(Math.abs(lat - wantLat) < 0.001 && Math.abs(lng - wantLng) < 0.001, 'the street end next to the mall');
});

test('the destination menu closes with Escape, with a tap on the map and on the way to street search', (t) => {
  const env = openHome(t);
  env.$('destT').fire('keydown', { key: 'Escape' });
  assert.ok(!env.doc.activeElement, 'Escape with no menu open does nothing');
  env.click(env.$('destB'));
  env.$('destL').fire('keydown', { key: 'a' });
  assert.equal(env.$('destL').hidden, false);
  env.$('destL').fire('keydown', { key: 'Escape' });
  assert.equal(env.$('destL').hidden, true);
  assert.equal(env.doc.activeElement.id, 'pwh-destB');
  env.click(env.$('destB'));
  env.$('img').fire('pointerdown', { pointerId: 1, clientX: 5, clientY: 400 });
  assert.equal(env.$('destL').hidden, true);
  env.click(env.$('destB'));
  env.click(env.$('destB'));
  assert.equal(env.$('destB').getAttribute('aria-expanded'), 'false');
  env.click(env.$('destB'));
  env.click(env.button('destL', 'חיפוש רחוב אחר'));
  assert.equal(env.view(), 'classic');
  assert.deepEqual(env.asked, ['switchNav search']);
  env.go('map');
  assert.equal(env.$('destL').hidden, true, 'and the menu is not left hanging over the map');
});

test('changing the arrival time changes the chances and the order, for both maps', (t) => {
  const env = openHome(t);
  const now = env.cards().map((c) => [c.name, c.pct]);
  env.click(env.button('when', 'עוד שעתיים'));
  assert.equal(env.win.selectedArrivalOffsetMin, 120);
  assert.equal(chosen(env, 'when', 'aria-pressed'), 'עוד שעתיים');
  const later = env.cards();
  assert.notDeepEqual(later.map((c) => [c.name, c.pct]), now);
  for (const c of later) assert.equal(c.pct, env.win.getCurrentHourAvailabilityPct(c.street, 120));
  assert.equal(later[0].on, true, 'the best street for that time is in front');
  env.click(env.$('when'));
  assert.equal(env.win.selectedArrivalOffsetMin, 120, 'the gap between the buttons is not a button');
  // The time picked on the full map comes along.
  env.go('classic');
  env.win.selectedArrivalOffsetMin = 30;
  env.go('map');
  assert.equal(chosen(env, 'when', 'aria-pressed'), 'עוד חצי שעה');
  for (const c of env.cards()) assert.equal(c.pct, env.win.getCurrentHourAvailabilityPct(c.street, 30));
});

test('phone: a tap on a card or a tag brings that street to the front', (t) => {
  const env = openHome(t);
  const box = env.$('cards');
  const inFront = (r) => near(env.cards()[r].el.getBoundingClientRect().right, 390 - 14, `card ${r}`);
  inFront(0);
  env.click(env.cards()[3].el.querySelector('h2'));
  assert.equal(env.selected().name, env.cards()[3].name);
  assert.equal(tag(env).dataset.r, '3');
  inFront(3);
  assert.equal(box.behavior, 'smooth');
  env.click(env.$('tags').children[6].querySelector('span'));
  assert.equal(env.selected().name, env.cards()[6].name);
  inFront(6);
  const before = env.selected().name;
  env.click(env.cards()[2].el.querySelector('a'));
  env.click(box);
  env.$('tags').fire('click');
  assert.equal(env.selected().name, before, 'the route link and the gaps do not switch streets');
});

test('phone: swiping the cards moves the map to the card in front', (t) => {
  const env = openHome(t);
  const box = env.$('cards');
  const swipe = (to) => { box.scrollLeft = to; box.fire('scroll'); };
  swipe(-200);
  swipe(-2 * 353 + 20);
  assert.equal(tag(env).dataset.r, '0', 'not while the finger is still moving');
  t.mock.timers.tick(90);
  assert.equal(tag(env).dataset.r, '2');
  assert.equal(env.selected().name, env.cards()[2].name);
  const there = env.$('world').style.transform;
  swipe(-2 * 353);
  t.mock.timers.tick(90);
  assert.equal(env.$('world').style.transform, there, 'settling on the same card leaves the map alone');
  // The scroll that a tap starts is not a swipe.
  env.click(env.$('tags').children[5]);
  swipe(-3 * 353);
  t.mock.timers.tick(90);
  assert.equal(tag(env).dataset.r, '5');
  t.mock.timers.tick(700);
  swipe(-3 * 353);
  t.mock.timers.tick(90);
  assert.equal(tag(env).dataset.r, '3');
});

test('desktop: the list scrolls down to the street picked on the map', (t) => {
  const env = openHome(t, { width: 1280, height: 800 });
  const box = env.$('cards');
  env.click(env.$('tags').children[4]);
  near(env.cards()[4].el.getBoundingClientRect().top, 172, 'the card is at the top of the list');
  box.scrollTop = 0;
  env.click(env.cards()[1].el);
  assert.equal(env.selected().name, env.cards()[1].name);
  assert.equal(box.scrollTop, 0, 'a card already under the pointer does not jump');
  t.mock.timers.tick(1000);
  box.scrollTop = 900;
  box.fire('scroll');
  t.mock.timers.tick(200);
  assert.equal(env.selected().name, env.cards()[1].name, 'browsing the list does not change the choice');
});

test('«אני עוזב» raises the chance of the street in front and says it stays in this browser', (t) => {
  const env = openHome(t);
  env.click(env.$('tags').children[4]);
  const was = env.selected();
  env.click(env.$('leave'));
  const is = env.selected();
  assert.deepEqual(env.win.PW_COMMUNITY_REPORTS, [was.street]);
  assert.equal(is.name, was.name, 'the same street stays in front after the list is sorted again');
  assert.equal(is.pct, was.pct + 9);
  assert.equal(tag(env).textContent, is.pct + '%דמו');
  assert.equal(env.win.toast, `תודה! הערכת הדמו ל${was.name} עלתה מ-${was.pct}% ל-${is.pct}%. הדיווח נרשם בדפדפן הזה בלבד (דמו).`);
  assert.equal(env.$('cards').behavior, 'auto');
});

test('«אני עוזב» is about right now, from any tab, and promises no rise that did not happen', (t) => {
  const env = openHome(t, { change: (win) => { win.STREETS_DEF.forEach((s) => { s.avail = 100; }); } });
  env.click(env.button('when', 'עוד שעה'));
  env.click(env.$('tabs').children[3]);
  assert.equal(env.view(), 'more');
  env.click(env.$('leave').querySelector('svg'));
  assert.equal(env.view(), 'map');
  assert.equal(env.win.location.hash, '#map');
  assert.equal(env.win.selectedArrivalOffsetMin, 0);
  assert.equal(chosen(env, 'when', 'aria-pressed'), 'עכשיו');
  assert.equal(env.selected().pct, 100);
  assert.equal(env.win.toast, 'תודה! הדיווח נרשם בדפדפן הזה בלבד (דמו).');
});

test('a report that the driver demo holds back changes no chance and thanks nobody', (t) => {
  const env = openHome(t, { change: (win) => { win.startLeaving = () => {}; } });
  env.click(env.button('when', 'עוד שעתיים'));
  env.click(env.$('leave'));
  assert.equal(env.win.toast, undefined);
  assert.equal(chosen(env, 'when', 'aria-pressed'), 'עכשיו');
  for (const c of env.cards()) assert.equal(c.pct, env.win.STREETS_DEF[c.street].avail, `${c.name}: the cards say what the chosen time says`);
});

test('the zoom buttons and the wheel stop at the edges of the map', (t) => {
  const env = openHome(t);
  const { w, h } = env.win.ParkWizHomeData;
  const covered = () => {
    const c = env.camera();
    assert.ok(c.x <= 0 && c.y <= 0 && c.x + w * c.z >= 390 && c.y + h * c.z >= 844 - 72 - 290, 'no empty strip next to the map');
    assert.equal(env.$('world').style['--z'], c.z, 'labels keep their size');
    return c.z;
  };
  const start = covered();
  env.click(env.$('zi'));
  near(covered(), start * 1.35, 'one step in');
  assert.equal(env.$('world').classList.contains('pwh-go'), true, 'and it glides');
  for (let i = 0; i < 9; i++) env.click(env.$('zi'));
  assert.equal(covered(), 1.1);
  for (let i = 0; i < 12; i++) env.click(env.$('zo'));
  assert.equal(covered(), 0.2);
  assert.equal(env.$('img').fire('wheel', { deltaY: -100 }).prevented, true);
  near(covered(), 0.23, 'wheel up');
  env.$('img').fire('wheel', { deltaY: 100 });
  assert.ok(covered() < 0.23);
  const z = env.camera().z;
  assert.equal(env.$('cards').fire('wheel', { deltaY: -100 }).prevented, false, 'over the cards the wheel scrolls the cards');
  assert.equal(env.camera().z, z);
});

test('one finger drags the map, two fingers zoom it, and lifting ends both', (t) => {
  const env = openHome(t);
  const finger = (type, pointerId, clientX, clientY, on = env.$('img')) => on.fire(type, { pointerId, clientX, clientY });
  for (let i = 0; i < 3; i++) env.click(env.$('zi'));
  const a = env.camera();
  finger('pointermove', 1, 50, 50);
  assert.deepEqual(env.camera(), a, 'a mouse that only passes by moves nothing');
  finger('pointerdown', 1, 200, 200);
  assert.equal(env.$('map').captured, 1);
  finger('pointermove', 1, 170, 240);
  const b = env.camera();
  near(b.x, a.x - 30, 'the map follows the finger sideways');
  near(b.y, a.y + 40, 'and down');
  assert.equal(env.$('world').classList.contains('pwh-go'), false, 'with no lag');

  finger('pointerdown', 2, 170, 340);
  finger('pointermove', 2, 170, 290);
  near(env.camera().z, b.z / 2, 'fingers at half the distance show twice as much');
  finger('pointermove', 2, 170, 240);
  assert.ok(env.camera().z >= 0.2, 'fingers that touch do not make the map vanish');
  finger('pointerup', 2, 170, 240);
  finger('pointercancel', 1, 170, 240);
  const c = env.camera();
  finger('pointermove', 1, 10, 10);
  assert.deepEqual(env.camera(), c);

  finger('pointerdown', 3, 200, 200, env.$('cards'));
  finger('pointermove', 3, 100, 100, env.$('cards'));
  assert.deepEqual(env.camera(), c, 'a finger on the cards does not drag the map');
});

test('the car park by the hour: the big number, the drawing and the signs agree', (t) => {
  for (const [width, dpr] of [[390, 2], [1280, 0]]) {
    const env = openHome(t, { url: '#lot', width, dpr });
    t.mock.timers.reset();
    assert.equal(env.view(), 'lot');
    for (const point of lot.getHourlyCurve()) {
      env.$('hr').value = String(point.hour);
      env.$('hr').fire('input');
      assert.equal(env.$('freeN').textContent, String(point.available));
      assert.equal(env.$('freeT').textContent, 'מקומות פנוייםמתוך 220');
      assert.equal(env.$('hrL').textContent, `יום טיפוסי, שעה ${point.label}`);
      assert.equal(env.$('hr').getAttribute('aria-valuetext'), `${point.label}, ${point.available} פנויים`);
      assert.equal(env.$('iso').getAttribute('aria-label'), `איור הדגמה. בשעה ${point.label}: ${point.available} מקומות פנויים מתוך 220`);
      assert.equal(env.shapes.filter((s) => s.color === '#ffc90a').length, point.available, 'one yellow bay for each free one');
      assert.equal(env.shapes.filter((s) => s.color === 'rgba(0,0,0,.28)').length, point.occupied, 'one car for each taken one');
      const signs = env.$('zones').children.map((li) => li.textContent.replace(/[\u200e\u200f]/g, ''));
      assert.deepEqual(signs.map((s) => s.replace(/: \d+ פנויים$/, '')), ['אזור A, קרקע', 'אזור B, מפלס -1', 'אזור C, מתחם 7']);
      assert.equal(signs.reduce((sum, s) => sum + Number(/(\d+) פנויים$/.exec(s)[1]), 0), point.available);
      const m = lot.computeArrivalMargin(point.hour);
      assert.equal(env.$('margin').textContent, `מגיעים ב-${point.label}? כדאי לתכנן בין ${m.from} ל-${m.to}. ${m.textHe.split(' · ')[1]}.`);
      assert.match(env.$('margin').textContent, /\d\d:\d\d\. \S.*פנוי/);
      const bars = env.$('curve').children;
      assert.equal(bars.length, 24);
      assert.deepEqual(bars.flatMap((b, i) => (b.getAttribute('fill') === '#ffc90a' ? [i] : [])), [point.hour], 'the chosen hour is marked');
    }
    const [w, h] = [Math.min(width, 1180), parseInt(env.$('iso').style.height, 10)];
    assert.equal(env.$('iso').width, w * (dpr || 1));
    for (const [x, y] of env.shapes.flatMap((s) => s.pts)) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, `${width}px: nothing is cut off at ${x},${y}`);
  }
});

test('the car park and the map are drawn again when the phone is turned', (t) => {
  const env = openHome(t, { url: '#lot' });
  const phone = env.$('iso').width;
  env.win.innerWidth = 844;
  env.win.innerHeight = 390;
  env.win.fire('resize');
  assert.ok(env.$('iso').width > phone);
  env.go('map');
  const before = env.$('world').style.transform;
  Object.assign(env.win, { innerWidth: 390, innerHeight: 844 });
  env.win.fire('resize');
  assert.notEqual(env.$('world').style.transform, before);
  env.go('more');
  const kept = env.$('world').style.transform;
  env.win.fire('resize');
  assert.equal(env.$('world').style.transform, kept);
});

test('«עוד»: every button opens its own tool of the full map', (t) => {
  const env = openHome(t, { url: '#more' });
  const press = (text) => {
    env.go('more');
    env.asked.length = 0;
    env.click(env.button('more', text));
    assert.equal(env.view(), 'classic', text);
    return env.asked.join();
  };
  assert.equal(press('המפה המלאה'), 'pwWelcome', 'the three opening steps explain this map');
  assert.equal(press('חיפוש רחוב'), 'switchNav search');
  assert.equal(press('שכבת חום'), 'toggleHeatmap');
  assert.equal(press('היסטוריית חניות'), 'toggleHistory');
  assert.equal(press('החשבון שלי'), 'switchNav profile');
  assert.equal(press('תכנון חניה מראש'), 'toggleSideSheet');
  assert.equal(env.doc.activeElement.id, 'vacDest');
  assert.equal(env.doc.inView.id, 'vacDest');
  assert.equal(press('יצירת קשר'), 'pwGoContact');
  assert.equal(press('משוב על הדמו'), 'pwOpenFeedback');
  assert.equal(press('תנאי שימוש'), 'pwOpenLegal terms');
  assert.equal(press('מדיניות פרטיות'), 'pwOpenLegal privacy');
  press('דמו הנהגים');
  assert.equal(env.doc.getElementById('pwConsumerToggle').clicks, 1);
  assert.equal(env.win.toast, 'דמו הנהגים מוסתר');
  press('דף הפתיחה לעתידים');
  assert.equal(env.doc.getElementById('btnOpenHero').clicks, 1);
  assert.equal(press('מגרשי חניה עירוניים'), '');
  env.win.realMap = { invalidateSize() {} };
  t.mock.timers.tick(200);
  assert.deepEqual(env.asked, ['toggleTlvLayer'], 'as soon as the full map is ready');
});

test('the full map opens from a street and hands back the same street', (t) => {
  const env = openHome(t);
  env.click(env.$('tags').children[3]);
  const street = env.selected();
  let fitted = 0;
  const looked = [];
  env.win.segLayers[street.street] = { getBounds: () => street.name };
  env.win.realMap = { invalidateSize() { fitted++; }, fitBounds(where) { looked.push(where); } };
  env.click(street.el.querySelector('button'));
  env.click(env.button('street', 'הרחוב במפה המלאה'));
  assert.equal(env.view(), 'classic');
  assert.deepEqual(env.asked, [`selectStreet ${street.street}`, 'closeStreetCard']);
  assert.deepEqual(looked, [street.name], 'the map moves to that street');
  assert.equal(fitted, 1, 'the uncovered map measures itself again');
  assert.equal(env.doc.body.classList.contains('pwh-home'), false);
  assert.equal(env.doc.body.classList.contains('pwh-full'), true);
  assert.equal(env.doc.getElementById('atidimWelcomeHero').hidden, true);
  env.click(env.doc.body.querySelector('.pwh-back'));
  assert.equal(env.view(), 'map');
  assert.equal(env.doc.body.classList.contains('pwh-home'), true);
  assert.equal(env.selected().name, street.name);
  assert.deepEqual(env.win.scrolledTo, [0, 0]);
  assert.equal(env.doc.activeElement.textContent, 'סיכויי חניה ברחובות נתניה, הדגמה');
  env.go('classic');
  assert.equal(env.asked.filter((a) => a.startsWith('selectStreet')).length, 1, 'the street is opened once, not on every visit');
});

test('going back leaves no window of the full map open over the opening screen', (t) => {
  const env = openHome(t, { url: '#more' });
  const feedback = env.doc.getElementById('pwFbOverlay');
  env.click(env.button('more', 'משוב על הדמו'));
  feedback.classList.add('show');
  env.asked.length = 0;
  env.win.history.back();
  env.settle();
  assert.equal(env.view(), 'more');
  assert.equal(feedback.classList.contains('show'), false);
  assert.deepEqual(env.asked, ['switchNav map'], 'the account, the history and the street list close too');
});

test('going back from a street closes the booking demo that was open over it', (t) => {
  const env = openHome(t);
  env.click(env.selected().el.querySelector('button'));
  env.click(env.button('street', 'הזמנת מקום מראש'));
  const booking = env.doc.getElementById('reserveModal');
  assert.equal(booking.classList.contains('show'), true);
  env.win.history.back();
  env.settle();
  assert.equal(env.view(), 'map');
  assert.equal(booking.classList.contains('show'), false);
});

test('a sign-up window that «אני עוזב» opened from another tab stays open', (t) => {
  const env = openHome(t, { url: '#lot' });
  const signUp = env.doc.getElementById('pwFbOverlay');
  env.win.startLeaving = () => { signUp.classList.add('show'); };
  env.click(env.$('leave'));
  assert.equal(env.view(), 'map');
  assert.equal(signUp.classList.contains('show'), true);
});

test('the tabs move between the screens and tell a screen reader which one is open', (t) => {
  const env = openHome(t);
  const [streets, , park, more] = env.$('tabs').children;
  for (const [link, view, title] of [[park, 'lot', 'חניון פארק עתידים'], [more, 'more', 'כל מה שיש ב-ParkWiz'], [streets, 'map', 'סיכויי חניה ברחובות נתניה, הדגמה']]) {
    env.click(link);
    assert.equal(env.view(), view);
    assert.equal(env.doc.activeElement.textContent, title);
    assert.deepEqual([streets, park, more].filter((a) => a.getAttribute('aria-current')).map((a) => a.hash), [link.hash]);
  }
});

test('links that were already sent open the full map, without the opening screen flashing', (t) => {
  const old = openHome(t, { url: '#pwContact' });
  assert.equal(old.firstPaint, false);
  assert.equal(old.view(), 'classic');
  assert.equal(old.doc.body.classList.contains('pwh-full'), false, 'an old anchor finds the page it knew');
  assert.equal(old.$('img').src, undefined, 'and does not download the map picture');
  t.mock.timers.reset();
  const direct = openHome(t, { url: '#classic' });
  assert.equal(direct.view(), 'classic');
  assert.equal(direct.doc.body.classList.contains('pwh-full'), true);
});

test('an open map follows the clock once a minute, and rests when nobody looks', (t) => {
  const env = openHome(t);
  t.mock.timers.tick(60000);
  env.click(env.$('tags').children[2]);
  const { street, pct } = env.selected();
  env.win.STREETS_DEF[street].avail += 11;
  t.mock.timers.tick(59000);
  assert.equal(env.selected().pct, pct);
  t.mock.timers.tick(1000);
  assert.equal(env.selected().pct, pct + 11);
  assert.equal(env.selected().street, street, 'the street in front stays in front');
  const drawn = env.cards()[0].el;
  t.mock.timers.tick(60000);
  assert.ok(env.cards()[0].el === drawn, 'nothing changed, nothing is redrawn');
  env.doc.hidden = true;
  env.win.STREETS_DEF[street].avail -= 11;
  t.mock.timers.tick(60000);
  assert.ok(env.cards()[0].el === drawn, 'a tab in the background is left alone');
});

test('a page that opens with no size draws the map once it gets one', (t) => {
  const env = openHome(t, { width: 0 });
  assert.equal(env.cards().length, 9, 'the streets are already listed');
  assert.equal(env.$('world').style.transform, undefined);
  t.mock.timers.tick(60000);
  assert.equal(env.$('cards').behavior, undefined);
  env.win.innerWidth = 390;
  env.win.fire('resize');
  assert.ok(env.camera().z >= 0.2);
});

test('a destination on the street itself, and a parking type the legend does not know', (t) => {
  const env = openHome(t, { change: (win) => {
    win.ParkWizHomeData.destinations[0].at = [...win.ParkWizHomeData.streets.find((s) => s.name === 'רזיאל').pts[1]];
    win.STREETS_DEF.find((s) => s.name === 'רזיאל').type = 'permit';
  } });
  const card = env.selected();
  assert.equal(card.name, 'רזיאל');
  assert.deepEqual(card.meta, ['', '1 דק׳ הליכה ליעד'], 'no invented type');
  assert.equal(env.camera().z, 0.42, 'as close as the map goes by itself');
  assert.match(env.$('lines').children[1].children.at(-2).getAttribute('stroke'), /#8d949c/, 'a neutral grey kerb');
});

test('the screen survives a browser with no globalThis, a sheet not measured yet and a missing car park file', (t) => {
  const env = openHome(t, { oldBrowser: true, change: (win) => {
    win.ParkWizAtidimLot = undefined;
    const real = win.document.layout;
    win.document.layout = (el) => (el.id === 'pwh-sheet' ? [0, 0, 0, 0] : real(el));
  } });
  assert.equal(env.cards().length, 9);
  assert.ok(env.camera().z > 0);
  env.go('lot');
  assert.equal(env.view(), 'lot');
  assert.equal(env.$('freeN').textContent, '', 'no number rather than a made-up one');
  env.go('more');
  assert.equal(env.view(), 'more');
});

test('without its page the screen stays out of the way', (t) => {
  assert.equal(home.mount({}), null, 'no document at all');
  const env = openHome(t);
  assert.equal(env.win.ParkWizHome.mount(null), null, 'no app to ask for chances');
  env.win.ParkWizHomeData = undefined;
  assert.equal(env.win.ParkWizHome.mount({}), null, 'no map data');
  env.host.attrs.id = 'other';
  assert.equal(env.win.ParkWizHome.mount({}), null, 'no place for it');
});
