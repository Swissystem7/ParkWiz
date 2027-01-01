// The page began dark. In the light theme a few pale colours stayed behind, and the terms window
// was white text on a white card.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const html = read('index.html');
const css = read('src/ui/driver.css');

test('the terms and privacy text and the links in windows follow the theme', () => {
  assert.match(html, /\.pw-legal-body\{[^}]*color:var\(--text\)/);
  assert.match(html, /\.pw-modal a\{color:var\(--blue\)/);
});

test('every pale inline text colour has a dark one in the light theme', () => {
  for (const hex of ['#4ade80', '#38bdf8', '#7dd3fc', '#c084fc', '#f87171']) {
    assert.match(html, new RegExp(`style="[^"]*color:${hex}`), hex);
    const rule = css.split('\n').find((line) => line.includes(`[data-theme="light"] [style*="color:${hex}"]`));
    assert.match(rule || '', /color:var\(--pw-(?:brand|info|accent|danger)\)!important/, hex);
  }
});

test('the pilot dashboard puts dark ink on its bright dark-theme colours', () => {
  const page = read('pilot-dashboard.html');
  assert.match(page, /prefers-color-scheme:dark\)[\s\S]*?--on-brand:#06232a/);
  assert.match(page, /button\.primary\{[^}]*color:var\(--on-brand\)/);
});
