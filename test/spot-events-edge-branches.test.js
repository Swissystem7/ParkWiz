// Edge-case branches for src/lib/spot-events.js, complementing
// spot-freed-events.test.js: invalid, empty, null and boundary inputs, the
// no-relay path, and the throwing-host paths. Every test asserts the real
// returned value (or the real object a fake host received).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const SE = require('../src/lib/spot-events');

const AT = '2026-10-19T09:30:00.000Z';
const EPOCH = '1970-01-01T00:00:00.000Z';
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

test('exported constants carry their exact wire values', () => {
  assert.equal(SE.EVENT_NAME, 'parkwiz:spot-freed');
  assert.equal(SE.CHANNEL_NAME, 'parkwiz');
  assert.equal(SE.FEED_LIMIT, 20);
  assert.equal(SE.TITLE_HE, 'מקום התפנה!');
});

test('freeCountOf counts only truthy stalls that are not occupied', () => {
  assert.equal(SE.freeCountOf([]), 0);
  assert.equal(SE.freeCountOf(null), 0);
  assert.equal(SE.freeCountOf(undefined), 0);
  for (const junk of [{}, 42, 'abc', true]) {
    assert.equal(SE.freeCountOf(junk), 0);
  }
  const mixed = [
    null, undefined, 0, '',
    { occupied: true }, { occupied: 1 },
    { occupied: false }, {}, { occupied: 0 }, { occupied: '' }, { occupied: undefined },
  ];
  assert.equal(SE.freeCountOf(mixed), 5);
});

test('detectFreed stamps a Date, the epoch at 0, and now for junk timestamps', () => {
  const before = [{ id: 'A-01', occupied: true }];
  const after = [{ id: 'A-01', occupied: false }];
  const fromDate = SE.detectFreed(before, after, { lot: 'atidim', at: new Date(AT) });
  assert.equal(fromDate[0].freedAt, AT);
  const fromZero = SE.detectFreed(before, after, { lot: 'atidim', at: 0 });
  assert.equal(fromZero[0].freedAt, EPOCH);
  for (const junk of ['not-a-date', new Date(NaN), NaN, null, undefined, {}]) {
    const out = SE.detectFreed(before, after, { lot: 'atidim', at: junk });
    assert.equal(out.length, 1);
    assert.match(out[0].freedAt, ISO_RE);
  }
});

test('detectFreed defaults and coerces the lot name', () => {
  const before = [{ id: 'A-01', occupied: true }];
  const after = [{ id: 'A-01', occupied: false }];
  for (const lot of ['', 0, null, undefined, false]) {
    const out = SE.detectFreed(before, after, { lot, at: AT });
    assert.equal(out[0].lot, 'unknown');
  }
  assert.equal(SE.detectFreed(before, after, { lot: 42, at: AT })[0].lot, '42');
  const noOpts = SE.detectFreed(before, after, null);
  assert.equal(noOpts[0].lot, 'unknown');
  assert.match(noOpts[0].freedAt, ISO_RE);
  assert.equal(SE.detectFreed(before, after)[0].lot, 'unknown');
  assert.equal(SE.detectFreed(before, after, undefined)[0].lot, 'unknown');
});

test('detectFreed survives non-array snapshots and junk entries', () => {
  const after = [{ id: 'A-01', occupied: false }];
  const before = [{ id: 'A-01', occupied: true }];
  assert.deepEqual(SE.detectFreed('junk', after, { at: AT }), []);
  assert.deepEqual(SE.detectFreed({}, after, { at: AT }), []);
  assert.deepEqual(SE.detectFreed(before, 'junk', { at: AT }), []);
  assert.deepEqual(SE.detectFreed(before, null, { at: AT }), []);
  assert.deepEqual(SE.detectFreed(undefined, undefined, { at: AT }), []);
  const junkBefore = [
    null, undefined, {},
    { id: null, occupied: true }, { id: undefined, occupied: true }, { occupied: true },
  ];
  assert.deepEqual(SE.detectFreed(junkBefore, after, { at: AT }), []);
  const junkAfter = [null, undefined, {}, { id: null, occupied: false }, { occupied: false }];
  assert.deepEqual(SE.detectFreed(before, junkAfter, { at: AT }), []);
});

