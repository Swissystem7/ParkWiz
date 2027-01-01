'use strict';
// npm run doctor - run the local checks one after another and print one summary.
// Every step runs even if an earlier one fails; the exit code is 1 if any step failed.
const { spawnSync } = require('node:child_process');

const STEPS = ['test', 'knip', 'size', 'check:html', 'check:a11y-static'];

// Run npm via process.execPath and process.env.npm_execpath when npm sets it,
// so no shell is needed on any platform. Fall back to plain npm otherwise.
const npmCli = process.env.npm_execpath;
const npmCommand = npmCli ? process.execPath : 'npm';
const npmPrefixArgs = npmCli ? [npmCli] : [];

const results = [];
for (const step of STEPS) {
  console.log('\n=== doctor: npm run ' + step + ' ===');
  const started = Date.now();
  const r = spawnSync(npmCommand, [...npmPrefixArgs, 'run', '--silent', step], { stdio: 'inherit' });
  results.push({ step, ok: r.status === 0, seconds: ((Date.now() - started) / 1000).toFixed(1) });
}
console.log('\n=== doctor summary ===');
for (const r of results) console.log((r.ok ? 'ok    ' : 'FAIL  ') + r.step + ' (' + r.seconds + 's)');
if (results.some((r) => !r.ok)) process.exitCode = 1;
