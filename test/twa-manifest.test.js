'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const twa = JSON.parse(fs.readFileSync(path.join(root, 'twa-manifest.json'), 'utf8'));
const web = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));

test('twa-manifest identity: conventional package, real host and start path', () => {
  // Package name follows the com.swissystem.* convention of the other
  // four apps, as proposed in the wave-2 instruction (2026-12-31).
  // No ParkWiz AAB exists yet — the name is final from creation.
  assert.equal(twa.packageId, 'com.swissystem.parkwiz');
  assert.equal(twa.host, 'swissystem7.github.io');
  assert.equal(twa.startUrl, '/ParkWiz/pilot-compare.html');
  assert.equal(twa.display, 'standalone');
  assert.equal(twa.webManifestUrl, 'https://swissystem7.github.io/ParkWiz/manifest.json');
});

test('twa-manifest branding is derived from the web manifest, not invented', () => {
  assert.equal(twa.name, web.name);
  assert.equal(twa.launcherName, web.short_name);
  assert.equal(twa.themeColor.toLowerCase(), web.theme_color.toLowerCase());
  assert.equal(twa.backgroundColor.toLowerCase(), web.background_color.toLowerCase());
  assert.equal(twa.orientation, web.orientation);
  // The TWA start path is the web manifest's own start_url, resolved.
  assert.equal(twa.startUrl, '/ParkWiz/pilot-compare.html');
});

test('twa-manifest icons point at PNG icons that exist in this repo', () => {
  const prefix = 'https://swissystem7.github.io/ParkWiz/';
  [twa.iconUrl, twa.maskableIconUrl].forEach((url) => {
    assert.ok(url.startsWith(prefix), url);
    assert.ok(url.endsWith('.png'), 'Bubblewrap needs raster icons: ' + url);
    const rel = url.slice(prefix.length);
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel + ' must exist');
    const buf = fs.readFileSync(path.join(root, rel));
    assert.equal(buf.readUInt32BE(16), 512, rel + ' width');
    assert.equal(buf.readUInt32BE(20), 512, rel + ' height');
  });
  // The web manifest declares the same PNGs (Play reads them from there too).
  const srcs = web.icons.map((i) => i.src);
  assert.ok(srcs.includes('icon-512.png'));
  assert.ok(srcs.includes('icon-maskable-512.png'));
});

test('no signing material or build output is in the repo', () => {
  assert.deepEqual(twa.signingKey, { path: './android.keystore', alias: 'android' });
  const bad = [];
  const walk = (dir) => {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      if (e.name === 'node_modules' || e.name === '.git') return;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(keystore|aab|jks)$/i.test(e.name)) bad.push(path.relative(root, p));
    });
  };
  walk(root);
  assert.deepEqual(bad, []);
});