test('detectFreed matches stall ids through string coercion, including 0 and empty', () => {
  const opts = { lot: 'atidim', at: AT };
  const mixed = SE.detectFreed([{ id: 7, occupied: true }], [{ id: '7', occupied: false }], opts);
  assert.deepEqual(mixed, [{ lot: 'atidim', spotId: '7', freedAt: AT, freeCount: 1 }]);
  const zero = SE.detectFreed([{ id: 0, occupied: true }], [{ id: 0, occupied: false }], opts);
  assert.deepEqual(zero, [{ lot: 'atidim', spotId: '0', freedAt: AT, freeCount: 1 }]);
  const empty = SE.detectFreed([{ id: '', occupied: true }], [{ id: '', occupied: false }], opts);
  assert.deepEqual(empty, [{ lot: 'atidim', spotId: '', freedAt: AT, freeCount: 1 }]);
});

test('detectFreed honours occupied truthiness on both sides of the diff', () => {
  const opts = { lot: 'atidim', at: AT };
  // A stall never recorded as occupied cannot free, whatever `after` says.
  assert.deepEqual(SE.detectFreed([{ id: 'A-01' }], [{ id: 'A-01', occupied: false }], opts), []);
  assert.deepEqual(SE.detectFreed([{ id: 'A-01', occupied: 0 }], [{ id: 'A-01', occupied: false }], opts), []);
  // Any truthy `occupied` in `after` means the car is still there.
  for (const occupied of [1, 'yes', true, {}]) {
    const out = SE.detectFreed([{ id: 'A-01', occupied: true }], [{ id: 'A-01', occupied }], opts);
    assert.deepEqual(out, []);
  }
  // Every falsy `occupied` in `after` is a freeing.
  for (const occupied of [0, '', false, undefined, null]) {
    const out = SE.detectFreed([{ id: 'A-01', occupied: true }], [{ id: 'A-01', occupied }], opts);
    assert.deepEqual(out, [{ lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 }]);
  }
});

test('detectFreed lets the last duplicate before-entry win and reports each duplicate after-entry', () => {
  const opts = { lot: 'atidim', at: AT };
  const freedLast = [{ id: 'A-01', occupied: false }, { id: 'A-01', occupied: true }];
  const after = [{ id: 'A-01', occupied: false }];
  assert.equal(SE.detectFreed(freedLast, after, opts).length, 1);
  const occupiedLast = [{ id: 'A-01', occupied: true }, { id: 'A-01', occupied: false }];
  assert.deepEqual(SE.detectFreed(occupiedLast, after, opts), []);
  const twice = [{ id: 'A-01', occupied: false }, { id: 'A-01', occupied: false }];
  const out = SE.detectFreed([{ id: 'A-01', occupied: true }], twice, opts);
  assert.equal(out.length, 2);
  assert.equal(out[0].freeCount, 2);
  assert.equal(out[1].freeCount, 2);
});

test('createFeed coerces its limit with a floor of 1 and a default of 20', () => {
  for (const limit of [undefined, null, 0, '', false, NaN, 'abc']) {
    assert.equal(SE.createFeed(limit).limit, 20);
  }
  assert.equal(SE.createFeed().limit, 20);
  assert.equal(SE.createFeed(1).limit, 1);
  assert.equal(SE.createFeed(3).limit, 3);
  assert.equal(SE.createFeed(3.9).limit, 3);
  assert.equal(SE.createFeed('3').limit, 3);
  assert.equal(SE.createFeed(-5).limit, 1);
  assert.equal(SE.createFeed(0.5).limit, 1);
  const unbounded = SE.createFeed(Infinity);
  assert.equal(unbounded.limit, Infinity);
  unbounded.push('a');
  unbounded.push('b');
  unbounded.push('c');
  assert.equal(unbounded.size(), 3);
});

test('createFeed ignores falsy pushes, keeps truthy primitives, and hands out copies', () => {
  const feed = SE.createFeed(2);
  for (const junk of [null, undefined, 0, '', false]) {
    assert.deepEqual(feed.push(junk), []);
  }
  assert.equal(feed.size(), 0);
  assert.deepEqual(feed.push('x'), ['x']);
  const returned = feed.push('y');
  assert.deepEqual(returned, ['y', 'x']);
  returned.push('z');
  assert.deepEqual(feed.list(), ['y', 'x'], 'mutating the returned array must not reach the feed');
  const listed = feed.list();
  listed.length = 0;
  assert.equal(feed.size(), 2, 'mutating a listed copy must not reach the feed');
  feed.push('z');
  assert.deepEqual(feed.list(), ['z', 'y'], 'the oldest entry ages out at the cap');
  feed.clear();
  assert.equal(feed.size(), 0);
  assert.deepEqual(feed.push('again'), ['again']);
  const single = SE.createFeed(1);
  single.push('a');
  single.push('b');
  assert.deepEqual(single.list(), ['b']);
});

