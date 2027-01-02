/* ParkWiz field shell: the network first, the saved copy without it. Off-origin requests are ignored. */
const CACHE = 'parkwiz-field-v45';
const ASSETS = [
  './',
  './index.html',
  './live-assign.html',
  './offer.html',
  './pilot-kit.html',
  './pilot-calibrate.html',
  './pilot-eval.html',
  './pilot-method.html',
  './pilot-compare.html',
  './pilot-fee.html',
  './src/lib/parking-fee.js',
  './pilot-report.html',
  './pilot-summary.html',
  './pilot-privacy.html',
  './privacy.html',
  './pilot-dashboard.html',
  './pilot-log.html',
  './pilot-brief.html',
  './pilot-atidim.html',
  './marketplace.html',
  './manifest.json',
  './icon.svg',
  './availability-model.js',
  // Fetched at runtime by index.html (municipal lots layer + trip planner).
  // Without it in the shell the layer silently fails on the first offline visit.
  './netanya-lots.geojson',
  './pilot/shell.css',
  './pilot/print.css',
  './pilot/sample-occupancy.json',
  './pilot/sample-spots.json',
  './pilot/sample-pairs.json',
  './pilot/sample-log.json',
  './pilot/sample-lot.svg',
  './pilot/sample-empty.svg',
  './pilot/sample-lot-dusk.svg',
  './pilot/sample-lot-night.svg',
  './pilot/sample-empty-night.svg',
  './pilot/sample-lot-wet.svg',
  './pilot/sample-lot-white.svg',
  './pilot/dataset/manifest.json',
  './pilot/dataset/labels.json',
  './src/lib/occupancy.js',
  './src/lib/heuristic.js',
  // Privacy-mode lock on pilot-kit.html (#281). The page reads it at boot.
  './src/lib/redact.js',
  './src/lib/dataset.js',
  './src/lib/calibrate.js',
  './src/lib/compare.js',
  './src/lib/protocol.js',
  './src/lib/export.js',
  './src/lib/offer.js',
  './src/lib/contact.js',
  './src/lib/surface-nav.js',
  './src/lib/pwa.js',
  './src/lib/probability.js',
  './src/lib/availability.js',
  './src/lib/predict.js',
  './src/lib/atidim-lot.js',
  // <script src>'d by index.html for the ?site= demo preset (#261).
  './src/lib/site-preset.js',
  // The detector-independent half of demo/camera.html: the page is useless
  // offline without it, and the model itself is off-origin (see below).
  './src/lib/vision-occupancy.js',
  // <script src>'d by demo/atidim-board.html; without it the margin panel is
  // blank on the first offline visit.
  './src/lib/margin.js',
  './src/lib/freshness.js',
  './src/lib/live-assign.js',
  './src/lib/formatDriverGuidance.js',
  './src/lib/formatEtaMinutes.js',
  './src/lib/categorizeOccupancyLevel.js',
  // <script src>'d by demo/atidim.html for the spot-freed feed (#263).
  './src/lib/spot-events.js',
  // The spot-freed event core (#265). <script src>'d by demo/atidim-board.html;
  // without it the "a bay freed" alert feed is empty on the first offline visit.
  './src/lib/spot-freed.js',
  // <script src>'d by demo/live-lot.html for the KPI row, filter and bay tiles.
  './src/lib/live-lot-view.js',
  // The same page without a server: the shared store runs in the browser.
  './src/lib/live-lot-local.js',
  './server/store.js',
  './server/app.js',
  // Design system (#339): every themed page links these from <head>.
  './src/ui/tokens.css',
  './src/ui/driver.css',
  './src/lib/theme.js',
  // The opening screen: basemap, street lines, and the fonts every themed page uses.
  './src/ui/home.css',
  './src/ui/netanya-map.webp',
  './src/lib/home-data.js',
  './src/lib/home-street.js',
  './src/lib/home-view.js',
  './src/ui/fonts/plex-hebrew-400.woff2',
  './src/ui/fonts/plex-latin-400.woff2',
  './src/ui/fonts/plex-hebrew-500.woff2',
  './src/ui/fonts/plex-latin-500.woff2',
  './src/ui/fonts/plex-hebrew-600.woff2',
  './src/ui/fonts/plex-latin-600.woff2',
  './src/ui/fonts/plex-hebrew-700.woff2',
  './src/ui/fonts/plex-latin-700.woff2',
  './src/ui/fonts/rubik-latin.woff2',
  // Error gate (#344). No-op unless deploy replaces the DSN placeholder.
  './src/lib/sentry.js',
  './demo/atidim.html',
  './demo/atidim-board.html',
  // Real camera occupancy (#264). The TensorFlow.js model it loads is
  // off-origin, so the fetch handler ignores it: the page says in its banner
  // that the first visit needs network, and only the model does.
  './demo/camera.html',
  './demo/live-lot.html',
  './demo/commute.html',
  // Operator-editable labels for the Atidim demo.
  './demo/atidim-data.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

const SLOW_MS = 4000;
const STEADY = /\.(?:png|jpe?g|webp|svg|ico|woff2?|mp3|ogg|wav)$/i;
// Pages that were opened from the saved copy. Their files come from there too.
const savedPages = new Set();

function save(request, res) {
  const copy = res.clone();
  return caches.open(CACHE).then((cache) => cache.put(request, copy));
}

// Pages, code and data: the network first, so the first visit after a release shows the release
// (the saved copy used to win, and a returning visitor met the old site once more).
// No network, a server error or a page that takes over SLOW_MS: the saved copy, and that page
// stays with saved files, so one visit never mixes two versions.
// Pictures, fonts and sounds: the saved copy first, refreshed behind it.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const page = request.mode === 'navigate';
  const saved = () => caches.match(request, page ? { ignoreSearch: true } : undefined);
  const network = fetch(request);
  // Runs to the end after a saved answer too, so the next visit has the new file.
  event.waitUntil(network.then((res) => (res.status === 200 && res.type === 'basic' ? save(request, res) : null)).catch(() => null));
  if (STEADY.test(url.pathname) || savedPages.has(event.clientId)) {
    event.respondWith(saved().then((hit) => hit || network));
    return;
  }
  let answered = false;
  const fallBack = () => saved().then((hit) => {
    if (hit && page && !answered) savedPages.add(event.resultingClientId);
    return hit;
  });
  const fresh = network.then(
    (res) => (res.status >= 500 ? fallBack().then((hit) => hit || res) : res),
    (error) => fallBack().then((hit) => { if (hit) return hit; throw error; }),
  );
  if (!page) { event.respondWith(fresh); return; }
  const slow = new Promise((resolve) => { setTimeout(resolve, SLOW_MS); }).then(fallBack).then((hit) => hit || fresh);
  event.respondWith(Promise.race([fresh, slow]).then((res) => { answered = true; return res; }));
});
