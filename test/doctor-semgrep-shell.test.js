// PW-SEMGREP-ERR-20261216-03: doctor.js must not pass a shell option to
// spawnSync (Semgrep javascript.lang.security.audit.spawn-shell-true). This
// test only reads the source as text; it never runs doctor or npm test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const doctor = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'doctor.js'), 'utf8');

test('doctor spawns npm without a shell option', () => {
  assert.doesNotMatch(doctor, /spawnSync\([\s\S]*?\bshell\s*:/);
  assert.doesNotMatch(doctor, /\bshell\s*:/);
  assert.match(doctor, /process\.env\.npm_execpath/);
  assert.match(doctor, /process\.execPath/);
  assert.match(doctor, /stdio:\s*'inherit'/);
});
