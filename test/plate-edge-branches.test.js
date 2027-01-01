const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { normalizePlate } = require('../src/lib/plate');

const INVALID_RESULT = { valid: false, plate: null, formatted: null };

// Edge branches of normalizePlate: non-string types, separator-only input,
// digit-count boundaries, stripped vs non-stripped characters, non-ASCII
// digits, and the browser branch of the UMD header that require never takes.

test('null and undefined return the exact invalid shape', () => {
  assert.deepEqual(normalizePlate(null), INVALID_RESULT);
  assert.deepEqual(normalizePlate(undefined), INVALID_RESULT);
});

test('rejects other non-string types without coercion', () => {
  const inputs = [
    true,
    false,
    NaN,
    0,
    1234567n,
    Symbol('1234567'),
    () => '1234567',
    Object('1234567'), // String object: typeof is "object", still rejected
    { valueOf: () => '1234567' },
  ];
  inputs.forEach((input, i) => {
    assert.deepEqual(
      normalizePlate(input),
      INVALID_RESULT,
      `non-string input #${i} should be rejected`,
    );
  });
});

test('rejects empty and separator-only strings', () => {
  const inputs = [
    '',
    ' ',
    '   ',
    '\t\n\r',
    '---',
    ' - \u2013 \u2014 ',
    '\u05be',
    '\u00a0\u2007\u202f',
  ];
  for (const input of inputs) {
    assert.deepEqual(
      normalizePlate(input),
      INVALID_RESULT,
      `expected ${JSON.stringify(input)} to be rejected`,
    );
  }
});

test('accepts the exact 7 and 8 digit boundaries including zeros', () => {
  assert.deepEqual(normalizePlate('0000000'), {
    valid: true, plate: '0000000', formatted: '00-000-00',
  });
  assert.deepEqual(normalizePlate('00000000'), {
    valid: true, plate: '00000000', formatted: '000-00-000',
  });
  assert.deepEqual(normalizePlate('9999999'), {
    valid: true, plate: '9999999', formatted: '99-999-99',
  });
  assert.deepEqual(normalizePlate('99999999'), {
    valid: true, plate: '99999999', formatted: '999-99-999',
  });
});

test('rejects digit counts outside the 7 to 8 boundary', () => {
  const inputs = [
    '1',
    '12',
    '12345',
    '123456',
    '123456789',
    '1234567890',
    '0'.repeat(20),
  ];
  for (const input of inputs) {
    assert.deepEqual(normalizePlate(input), INVALID_RESULT);
  }
});

test('separators do not count toward the digit boundary', () => {
  assert.deepEqual(normalizePlate('12-34-56'), INVALID_RESULT);
  assert.deepEqual(normalizePlate('1-2-3-4-5-6-7-8-9'), INVALID_RESULT);
  assert.deepEqual(normalizePlate('--12--345--67--'), {
    valid: true, plate: '1234567', formatted: '12-345-67',
  });
  assert.deepEqual(normalizePlate(' 1 2 3 4 5 6 7 '), {
    valid: true, plate: '1234567', formatted: '12-345-67',
  });
});

test('strips tab, newline and Unicode spaces anywhere', () => {
  assert.equal(normalizePlate('12\t345\n67').formatted, '12-345-67');
  assert.equal(normalizePlate('12\r345\u000b67').formatted, '12-345-67');
  assert.equal(normalizePlate('12\f345\u000c67').formatted, '12-345-67');
  assert.equal(
    normalizePlate('\u00a012\u202f345\u300067\ufeff').formatted,
    '12-345-67',
  );
  assert.equal(normalizePlate('123\u200745\u2009678').formatted, '123-45-678');
});

test('accepts every remaining Unicode dash punctuation', () => {
  // U+2010 hyphen, U+2011 non-breaking hyphen, U+2012 figure dash,
  // U+2015 horizontal bar, U+FF0D fullwidth hyphen-minus.
  const dashes = ['\u2010', '\u2011', '\u2012', '\u2015', '\uff0d'];
  for (const dash of dashes) {
    const input = `12${dash}345${dash}67`;
    assert.deepEqual(
      normalizePlate(input),
      { valid: true, plate: '1234567', formatted: '12-345-67' },
      `dash U+${dash.codePointAt(0).toString(16)} should be accepted`,
    );
  }
});

