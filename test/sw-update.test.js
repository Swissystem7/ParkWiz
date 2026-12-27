// The first visit after a release shows the release. The worker used to answer from the
// saved copy first, so a returning driver met the old site once more after every update.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ORIGIN = 'https://parkwiz.test';
const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const answer = (body, status = 200) => ({ body, status, type: 'basic', clone: () => answer(body, status) });

function worker(saved, network) {
  const store = new Map(Object.entries(saved).map(([url, body]) => [ORIGIN + url, answer(body)]));
  const on = {}, win = {
    self: { addEventListener: (name, fn) => { on[name] = fn; }, location: { origin: ORIGIN } },
    caches: {
      match: async (req, how) => store.get(how?.ignoreSearch ? req.url.split('?')[0] : req.url),
      open: async () => ({ put: async (req, res) => { store.set(req.url, res); } }),
    },
    fetch: (req) => network(req),
    setTimeout: (fn) => { win.tooSlow = fn; },
    URL,
  };
  vm.runInNewContext(source, win, { filename: 'sw.js' });
  const ask = async (url, more = {}) => {
    const waited = [];
    let res = null;
    on.fetch({ request: { url: url.startsWith('http') ? url : ORIGIN + url, method: 'GET', mode: 'no-cors', ...more }, clientId: 'page', resultingClientId: 'page', respondWith(p) { res = p; }, waitUntil(p) { waited.push(p); } });
    const body = res && (await res).body;
    await Promise.all(waited);
    return body;
  };
  return { ask, open: (url) => ask(url, { mode: 'navigate' }), saved: (url) => store.get(ORIGIN + url)?.body, win };
}
const offline = async () => { throw new TypeError('offline'); };
const tick = () => new Promise((resolve) => { setImmediate(resolve); });

test('the first visit after a release gets the new page with its new files, and saves both', async () => {
  const sw = worker({ '/index.html': 'old page', '/src/lib/home-view.js': 'old code' }, async (req) => answer('new ' + req.url.slice(ORIGIN.length)));
  assert.equal(await sw.open('/index.html'), 'new /index.html');
  assert.equal(await sw.ask('/src/lib/home-view.js'), 'new /src/lib/home-view.js');
  assert.equal(sw.saved('/index.html'), 'new /index.html');
  sw.win.tooSlow();
  await tick();
  assert.equal(await sw.ask('/src/lib/home-view.js'), 'new /src/lib/home-view.js', 'a clock that runs out later changes nothing');
});

test('with no network the saved page opens, also from a link with a query, and keeps to saved files', async () => {
  const sw = worker({ '/': 'saved page', '/src/lib/home-view.js': 'saved code' }, offline);
  assert.equal(await sw.open('/?utm_source=x'), 'saved page');
  assert.equal(await sw.ask('/src/lib/home-view.js'), 'saved code');
  await assert.rejects(sw.ask('/never-saved.js'), /offline/);
});

test('a page that takes too long opens from the saved copy, and never with new code under it', async () => {
  let late;
  const sw = worker({ '/offer.html': 'saved offer', '/a.js': 'saved code' }, (req) => (req.mode === 'navigate' ? new Promise((resolve) => { late = resolve; }) : Promise.resolve(answer('new code'))));
  const opening = sw.open('/offer.html');
  sw.win.tooSlow();
  await tick();
  late(answer('new offer'));
  assert.equal(await opening, 'saved offer');
  assert.equal(await sw.ask('/a.js'), 'saved code');
  assert.equal(sw.saved('/offer.html'), 'new offer', 'the next visit has it');
});

test('a slow page that was never saved is waited for', async () => {
  let late;
  const sw = worker({}, () => new Promise((resolve) => { late = resolve; }));
  const opening = sw.open('/pilot.html');
  sw.win.tooSlow();
  await tick();
  late(answer('pilot'));
  assert.equal(await opening, 'pilot');
});

test('a server error does not replace or hide the saved page; a missing one stays missing', async () => {
  const sw = worker({ '/pilot.html': 'saved pilot' }, async () => answer('error', 503));
  assert.equal(await sw.open('/pilot.html'), 'saved pilot');
  assert.equal(sw.saved('/pilot.html'), 'saved pilot');
  assert.equal(await sw.open('/other.html'), 'error');
});

test('pictures and fonts come from the saved copy and are refreshed behind it', async () => {
  const sw = worker({ '/src/ui/netanya-map.webp': 'old map' }, async () => answer('new map'));
  assert.equal(await sw.ask('/src/ui/netanya-map.webp'), 'old map');
  assert.equal(sw.saved('/src/ui/netanya-map.webp'), 'new map');
  assert.equal(await sw.ask('/icon.svg'), 'new map', 'the first time there is only the network');
});

test('other sites and anything but a read are left alone', async () => {
  const sw = worker({}, async () => answer('x'));
  assert.equal(await sw.ask('https://tile.openstreetmap.org/1.png'), null);
  assert.equal(await sw.ask('/api/assign', { method: 'POST' }), null);
});
