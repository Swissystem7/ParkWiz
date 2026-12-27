/* demo/live-lot.html without a server.
 *
 * The published site is static, so nothing answers /api there. This runs the
 * real backend (server/store.js + server/app.js) inside the page and keeps its
 * state in localStorage, so every tab of the same browser shares one lot. It is
 * a demo on one device: nothing is sent anywhere. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../../server/store'), require('../../server/app'));
  else root.ParkWizLiveLotLocal = factory(root.ParkWizStore, root.ParkWizApp);
})(typeof self !== 'undefined' ? self : this, function (Store, App) {
  'use strict';

  const KEY = 'parkwiz-live-lot-demo';
  const MAX_SESSIONS = 60;
  const DEMO_NAME = 'חניון הדגמה';
  // P2, P5 and P7 start free so a driver has something to take.
  const DEMO_SPOTS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: `P${n}`, occupied: ![2, 5, 7].includes(n) }));

  function browserStorage() {
    try {
      const s = globalThis.localStorage;
      s.getItem(KEY);
      return s;
    } catch (_) {
      return null; // storage blocked: this tab still works, on its own
    }
  }

  // Returns a drop-in for fetch(path, init) that answers from the browser.
  function createLocalBackend(options) {
    const storage = options && 'storage' in options ? options.storage : browserStorage();
    let memory = null;

    function read() {
      let raw = memory;
      try { if (storage) raw = storage.getItem(KEY) || memory; } catch (_) { /* keep memory */ }
      try {
        const saved = JSON.parse(raw);
        return saved && saved.lots && Object.keys(saved.sessions || {}).length < MAX_SESSIONS ? saved : null;
      } catch (_) {
        return null;
      }
    }

    function write(state) {
      memory = JSON.stringify(state);
      try { if (storage) storage.setItem(KEY, memory); } catch (_) { /* full or blocked */ }
    }

    function open() {
      const store = Store.createStore();
      const saved = read();
      if (saved) {
        store.load(saved);
      } else {
        const host = store.userForToken(store.createSession('מנהל הדגמה', 'manager').token);
        store.createLot(host, { name: DEMO_NAME, spots: DEMO_SPOTS });
      }
      return store;
    }

    return async function send(path, init) {
      // Re-read on every call: another tab may have changed the lot.
      const store = open();
      const before = JSON.stringify(store.toJSON());
      const response = await App.createApp(store).handle(new Request(new URL(path, 'http://local.demo'), init));
      const state = store.toJSON();
      if (response.status === 201 && path === '/api/session') {
        // A visiting manager runs the demo lot; otherwise it has no controls.
        const { user } = await response.clone().json();
        const demo = Object.values(state.lots)[0];
        if (user.role === 'manager' && demo) demo.ownerId = user.id;
      }
      const after = JSON.stringify(state);
      if (after !== before || memory === null) write(state);
      return response;
    };
  }

  return { createLocalBackend, KEY, DEMO_NAME };
});