test('rejects dash-like and punctuation characters that are not stripped', () => {
  // U+2212 minus sign (Sm), U+00AD soft hyphen (Cf), underscore, dot, slash.
  const inputs = [
    '12\u2212345\u221267',
    '12\u00ad345\u00ad67',
    '12_345_67',
    '12.345.67',
    '12/345/67',
    '+1234567',
  ];
  for (const input of inputs) {
    assert.deepEqual(normalizePlate(input), INVALID_RESULT);
  }
});

test('rejects zero-width characters that survive stripping', () => {
  // U+200B zero-width space and U+2060 word joiner are neither \s nor Pd.
  assert.deepEqual(normalizePlate('12\u200b345\u200b67'), INVALID_RESULT);
  assert.deepEqual(normalizePlate('12\u2060345\u206067'), INVALID_RESULT);
});

test('rejects non-ASCII digits at the correct length', () => {
  // Arabic-Indic digits U+0661..U+0667 and fullwidth U+FF11..U+FF17.
  assert.deepEqual(
    normalizePlate('\u0661\u0662\u0663\u0664\u0665\u0666\u0667'),
    INVALID_RESULT,
  );
  assert.deepEqual(
    normalizePlate('\uff11\uff12\uff13\uff14\uff15\uff16\uff17'),
    INVALID_RESULT,
  );
  assert.deepEqual(normalizePlate('12345\u0666\u0667'), INVALID_RESULT);
});

test('rejects letters at the exact digit length', () => {
  assert.deepEqual(normalizePlate('123456a'), INVALID_RESULT);
  assert.deepEqual(normalizePlate('a2345678'), INVALID_RESULT);
  assert.deepEqual(normalizePlate('1234 567a'), INVALID_RESULT);
  assert.deepEqual(
    normalizePlate('\u05d0\u05d1\u05d2\u05d3\u05d4\u05d5\u05d6'),
    INVALID_RESULT,
  );
});

test('mutating an invalid result does not leak into later calls', () => {
  const first = normalizePlate('12\u2212345\u221267');
  first.plate = '1234567';
  first.formatted = '12-345-67';
  assert.deepEqual(normalizePlate(null), INVALID_RESULT);
});

// Lines 16-18 of plate.js: without a usable CommonJS module the factory
// result is assigned to the root object instead of module.exports, and the
// root itself falls back to `this` when globalThis is undefined. Loading
// the source as a plain script in this context exercises those branches;
// the CommonJS branches are covered by the require at the top of the file.

const platePath = path.join(__dirname, '..', 'src', 'lib', 'plate.js');
const plateSource = fs.readFileSync(platePath, 'utf8');

function loadPlateAsScript() {
  vm.runInThisContext(plateSource, { filename: platePath });
}

test('script load without module assigns the API to globalThis', () => {
  try {
    loadPlateAsScript();
    assert.equal(typeof globalThis.normalizePlate, 'function');
    assert.deepEqual(globalThis.normalizePlate('1234567'), {
      valid: true, plate: '1234567', formatted: '12-345-67',
    });
  } finally {
    delete globalThis.normalizePlate;
  }
});

test('script load with module lacking exports assigns to globalThis', () => {
  try {
    globalThis.module = {};
    loadPlateAsScript();
    assert.equal(typeof globalThis.normalizePlate, 'function');
    assert.deepEqual(globalThis.normalizePlate('12345678'), {
      valid: true, plate: '12345678', formatted: '123-45-678',
    });
  } finally {
    delete globalThis.module;
    delete globalThis.normalizePlate;
  }
});

test('script load with module.exports uses the CommonJS branch', () => {
  try {
    globalThis.module = { exports: {} };
    loadPlateAsScript();
    const loaded = globalThis.module.exports.normalizePlate;
    assert.equal(typeof loaded, 'function');
    assert.deepEqual(loaded('1234567'), {
      valid: true, plate: '1234567', formatted: '12-345-67',
    });
  } finally {
    delete globalThis.module;
  }
});

test('script load without globalThis falls back to this', () => {
  const savedGlobalThis = globalThis.globalThis;
  try {
    globalThis.globalThis = undefined;
    assert.equal(typeof globalThis, 'undefined');
    loadPlateAsScript();
    assert.equal(typeof global.normalizePlate, 'function');
    assert.equal(global.normalizePlate('1234567').formatted, '12-345-67');
  } finally {
    global.globalThis = savedGlobalThis;
    delete global.normalizePlate;
  }
});