test('describeHe returns an empty string for every falsy event', () => {
  for (const event of [null, undefined, 0, '', false]) {
    assert.equal(SE.describeHe(event), '');
  }
});

test('describeHe renders missing fields verbatim instead of inventing values', () => {
  assert.equal(SE.describeHe({}, '12:00:00'), 'תא undefined התפנה · undefined פנויים בפריים · 12:00:00');
  assert.equal(
    SE.describeHe({ spotId: 'A-01', freeCount: 0 }, '09:30:00'),
    'תא A-01 התפנה · 0 פנויים בפריים · 09:30:00'
  );
});

test('describeHe falls back to the event clock when the label is empty or falsy', () => {
  const event = { spotId: 'A-01', freedAt: new Date(2026, 0, 15, 9, 5, 3), freeCount: 2 };
  assert.equal(SE.describeHe(event, ''), 'תא A-01 התפנה · 2 פנויים בפריים · 09:05:03');
  assert.equal(SE.describeHe(event, 0), 'תא A-01 התפנה · 2 פנויים בפריים · 09:05:03');
  assert.equal(SE.describeHe(event, null), 'תא A-01 התפנה · 2 פנויים בפריים · 09:05:03');
});

test('describeHe zero-pads single-digit hours, minutes and seconds', () => {
  const early = { spotId: 'A-01', freedAt: new Date(2026, 0, 15, 9, 5, 3), freeCount: 1 };
  assert.match(SE.describeHe(early), /· 09:05:03$/);
  const midnight = { spotId: 'A-01', freedAt: new Date(2026, 0, 15, 0, 0, 0), freeCount: 1 };
  assert.match(SE.describeHe(midnight), /· 00:00:00$/);
  const late = { spotId: 'A-01', freedAt: new Date(2026, 0, 15, 23, 59, 58), freeCount: 1 };
  assert.match(SE.describeHe(late), /· 23:59:58$/);
});

test('describeHe degrades unparseable stamps to a placeholder and treats null and 0 as the epoch', () => {
  for (const freedAt of ['now', undefined, NaN, {}]) {
    const out = SE.describeHe({ spotId: 'A-01', freedAt, freeCount: 1 });
    assert.match(out, /· --:--:--$/);
  }
  const fromNull = SE.describeHe({ spotId: 'A-01', freedAt: null, freeCount: 1 });
  const fromZero = SE.describeHe({ spotId: 'A-01', freedAt: 0, freeCount: 1 });
  assert.match(fromNull, /· \d{2}:\d{2}:\d{2}$/);
  assert.equal(fromZero, fromNull, 'null and 0 both parse as the epoch instant');
});

test('openChannel returns null when the host has no usable BroadcastChannel', () => {
  assert.equal(SE.openChannel({}), null);
  for (const bad of [42, 'x', null, {}, true]) {
    assert.equal(SE.openChannel({ BroadcastChannel: bad }), null);
  }
});

test('openChannel opens the shared channel on a capable host', () => {
  function FakeBroadcastChannel(name) { this.name = name; }
  const channel = SE.openChannel({ BroadcastChannel: FakeBroadcastChannel });
  assert.ok(channel instanceof FakeBroadcastChannel);
  assert.equal(channel.name, 'parkwiz');
});

test('openChannel returns null when constructing the channel throws', () => {
  function LockedDown() { throw new Error('WebView forbids channels'); }
  assert.equal(SE.openChannel({ BroadcastChannel: LockedDown }), null);
  assert.equal(SE.openChannel({ BroadcastChannel: () => ({}) }), null);
});

