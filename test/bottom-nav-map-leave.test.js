// Tests for bottom-bar "מפה" navigation and one-tap "אני עוזב!" reporting
// in index.html. Covers both markup/wiring and runtime behaviour via vm.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function extractFn(name) {
  const sig = `function ${name}(`;
  const start = html.indexOf(sig);
  assert.ok(start > 0, `expected ${sig} in index.html`);
  let depth = 0;
  let inBrace = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (ch === '{') { depth++; inBrace = true; }
    else if (ch === '}') {
      depth--;
      if (inBrace && depth === 0) return html.slice(start, i + 1);
    }
  }
  assert.fail(`could not find closing brace for ${name}`);
}

function makeEl(id, initialClasses = []) {
  const classes = new Set(initialClasses);
  const attrs = {};
  return {
    id,
    hidden: false,
    textContent: '',
    scrolledIntoView: false,
    focused: false,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
        return !!force;
      },
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k],
    removeAttribute: (k) => { delete attrs[k]; },
    scrollIntoView: function () { this.scrolledIntoView = true; },
    focus: function () { this.focused = true; },
    closest: () => null,
  };
}

test('bottom-bar "מפה" wires switchNav("map") to openMapView()', () => {
  assert.match(html, /id="navMap"[^>]*onclick="switchNav\('map'\)"/);
  const sw = extractFn('switchNav');
  assert.match(sw, /if\s*\(tab\s*===\s*'map'\)\s*openMapView\(\);/);
});

test('closeStreetCard keeps selectedStreetIdx so one-tap leaving stays armed', () => {
  const body = extractFn('closeStreetCard');
  assert.doesNotMatch(body, /selectedStreetIdx\s*=\s*null/, 'closing the street card must not wipe selectedStreetIdx');
});

