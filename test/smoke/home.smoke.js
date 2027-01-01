// Headless smoke test of the opening screen (`/`): pick a destination, change the time,
// report «אני עוזב», open one street and read an hour, open the car park and the index, cross to the full map and back.
// Runs offline like index-390.smoke.js. Not part of `npm test`: `npm run test:smoke`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { /* optional, see above */ }

const root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
let server, base, browser;
test.before(async () => {
  if (!chromium) return;
  server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (server) server.close();
});

for (const [width, height] of [[390, 844], [768, 1024], [1280, 800]]) {
  test(`opening screen at ${width}px`, async (t) => {
    if (!browser) { t.skip('playwright not installed in environment'); return; }
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 600, hasTouch: width < 600, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', serviceWorkers: 'block', reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // No network at all: the opening screen must not need Leaflet or map tiles.
    await page.route('**/*', (r) => (new URL(r.request().url()).origin === base ? r.continue() : r.abort()));
    const fits = async (name) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' scrolls sideways');
    try {
      await page.goto(base + '/', { waitUntil: 'load' });
      assert.equal(await page.locator('.pwh-st').count(), 9);
      assert.equal(await page.locator('#atidimWelcomeHero').isVisible(), false);
      assert.ok(await page.locator('#pwh-img').evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
      await page.click('#pwh-destB');
      await page.click('#pwh-destL button:has-text("קניון השרון")');
      assert.equal(await page.textContent('#pwh-destT'), 'קניון השרון');
      await page.click('#pwh-when button[data-min="60"]');
      assert.equal(await page.evaluate(() => selectedArrivalOffsetMin), 60, 'both maps share the arrival time');
      await page.click('#pwh-leave');
      assert.equal(await page.evaluate(() => PW_COMMUNITY_REPORTS.length), 1);
      assert.match(await page.textContent('#toast'), /בדפדפן הזה בלבד \(דמו\)/);
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.pwh-st')].every((c) =>
        parseInt(c.querySelector('.pwh-pct').textContent, 10) === getCurrentHourAvailabilityPct(Number(c.querySelector('[data-street]').dataset.street)))));
      assert.match(await page.getAttribute('.pwh-st.pwh-on a', 'href'), /^https:\/\/waze\.com\/ul\?ll=/);
      await fits('map');

      // one street up close: drag along the day, book (demo), Escape twice, Back
      const panel = page.locator('#pwh-street');
      const focused = () => page.evaluate(() => document.activeElement.id || document.activeElement.textContent);
      const details = page.locator('.pwh-st.pwh-on [data-street]');
      await details.click();
      await panel.waitFor();
      assert.match(page.url(), /#street-[a-z-]+$/);
      assert.equal(await focused(), 'pwh-stN');
      assert.equal(await page.textContent('#pwh-stP'), String(await page.evaluate(() => getCurrentHourAvailabilityPct(selectedStreetIdx, 0))));
      assert.equal(await page.textContent('#pwh-stRep'), 'דיווח אחד על מקום שהתפנה, לפני פחות מדקה');
      const day = await page.locator('#pwh-stC').boundingBox();
      await page.mouse.move(day.x + 30, day.y + 60);
      await page.mouse.down();
      await page.mouse.move(day.x + day.width / 2, day.y + 60, { steps: 4 });
      await page.mouse.up();
      assert.match(await page.textContent('#pwh-stT'), /^(היום|מחר) ב-\d\d:00$/);
      await fits('street');
      await panel.locator('[data-do="reserve"]').click();
      await page.locator('#reserveModal.show').waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#reserveModal').isVisible(), false);
      assert.match(await focused(), /הזמנת מקום/);
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden' });
      assert.equal(await focused(), 'פרטים ושעות');
      await details.click();
      await panel.waitFor();
      await page.goBack();
      await panel.waitFor({ state: 'hidden' });
      await page.click('.pwh-tabs a[href="#lot"]');
      await page.locator('#pwh-iso').waitFor();
      const noon = await page.textContent('#pwh-freeN');
      await page.locator('#pwh-hr').fill('20');
      assert.notEqual(await page.textContent('#pwh-freeN'), noon);
      await fits('car park');
      await page.click('.pwh-tabs a[href="#more"]');
      await fits('index');
      await page.click('[data-act="history"]');
      await page.locator('#historySheet.open').waitFor();
      assert.ok(await page.locator('#mapWrap').isVisible());
      await fits('full map');
      await page.goBack();
      await page.locator('#pwh-more').waitFor(); // the browser's back button returns to the index
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
}