test('openChannel with no scope falls back to the global scope', () => {
  for (const scope of [undefined, null]) {
    const channel = SE.openChannel(scope);
    if (channel !== null) {
      assert.equal(typeof channel.postMessage, 'function');
      if (typeof channel.close === 'function') channel.close();
    }
  }
  const omitted = SE.openChannel();
  if (omitted !== null && typeof omitted.close === 'function') omitted.close();
});

test('publish reaches nobody and calls nothing for every falsy event', () => {
  let dispatched = 0;
  let posted = 0;
  let constructed = 0;
  const scope = {
    CustomEvent: function () { constructed++; },
    dispatchEvent() { dispatched++; return true; },
  };
  const channel = { postMessage() { posted++; } };
  for (const event of [null, undefined, 0, '', false]) {
    assert.deepEqual(SE.publish(event, { scope, channel }), { dispatched: false, broadcast: false });
  }
  assert.equal(dispatched, 0);
  assert.equal(posted, 0);
  assert.equal(constructed, 0);
});

test('publish needs both dispatchEvent and CustomEvent and calls neither alone', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  let dispatchCalls = 0;
  const onlyDispatch = { dispatchEvent() { dispatchCalls++; return true; } };
  assert.deepEqual(SE.publish(event, { scope: onlyDispatch }), { dispatched: false, broadcast: false });
  assert.equal(dispatchCalls, 0);
  let constructCalls = 0;
  const onlyCustom = { CustomEvent: function () { constructCalls++; } };
  assert.deepEqual(SE.publish(event, { scope: onlyCustom }), { dispatched: false, broadcast: false });
  assert.equal(constructCalls, 0);
});

test('publish reports a dispatch even when dispatchEvent returns false', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  const seen = [];
  const scope = {
    CustomEvent: function (type, init) { this.type = type; this.detail = init.detail; },
    dispatchEvent(e) { seen.push(e); return false; },
  };
  assert.deepEqual(SE.publish(event, { scope }), { dispatched: true, broadcast: false });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].type, 'parkwiz:spot-freed');
  assert.equal(seen[0].detail, event);
});

test('publish keeps broadcasting when the CustomEvent constructor throws', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  const posted = [];
  const scope = {
    CustomEvent: function () { throw new Error('no events here'); },
    dispatchEvent() { throw new Error('must not be reached'); },
  };
  const channel = { postMessage(msg) { posted.push(msg); } };
  assert.deepEqual(SE.publish(event, { scope, channel }), { dispatched: false, broadcast: true });
  assert.deepEqual(posted, [{ type: 'parkwiz:spot-freed', event }]);
});

test('publish ignores channels without a callable postMessage', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  assert.deepEqual(SE.publish(event, { scope: {} }), { dispatched: false, broadcast: false });
  assert.deepEqual(SE.publish(event, { scope: {}, channel: null }), { dispatched: false, broadcast: false });
  assert.deepEqual(SE.publish(event, { scope: {}, channel: {} }), { dispatched: false, broadcast: false });
  assert.deepEqual(
    SE.publish(event, { scope: {}, channel: { postMessage: 42 } }),
    { dispatched: false, broadcast: false }
  );
});

test('publish swallows a throwing channel and still reports the page dispatch', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  const scope = {
    CustomEvent: function (type, init) { this.type = type; this.detail = init.detail; },
    dispatchEvent() { return true; },
  };
  const broken = { postMessage() { throw new Error('channel closed'); } };
  assert.deepEqual(SE.publish(event, { scope, channel: broken }), { dispatched: true, broadcast: false });
  assert.deepEqual(SE.publish(event, { scope: {}, channel: broken }), { dispatched: false, broadcast: false });
});

test('publish with missing options falls back to the global scope without broadcasting', () => {
  assert.deepEqual(SE.publish(null), { dispatched: false, broadcast: false });
  assert.deepEqual(SE.publish(undefined, null), { dispatched: false, broadcast: false });
  assert.deepEqual(SE.publish(0, { scope: null }), { dispatched: false, broadcast: false });
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  const out = SE.publish(event);
  assert.equal(out.broadcast, false);
  assert.equal(typeof out.dispatched, 'boolean');
  assert.deepEqual(Object.keys(out).sort(), ['broadcast', 'dispatched']);
});

test('fromMessage rejects falsy and non-object payloads without throwing', () => {
  for (const data of [undefined, null, 0, '', false, 'parkwiz:spot-freed', 42, {}]) {
    assert.equal(SE.fromMessage(data), null);
  }
});

