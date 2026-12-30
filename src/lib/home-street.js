// The street panel of the ParkWiz opening screen (`#street-herzl`): one street, the next
// 24 hours, payment, the walk and drivers' reports, in words a driver uses.
// Like home-view.js it owns no numbers. Chance, reports, prices and the reasons behind the
// chance come from the app in index.html through the adapter; this file words and draws them.
// The full map's street card uses the same words, so both say the same thing.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizHomeStreet = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const HOURS = 24;
  const EDGE = 23; // px from the end of the chart to the middle of its first bar
  const CHART_H = 112;

  const clock = (hour) => String(hour % 24).padStart(2, '0') + ':00';
  const clampPct = (n) => Math.max(0, Math.min(100, n));
  const slug = (en) => 'street-' + en.toLowerCase().replace(/[^a-z]+/g, '-');
  const streetOf = (hash, streets) => streets.findIndex((s) => '#' + slug(s.en) === hash);
  const streetTitle = (name) => (/^שדרות /.test(name) ? name : 'רחוב ' + name);

  // The chance now, and at the start of each of the 23 hours after it.
  // Israel is a whole number of hours from UTC, so minutes past the hour are the same.
  function nextHours(chanceAt, hourAt, nowMs) {
    const past = Math.floor(nowMs / 60000) % 60;
    let tomorrow = false;
    return Array.from({ length: HOURS }, (_, k) => {
      const minutes = k && k * 60 - past, hour = hourAt(minutes) % 24;
      if (k && hour === 0) tomorrow = true;
      return { minutes, hour, tomorrow, pct: chanceAt(minutes) };
    });
  }

  // The first stretch of hours with the best chance, or null when the day is flat.
  function bestHours(curve) {
    const all = curve.map((c) => c.pct), top = Math.max(...all);
    if (top === Math.min(...all)) return null;
    const from = all.indexOf(top);
    let to = from;
    while (all[to + 1] === top) to++;
    return { from, to, pct: top };
  }

  function bestWords(curve) {
    const best = bestHours(curve);
    if (!best) return 'אותו סיכוי בכל שעות היממה.';
    const start = clock(curve[best.from].hour), end = clock(curve[best.to].hour + 1);
    if (!best.to) return `הכי קל עכשיו, סיכוי של ${best.pct}% (הערכת דמו)`; // a fresh report, not an hour
    if (!best.from) return `הכי קל עכשיו ועד ${end}, סיכוי של ${best.pct}% (הערכת דמו)`;
    return `הכי קל בין ${start} ל-${end}, סיכוי של ${best.pct}% (הערכת דמו)`;
  }

  // Same limits as the colours of the full map: 70 and up is easy, under 30 is hard.
  function chanceWords(pct) {
    if (pct >= 70) return 'סיכוי טוב למצוא חניה.';
    if (pct >= 30) return 'סיכוי בינוני. אולי יידרשו סיבוב או שניים.';
    return 'סיכוי נמוך. עדיף לבדוק רחוב אחר.';
  }

  function payWords(type, pay) {
    if (type === 'blue') return ['כחול-לבן, בתשלום', `${pay.blueRate} לשעה (מחיר דמו). באילו שעות משלמים כתוב בשלט ברחוב.`];
    if (type === 'free') return ['חינם', 'לא משלמים (נתון דמו). ייתכנו קטעים עם סימון אחר, והשלט ברחוב קובע.'];
    if (type === 'timed') return ['מוגבל בזמן', `עד ${pay.timedHours} שעות (נתון דמו). כמה זמן מותר ואם משלמים כתוב בשלט ברחוב.`];
    return ['סוג החניה לא ידוע', 'השלט ברחוב קובע.'];
  }

  function agoWords(minutes) {
    if (minutes < 1) return 'לפני פחות מדקה';
    if (minutes < 2) return 'לפני דקה';
    if (minutes < 60) return `לפני ${Math.floor(minutes)} דקות`;
    return 'לפני יותר משעה';
  }

  function reportWords({ count, minutes }) {
    if (!count) return 'אין דיווחים מהשעתיים האחרונות';
    if (count === 1) return `דיווח אחד על מקום שהתפנה, ${agoWords(minutes)}`;
    return `${count} דיווחים על מקומות שהתפנו, האחרון ${agoWords(minutes)}`;
  }

  // What the chance is made of: [words, value] rows. `total` is the chance on screen, so
  // whatever the street's usual chance and the hour do not explain came from reports.
  function whyRows({ base, time, delta }, total) {
    const signed = (n) => (n > 0 ? '+' : '\u2212') + Math.abs(n);
    const reports = total - clampPct(base + delta);
    return [
      ['בדרך כלל ברחוב הזה (נתון דמו)', base + '%'],
      delta ? [time, signed(delta)] : ['השעה', 'בלי שינוי'],
      ['דיווחי נהגים', reports ? signed(reports) : 'אין'],
    ];
  }

  function sureWords(confidence) {
    const word = confidence >= 0.7 ? 'גבוהה' : confidence >= 0.5 ? 'בינונית' : 'נמוכה';
    return `ודאות ההערכה: ${word} (${Math.round(confidence * 100)}%)`;
  }

  /* ── everything below needs a page. `o` is what home-view.js shares with the panel ── */
  function create(o) {
    const { $, app, streets, data } = o;
    let at = null; // index of the open street
    let picked = null; // an hour of the chart, or null for the arrival time chosen on the map
    let curve = [], drag = false;

    const chance = (minutes) => app.chance(streets[at].idx, minutes);
    const x = (k) => EDGE + (($('stC').parentElement.clientWidth - 2 * EDGE) * k) / (HOURS - 1);

    function time() {
      if (picked === null) {
        const minutes = o.offset();
        return { k: curve.filter((c) => c.minutes <= minutes).length - 1, minutes, label: o.when(minutes) };
      }
      const c = curve[picked];
      return { k: picked, minutes: c.minutes, label: picked ? `${c.tomorrow ? 'מחר' : 'היום'} ב-${clock(c.hour)}` : 'עכשיו' };
    }

    function drawDay(k) {
      const width = $('stC').parentElement.clientWidth, bar = ((width - 2 * EDGE) / (HOURS - 1)) * 0.72, best = bestHours(curve);
      // Bars start at zero. A hard street gets a taller scale, or its day would not be readable.
      const scale = 82 / Math.max(45, ...curve.map((c) => c.pct)), high = (pct) => Math.max(2, pct * scale);
      const top = (pct) => CHART_H - 2 - high(pct);
      const isBest = (i) => best && i >= best.from && i <= best.to;
      const midnight = curve.findIndex((c) => c.tomorrow);
      let svg = curve.map((c, i) => `<rect x="${x(i) - bar / 2}" y="${top(c.pct)}" width="${bar}" height="${high(c.pct)}" rx="2" fill="${i === k ? '#ffc90a' : isBest(i) ? '#fff' : '#6d7580'}"/>`).join('');
      if (best) {
        const a = x(best.from) - bar / 2, b = x(best.to) + bar / 2, y = top(best.pct) - 7;
        svg += `<path d="M${a} ${y + 4}V${y}H${b}V${y + 4}" fill="none" stroke="#fff" stroke-width="2"/>`
          + `<text x="${Math.max(24, Math.min(width - 24, (a + b) / 2))}" y="${y - 6}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">הכי קל</text>`;
      }
      $('stC').setAttribute('viewBox', `0 0 ${width} ${CHART_H}`);
      $('stC').innerHTML = svg;
      // «now» stands at the start, so the first clock hour under it needs some distance.
      $('stM').innerHTML = `<span style="left:${x(0)}px">עכשיו</span>` + curve.map((c, i) => (i > 2 && c.hour % 6 === 0
        ? `<span style="left:${x(i)}px">${String(c.hour).padStart(2, '0')}${i === midnight ? '<small>מחר</small>' : ''}</span>` : '')).join('');
    }

    function draw() {
      if (at === null) return;
      const s = streets[at], now = Date.now();
      curve = nextHours(chance, app.hour, now);
      const t = time(), pct = chance(t.minutes), free = o.openSpots(at, pct), why = app.why(s.idx, t.minutes);
      const [payTitle, payText] = payWords(s.type, app.pay);
      $('stN').textContent = o.gershayim(s.name);
      $('stE').textContent = s.en;
      $('stT').textContent = t.label;
      $('stP').textContent = pct;
      $('stK').setAttribute('aria-label', `איור: ${free.length} מתוך 10 מקומות מסומנים כפנויים`);
      [...$('stK').children].forEach((spot, k) => { spot.classList.toggle('pwh-f', free.includes(k)); });
      $('stW').textContent = chanceWords(pct);
      drawDay(t.k);
      $('stR').value = t.k;
      $('stR').setAttribute('aria-valuetext', `${t.label}, סיכוי ${pct} אחוז, הערכת דמו`);
      $('stB').textContent = bestWords(curve);
      $('stPay').textContent = payTitle;
      $('stPayW').textContent = payText;
      $('stWalk').textContent = `${o.walk(at)} דק׳ הליכה אל ${o.dest().name}`;
      $('stRep').textContent = reportWords(app.reports(s.idx));
      $('stWhyT').textContent = `למה הערכת הדמו היא ${pct}%?`;
      $('stWhy').innerHTML = whyRows(why, pct).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
      $('stSure').textContent = sureWords(why.confidence);
      const lot = Math.min(...data.lots.map((p) => o.minutesTo(s.pts, p)));
      $('stLot').textContent = `הקרוב לרחוב: ${lot} דק׳ הליכה. מיקום בלבד, בלי תפוסה`;
      $('stGo').setAttribute('href', o.waze(at));
    }

    function pick(k) {
      picked = Math.max(0, Math.min(HOURS - 1, k));
      draw();
    }
    $('stR').addEventListener('input', (e) => pick(Number(e.target.value)));
    // The bars answer to a finger as well, not only the strip under them.
    const under = (e) => {
      const r = $('stC').getBoundingClientRect();
      return Math.round(((e.clientX - r.left - EDGE) / (r.width - 2 * EDGE)) * (HOURS - 1));
    };
    $('stC').addEventListener('pointerdown', (e) => { drag = true; $('stC').setPointerCapture(e.pointerId); pick(under(e)); });
    $('stC').addEventListener('pointermove', (e) => { if (drag) pick(under(e)); });
    ['pointerup', 'pointercancel'].forEach((type) => { $('stC').addEventListener(type, () => { drag = false; }); });

    $('street').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]');
      if (b) app.street[b.dataset.do](streets[at].idx, b.dataset.arg);
    });

    return {
      get at() { return at; },
      draw,
      toChosenTime() { picked = null; },
      set(i) {
        at = i;
        picked = null;
        $('street').hidden = i === null;
        if (i === null) return;
        $('stK').setAttribute('class', `pwh-kerb pwh-k-${streets[i].type}`);
        $('stK').innerHTML = o.spots(i);
        $('stS').setAttribute('class', `pwh-pic pwh-k-${streets[i].type}`);
        draw();
        $('stBody').scrollTop = 0;
      },
    };
  }

  return { slug, streetOf, streetTitle, nextHours, bestHours, bestWords, chanceWords, payWords, agoWords, reportWords, whyRows, sureWords, create };
});
