'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function collectHtmlFiles(dir, relBase = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'coverage') continue;
    const full = path.join(dir, entry.name);
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...collectHtmlFiles(full, rel));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      out.push(rel);
    }
  }
  return out.sort();
}

// Patterns for the two personal contact names previously shown on shipped pages
// (encoded with Unicode escapes so personal names are not printed in test output).
const DISALLOWED_NAME_PATTERNS = [
  /\u05e8\u05d5\u05e0\u05d9\s+\u05e0\u05d3\u05dc\u05e8/,
  /\u05e0\u05d3\u05dc\u05e8/,
  /\(\u05e8\u05d5\u05e0\u05d9\)/,
  /\u05d9\u05d5\u05d0\u05d1\s+\u05de\u05d9\u05dc\u05d5\u05d0?/,
  /\u05de\u05d9\u05dc\u05d5\u05d0/,
  /\b\u0052\u006f\u006e\u0069\s+\u004e\u0061\u0064\u006c\u0065\u0072\b/i,
  /\b\u0059\u006f\u0061\u0076\s+\u004d\u0069\u006c[\u006f\u0075]\b/i,
];

test('homepage audience cards keep Park Atidim and CityZone organisation names without personal names', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /<h2>🏢 לפארק עתידים<\/h2>/);
  assert.match(html, /<h2>🏙️ ל-CityZone<\/h2>/);
});

test('atidim board banner keeps organisation names without personal names', () => {
  const html = fs.readFileSync(path.join(ROOT, 'demo', 'atidim-board.html'), 'utf8');
  assert.match(html, /הדגמה לפגישת פיילוט — פארק עתידים ו-CityZone\./);
});

test('no shipped HTML page contains personal contact names', () => {
  const htmlFiles = collectHtmlFiles(ROOT);
  assert.ok(htmlFiles.length > 0, 'expected shipped HTML files');
  for (const rel of htmlFiles) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const pattern of DISALLOWED_NAME_PATTERNS) {
      assert.equal(
        pattern.test(html),
        false,
        `${rel} must not contain personal contact names`
      );
    }
  }
});