test('startLeaving reports on one tap instead of opening the multi-step leavingOverlay', () => {
  const body = extractFn('startLeaving');
  assert.match(body, /if\s*\(!requireSelectedStreet\(\)\)\s*return;/);
  assert.match(body, /doReportLeaving\(/);
  assert.doesNotMatch(body, /leavingOverlay'\)\.classList\.add\('show'\)/);
});

test('switchNav("map") closes open sheets/overlays, collapses sidePanel, scrolls map, and invalidates map size', () => {
  const els = {
    navMap: makeEl('navMap'),
    navSearch: makeEl('navSearch', ['active']),
    navProfile: makeEl('navProfile'),
    atidimWelcomeHero: makeEl('atidimWelcomeHero'),
    historySheet: makeEl('historySheet', ['open']),
    profileOverlay: makeEl('profileOverlay', ['show']),
    streetCardOverlay: makeEl('streetCardOverlay', ['show']),
    leavingOverlay: makeEl('leavingOverlay', ['show']),
    recoCard: makeEl('recoCard', ['show']),
    sidePanel: makeEl('sidePanel', ['expanded']),
    sideSheetToggle: makeEl('sideSheetToggle'),
    sideSheetToggleLabel: makeEl('sideSheetToggleLabel'),
    mapWrap: makeEl('mapWrap'),
  };
  els.sideSheetToggle.setAttribute('aria-expanded', 'true');
  els.historySheet.setAttribute('aria-hidden', 'false');
  els.sideSheetToggleLabel.textContent = 'סגור רשימת רחובות';

  let invalidated = 0;
  let autocompleteClosed = false;
  const sessionStore = {};
  const ctx = vm.createContext({
    historyOpen: true,
    realMap: { invalidateSize: () => { invalidated++; } },
    closeAutocomplete: () => { autocompleteClosed = true; },
    openProfile: () => {},
    setTimeout: (fn) => fn(),
    sessionStorage: { setItem: (k, v) => { sessionStore[k] = v; } },
    document: {
      getElementById: (id) => els[id] || null,
      querySelectorAll: (sel) => (sel === '.nav-tab' ? [els.navMap, els.navSearch, els.navProfile] : []),
    },
  });

  vm.runInContext(`${extractFn('openMapView')}\n${extractFn('switchNav')}\nswitchNav('map');`, ctx);

  assert.equal(els.navMap.classList.contains('active'), true);
  assert.equal(els.navMap.getAttribute('aria-current'), 'page');
  assert.equal(els.navSearch.classList.contains('active'), false);
  assert.equal(els.atidimWelcomeHero.hidden, true);
  assert.equal(sessionStore.parkwiz_hero_dismissed, '1');
  assert.equal(ctx.historyOpen, false);
  assert.equal(els.historySheet.classList.contains('open'), false);
  assert.equal(els.historySheet.getAttribute('aria-hidden'), 'true');
  assert.equal(els.profileOverlay.classList.contains('show'), false);
  assert.equal(els.streetCardOverlay.classList.contains('show'), false);
  assert.equal(els.leavingOverlay.classList.contains('show'), false);
  assert.equal(els.recoCard.classList.contains('show'), false);
  assert.equal(autocompleteClosed, true);
  assert.equal(els.sidePanel.classList.contains('expanded'), false);
  assert.equal(els.sideSheetToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(els.sideSheetToggleLabel.textContent, 'רחובות קרובים');
  assert.equal(els.mapWrap.scrolledIntoView, true);
  assert.ok(invalidated >= 1, 'realMap.invalidateSize should be called');
});

test('one-tap startLeaving reports immediately for selected street and still guards when no street is selected', () => {
  const els = {
    streetCardOverlay: makeEl('streetCardOverlay', ['show']),
    leavingOverlay: makeEl('leavingOverlay'),
    toast: makeEl('toast'),
  };
  const bodyClasses = new Set();
  const toasts = [];
  let renderCount = 0;
  let historyRendered = 0;

  const ctx = vm.createContext({
    selectedStreetIdx: null,
    leavingParkType: null,
    leavingDelayMin: 0,
    userScore: 0,
    STREETS_DEF: [{ name: 'הרצל', avail: 40 }],
    PW_COMMUNITY_REPORTS: [],
    USER_REPORTS: [],
    HISTORY: [],
    COMMUNITY_FEED: [],
    updateFeed: () => {},
    updateXP: () => {},
    renderHistory: () => { historyRendered++; },
    renderAll: () => { renderCount++; },
    showToast: (msg) => { toasts.push(msg); },
    Date,
    Math,
    Number,
    document: {
      body: { classList: { contains: (c) => bodyClasses.has(c) } },
      getElementById: (id) => els[id] || null,
    },
  });

  const code = [
    extractFn('clampStreetAvail'),
    extractFn('bumpStreetAvail'),
    extractFn('creditXp'),
    extractFn('prependFeed'),
    extractFn('pushCommunityLeaving'),
    extractFn('requireSelectedStreet'),
    extractFn('closeStreetCard'),
    extractFn('startLeaving'),
    extractFn('doReportLeaving'),
  ].join('\n');
  vm.runInContext(code, ctx);

  // Without a selected street, one-tap must NOT report to a random street.
  vm.runInContext('startLeaving();', ctx);
  assert.equal(ctx.PW_COMMUNITY_REPORTS.length, 0);
  assert.equal(ctx.STREETS_DEF[0].avail, 40);
  assert.match(toasts[0], /בחרו קודם רחוב/);

  // After selecting a street and closing the street card, selectedStreetIdx persists.
  ctx.selectedStreetIdx = 0;
  vm.runInContext('closeStreetCard();', ctx);
  assert.equal(els.streetCardOverlay.classList.contains('show'), false);
  assert.equal(ctx.selectedStreetIdx, 0);

  // Single tap on "אני עוזב!" immediately submits and confirms without opening the wizard.
  vm.runInContext('startLeaving();', ctx);
  assert.equal(els.leavingOverlay.classList.contains('show'), false);
  assert.equal(ctx.PW_COMMUNITY_REPORTS.length, 1);
  assert.equal(ctx.USER_REPORTS.length, 1);
  assert.equal(ctx.STREETS_DEF[0].avail, 46);
  assert.equal(ctx.HISTORY.length, 1);
  assert.equal(ctx.COMMUNITY_FEED.length, 1);
  assert.equal(historyRendered, 1);
  assert.ok(renderCount >= 2);
  assert.match(toasts[1], /הדיווח נרשם בדפדפן הזה בלבד/);
});