test('fromMessage rejects missing or falsy event payloads', () => {
  assert.equal(SE.fromMessage({ type: 'parkwiz:spot-freed' }), null);
  for (const event of [null, undefined, 0, '', false, 'x', 42]) {
    assert.equal(SE.fromMessage({ type: 'parkwiz:spot-freed', event }), null);
  }
  assert.equal(SE.fromMessage({ event: { lot: 'a', spotId: 'A-01', freeCount: 1 } }), null);
  assert.equal(
    SE.fromMessage({ type: 'ParkWiz:spot-freed', event: { lot: 'a', spotId: 'A-01', freeCount: 1 } }),
    null
  );
});

test('fromMessage accepts boundary-length ids and rejects one character more', () => {
  const spot16 = 'A'.repeat(16);
  const lot32 = 'a'.repeat(32);
  const ok = { type: 'parkwiz:spot-freed', event: { lot: lot32, spotId: spot16, freedAt: AT, freeCount: 1 } };
  assert.deepEqual(SE.fromMessage(ok), { lot: lot32, spotId: spot16, freedAt: AT, freeCount: 1 });
  const longSpot = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: spot16 + 'A', freedAt: AT, freeCount: 1 } };
  assert.equal(SE.fromMessage(longSpot), null);
  const longLot = { type: 'parkwiz:spot-freed', event: { lot: lot32 + 'a', spotId: 'A-01', freedAt: AT, freeCount: 1 } };
  assert.equal(SE.fromMessage(longLot), null);
  const single = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: 'Z', freedAt: AT, freeCount: 0 } };
  assert.deepEqual(SE.fromMessage(single), { lot: 'a', spotId: 'Z', freedAt: AT, freeCount: 0 });
});

test('fromMessage rejects ids containing characters outside the wire alphabet', () => {
  for (const spotId of ['A 01', 'A.01', 'A/01', 'A:01', '<A01', 'A01>', 'A+01']) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId, freedAt: AT, freeCount: 1 } };
    assert.equal(SE.fromMessage(msg), null);
  }
  for (const lot of ['a b', 'a.b', 'a/b', '<a>']) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot, spotId: 'A-01', freedAt: AT, freeCount: 1 } };
    assert.equal(SE.fromMessage(msg), null);
  }
  const mixed = { type: 'parkwiz:spot-freed', event: { lot: 'Ab_9-z', spotId: 'Ab9_-Z', freedAt: AT, freeCount: 1 } };
  assert.deepEqual(SE.fromMessage(mixed), { lot: 'Ab_9-z', spotId: 'Ab9_-Z', freedAt: AT, freeCount: 1 });
});

test('fromMessage coerces numeric ids and boolean spot ids through String', () => {
  const numeric = { type: 'parkwiz:spot-freed', event: { lot: 42, spotId: 123, freedAt: AT, freeCount: 1 } };
  assert.deepEqual(SE.fromMessage(numeric), { lot: '42', spotId: '123', freedAt: AT, freeCount: 1 });
  const boolId = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: true, freedAt: AT, freeCount: 1 } };
  assert.deepEqual(SE.fromMessage(boolId), { lot: 'a', spotId: 'true', freedAt: AT, freeCount: 1 });
  for (const spotId of [undefined, null, '']) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId, freedAt: AT, freeCount: 1 } };
    assert.equal(SE.fromMessage(msg), null);
  }
  for (const lot of [undefined, null, '']) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot, spotId: 'A-01', freedAt: AT, freeCount: 1 } };
    assert.equal(SE.fromMessage(msg), null);
  }
});

test('fromMessage coerces freeCount through Number, truncates and clamps at zero', () => {
  const accepted = [
    ['3', 3], [3.9, 3], [-2, 0], [0, 0], ['0', 0], [null, 0], [true, 1], [[], 0],
  ];
  for (const [freeCount, expected] of accepted) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: 'A-01', freedAt: AT, freeCount } };
    assert.deepEqual(SE.fromMessage(msg), { lot: 'a', spotId: 'A-01', freedAt: AT, freeCount: expected });
  }
  for (const freeCount of [Infinity, -Infinity, undefined, NaN, 'lots', {}]) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: 'A-01', freedAt: AT, freeCount } };
    assert.equal(SE.fromMessage(msg), null);
  }
});

