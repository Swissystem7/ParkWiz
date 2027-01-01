const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'pilot-fee.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('the fee calculator page is wired to the parking-fee module', () => {
  assert.ok(page.includes('src/lib/parking-fee.js'), 'page loads the estimator module');
  assert.ok(page.includes('window.ParkWizParkingFee'), 'page binds the estimator module');
  assert.ok(page.includes('.estimateFee('), 'page calls estimateFee for per-tariff detail');
  assert.ok(page.includes('.compareTariffs('), 'page calls compareTariffs for the ranking');
  assert.ok(page.includes('pilot/shell.css'), 'page uses the shared pilot shell styles');
});

test('the calculator exposes duration and tariff inputs with a live result region', () => {
  for (const id of ['in-at', 'out-at', 'tariff-table', 'tariff-body', 'duration-line', 'fee-status']) {
    assert.ok(page.includes('id="' + id + '"'), 'missing #' + id);
  }
  assert.ok(page.includes('aria-live="polite"'), 'results are announced politely');
});

test('the calculator page ships in the service-worker precache and pulls no external resources', () => {
  assert.ok(sw.includes("'./pilot-fee.html'"), 'sw.js precaches the calculator page');
  assert.ok(!/src="https?:|href="https?:/.test(page), 'no external scripts or styles');
});
