// demo/live-lot.html on the static site: the shared store runs in the browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { createLocalBackend, KEY, DEMO_NAME } = require('../src/lib/live-lot-local.js');

const root = path.join(__dirname, '..');

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}

function tab(storage) {
  const send = createLocalBackend({ storage });
  let token = '';
  const call = async (method, url, body) => {
    const headers = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const r = await send(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  return { call, login: async (name, role) => { const r = await call('POST', '/api/session', { name, role }); token = r.body.token; return r; } };
}

test('a driver can sign in with no server and finds a free bay to take', async () => {
  const driver = tab(fakeStorage());
  assert.equal((await driver.login('נועה', 'driver')).status, 201);
  const lots = (await driver.call('GET', '/api/lots')).body;
  assert.equal(lots.length, 1);
  assert.equal(lots[0].name, DEMO_NAME);
  assert.equal(lots[0].free, 3);
  assert.equal((await driver.call('POST', `/api/lots/${lots[0].id}/spots/P2/claim`)).status, 200);
});

test('two tabs share the lot: the manager frees a bay and the driver sees it', async () => {
  const storage = fakeStorage();
  const manager = tab(storage);
  const driver = tab(storage);
  await manager.login('דן', 'manager');
  await driver.login('נועה', 'driver');
  const lot = (await driver.call('GET', '/api/lots')).body[0];
  const seen = (await driver.call('GET', `/api/lots/${lot.id}`)).body;
  assert.equal((await manager.call('GET', `/api/lots/${lot.id}`)).body.mine, true, 'the visiting manager controls the demo lot');
  assert.equal((await manager.call('POST', `/api/lots/${lot.id}/spots/P1`, { occupied: false })).status, 200);
  const next = (await driver.call('GET', `/api/lots/${lot.id}?since=${seen.version}`)).body;
  assert.deepEqual(next.events.map((e) => [e.kind, e.spotId]), [['freed', 'P1']]);
});

test('a broken or blocked storage starts a fresh demo instead of failing', async () => {
  const broken = fakeStorage();
  broken.map.set(KEY, '{not json');
  assert.equal((await tab(broken).login('א', 'driver')).status, 201);
  const blocked = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const t = tab(blocked);
  await t.login('ב', 'driver');
  assert.equal((await t.call('GET', '/api/lots')).status, 200, 'the session survives in memory');
});

test('the three files work as plain page scripts and keep the lot in localStorage', async () => {
  const localStorage = fakeStorage();
  const page = vm.createContext({ crypto: globalThis.crypto, localStorage, Request, Response, URL, console });
  for (const f of ['server/store.js', 'server/app.js', 'src/lib/live-lot-local.js']) {
    const file = path.join(root, f);
    vm.runInContext(fs.readFileSync(file, 'utf8'), page, { filename: pathToFileURL(file).href });
  }
  const send = page.ParkWizLiveLotLocal.createLocalBackend();
  const r = await send('/api/session', { method: 'POST', body: JSON.stringify({ name: 'נועה', role: 'driver' }) });
  assert.equal(r.status, 201);
  assert.ok(localStorage.map.has(KEY), 'the next tab finds the same lot');
});

test('a page whose browser blocks localStorage still signs in', async () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    const r = await createLocalBackend()('/api/session', { method: 'POST', body: JSON.stringify({ name: 'נועה', role: 'driver' }) });
    assert.equal(r.status, 201);
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});

test('the page loads the browser backend and it is precached', () => {
  const html = fs.readFileSync(path.join(root, 'demo/live-lot.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const f of ['server/store.js', 'server/app.js', 'src/lib/live-lot-local.js']) {
    assert.ok(html.includes(`<script src="../${f}"></script>`), f);
    assert.ok(sw.includes(`'./${f}'`), `${f} precached`);
  }
});