test('fromMessage normalizes freedAt and drops fields outside the wire shape', () => {
  const dated = {
    type: 'parkwiz:spot-freed',
    event: { lot: 'a', spotId: 'A-01', freedAt: new Date(AT), freeCount: 1, extra: 'drop-me' },
  };
  const out = SE.fromMessage(dated);
  assert.deepEqual(out, { lot: 'a', spotId: 'A-01', freedAt: AT, freeCount: 1 });
  assert.deepEqual(Object.keys(out).sort(), ['freeCount', 'freedAt', 'lot', 'spotId']);
  const epoch = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: 'A-01', freedAt: 0, freeCount: 1 } };
  assert.equal(SE.fromMessage(epoch).freedAt, EPOCH);
  for (const freedAt of ['garbage', null, undefined]) {
    const msg = { type: 'parkwiz:spot-freed', event: { lot: 'a', spotId: 'A-01', freedAt, freeCount: 1 } };
    const normalized = SE.fromMessage(msg);
    assert.match(normalized.freedAt, ISO_RE);
    assert.equal(normalized.lot, 'a');
    assert.equal(normalized.spotId, 'A-01');
    assert.equal(normalized.freeCount, 1);
  }
});

test('notify reports unsupported for every falsy event and never constructs a banner', () => {
  let constructed = 0;
  function Ctor() { constructed++; }
  Ctor.permission = 'granted';
  for (const event of [null, undefined, 0, '', false]) {
    assert.equal(SE.notify(event, { scope: { Notification: Ctor } }), 'unsupported');
  }
  assert.equal(constructed, 0);
});

test('notify reports unsupported when the host Notification is missing or not callable', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  assert.equal(SE.notify(event, { scope: {} }), 'unsupported');
  assert.equal(SE.notify(event, { scope: null }), 'unsupported');
  for (const bad of [42, 'x', null, {}]) {
    assert.equal(SE.notify(event, { scope: { Notification: bad } }), 'unsupported');
  }
  assert.equal(SE.notify(event), 'unsupported');
  assert.equal(SE.notify(event, null), 'unsupported');
  assert.equal(SE.notify(null), 'unsupported');
});

test('notify maps every non-granted permission to default unless it is denied', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  let constructed = 0;
  function Ctor() { constructed++; }
  for (const permission of [undefined, '', 'prompt', 'GRANTED', 'default']) {
    Ctor.permission = permission;
    assert.equal(SE.notify(event, { scope: { Notification: Ctor } }), 'default');
  }
  delete Ctor.permission;
  assert.equal(SE.notify(event, { scope: { Notification: Ctor } }), 'default');
  Ctor.permission = 'denied';
  assert.equal(SE.notify(event, { scope: { Notification: Ctor } }), 'denied');
  assert.equal(constructed, 0);
});

test('notify returns failed when the granted constructor throws', () => {
  const event = { lot: 'atidim', spotId: 'A-01', freedAt: AT, freeCount: 1 };
  function Broken() { throw new Error('banner refused'); }
  Broken.permission = 'granted';
  assert.equal(SE.notify(event, { scope: { Notification: Broken } }), 'failed');
});

test('notify constructs a real banner with the stall tag when granted', () => {
  const calls = [];
  function Ctor(title, opts) {
    calls.push({ title, opts, instance: this instanceof Ctor });
  }
  Ctor.permission = 'granted';
  const event = { lot: 'atidim', spotId: 'B-12', freedAt: 'garbage', freeCount: 4 };
  assert.equal(SE.notify(event, { scope: { Notification: Ctor } }), 'shown');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].instance, true);
  assert.equal(calls[0].title, 'מקום התפנה!');
  assert.equal(calls[0].opts.body, 'תא B-12 התפנה · 4 פנויים בפריים · --:--:--');
  assert.equal(calls[0].opts.tag, 'parkwiz:spot-freed:B-12');
  assert.equal(SE.notify({ freeCount: 1 }), 'unsupported');
  assert.equal(SE.notify({ freeCount: 1 }, { scope: { Notification: Ctor } }), 'shown');
  assert.equal(calls[1].opts.tag, 'parkwiz:spot-freed:undefined');
  assert.match(calls[1].opts.body, /^תא undefined התפנה · 1 פנויים בפריים · --:--:--$/);
});
