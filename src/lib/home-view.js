// ParkWiz opening screen (`/`): the Netanya street map, the Atidim car park and the
// index of everything else. It owns no numbers of its own. The chance of a space, the
// parking type and the «אני עוזב» report all come from the app in index.html through the
// adapter passed to mount(), and the car park comes from atidim-lot.js. So this layer
// and the full map underneath it can never tell two different stories.
// One street up close (`#street-herzl`) is home-street.js, opened and closed from here.
// Loaded at the top of <body>: viewFor() picks the first view before anything paints.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ParkWizHome = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const HOME_VIEWS = ['map', 'lot', 'more'];
  const WALK_M_PER_MIN = 78; // about 4.7 km/h
  const DETOUR = 1.25; // streets are not straight lines
  const WHEN = [[0, 'עכשיו'], [30, 'עוד חצי שעה'], [60, 'עוד שעה'], [120, 'עוד שעתיים']];
  const TYPE_HE = { blue: 'כחול-לבן, בתשלום', free: 'חינם', timed: 'מוגבל בזמן' };
  const CAR_COLORS = ['#f4f5f6', '#cfd4d9', '#8f979f', '#f4f5f6', '#3c4d6b', '#b5402f', '#e5e7e9', '#59616b', '#f4f5f6', '#a9b1b8'];

  // Which screen a URL opens. ?site= presets and every anchor that is not ours belong
  // to the full map, so links that were already sent keep landing where they did.
  function viewFor(search, hash) {
    const id = String(hash || '').replace(/^#/, '');
    if (HOME_VIEWS.includes(id)) return id;
    if (/^street-/.test(id)) return 'map'; // the map with that street's panel open
    if (id || /[?&]site=[^&]/.test(String(search || ''))) return 'classic';
    return 'map';
  }

  // Closest point of a polyline to p: [distance, point], in map units.
  function nearestOnLine(pts, [x, y]) {
    let best = [Infinity, pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const len = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len));
      const q = [ax + (bx - ax) * t, ay + (by - ay) * t];
      const d = Math.hypot(q[0] - x, q[1] - y);
      if (d < best[0]) best = [d, q];
    }
    return best;
  }

  function midpoint(pts) {
    const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
    let left = seg.reduce((a, b) => a + b, 0) / 2;
    for (let i = 0; i < seg.length; i++) {
      if (left <= seg[i]) {
        const f = seg[i] ? left / seg[i] : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f];
      }
      left -= seg[i];
    }
    return pts[pts.length - 1];
  }

  const walkMinutes = (pts, at, metersPerUnit) =>
    Math.max(1, Math.round((nearestOnLine(pts, at)[0] * metersPerUnit * DETOUR) / WALK_M_PER_MIN));

  function toLatLng(data, [x, y]) {
    const world = 256 * 2 ** data.zoom;
    const X = (data.originX + x / data.unitsPerPixel) / world;
    const Y = (data.originY + y / data.unitsPerPixel) / world;
    return [(Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180) / Math.PI, X * 360 - 180];
  }

  // Drive to the end of the street that is closest to where you are going.
  function wazeUrl(data, pts, at) {
    const [lat, lng] = toLatLng(data, nearestOnLine(pts, at)[1]);
    return `https://waze.com/ul?ll=${lat.toFixed(5)},${lng.toFixed(5)}&navigate=yes`;
  }

  // Best first: a minute of walking costs as much as four points of chance.
  const rankStreets = (items) =>
    items.map((_, i) => i).sort((a, b) => items[b].chance - items[b].walk * 4 - (items[a].chance - items[a].walk * 4) || a - b);

  // Joins the traced lines to the app's own street list by name.
  function joinStreets(data, streets) {
    return data.streets
      .map((s) => ({ ...s, idx: streets.findIndex((d) => d.name === s.name) }))
      .filter((s) => s.idx !== -1)
      .map((s) => ({ ...s, type: streets[s.idx].type }));
  }

  // Which of the ten drawn spots are free. A higher chance only adds to the same spots.
  const openSpots = (i, pct) =>
    Array.from({ length: 10 }, (_, k) => k).sort((a, b) => ((a * 7 + i * 3) % 10) - ((b * 7 + i * 3) % 10)).slice(0, Math.round(pct / 10));

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const gershayim = (s) => s.replace(/"/g, '״');

  /* ── everything below needs a page ── */
  function mount(app) {
    const doc = root.document;
    const host = doc && doc.getElementById('pwHome');
    const data = root.ParkWizHomeData, lotModel = root.ParkWizAtidimLot, streetLib = root.ParkWizHomeStreet;
    if (!host || !data || !streetLib || !app) return null;
    const $ = (id) => doc.getElementById('pwh-' + id);
    const streets = joinStreets(data, app.streets);
    let offset = 0, dest = 0, selected = 0, order = [], view = null, hour = 11, quietUntil = 0, scrollTimer = 0;
    const cam = { x: 1500, y: 1900, z: 0.6 };
    const wide = () => root.innerWidth >= 900;
    // On a desktop the street panel stands beside the list; on a small one it covers the list.
    const beside = () => root.innerWidth >= 1180;
    const sideW = () => (!wide() ? 0 : street.at !== null && beside() ? 850 : 430);
    const chance = (i) => app.chance(streets[i].idx, offset);
    const at = () => data.destinations[dest].at;
    const walk = (i) => walkMinutes(streets[i].pts, at(), data.metersPerUnit);

    /* camera */
    const sheetH = () => $('sheet').offsetHeight || 290;
    function place(animate) {
      const w = $('world'), v = $('map').getBoundingClientRect(), z = cam.z, side = sideW();
      if (!v.width) return;
      w.classList.toggle('pwh-go', !!animate);
      const cx = (v.width - side) / 2, cy = side ? v.height / 2 : (v.height - sheetH() + 80) / 2;
      const tx = Math.min(0, Math.max(v.width - side - data.w * z, cx - cam.x * z));
      const ty = Math.min(0, Math.max(v.height - (side ? 0 : sheetH()) - data.h * z, cy - cam.y * z));
      w.style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
      w.style.setProperty('--z', z);
    }
    const setZoom = (z) => { cam.z = Math.max(root.innerWidth / data.w, 0.2, Math.min(1.1, z)); };
    function zoomBy(k) { setZoom(cam.z * k); place(true); }
    function lookAtSelected() {
      const v = $('map').getBoundingClientRect();
      if (!v.width) return;
      const d = at(), n = nearestOnLine(streets[order[selected]].pts, d)[1], big = wide();
      cam.x = (d[0] + n[0]) / 2;
      cam.y = (d[1] + n[1]) / 2;
      // Both the destination and the street's label have to fit in the uncovered part.
      const side = sideW(), roomX = v.width - side, roomY = big ? v.height : v.height - sheetH() - 80;
      cam.z = Math.max(roomX / data.w, (roomY + 80) / data.h, Math.min(big ? 0.5 : 0.42,
        (roomX - 170) / (Math.abs(d[0] - n[0]) || 1), (roomY - 130) / (Math.abs(d[1] - n[1]) || 1)));
      place(true);
    }

    /* map layers */
    const KERB = { blue: ['#0b4cc0', '#fff'], free: ['#8d949c', '#c5cace'], timed: ['#e07b06', '#fff'] };
    function drawLines() {
      const on = order[selected], path = (i) => 'M' + streets[i].pts.map((p) => p.join(' ')).join('L');
      const line = (i, hot) => {
        const [a, b] = KERB[streets[i].type] || KERB.free, w = hot ? 17 : 15, d = path(i);
        return (hot ? `<path d="${d}" stroke="#14171c" stroke-width="44"/><path d="${d}" stroke="#ffc90a" stroke-width="34"/>` : `<path d="${d}" stroke="#fff" stroke-width="27"/>`)
          + `<path d="${d}" stroke="${a}" stroke-width="${w}"/><path d="${d}" stroke="${b}" stroke-width="${w}" stroke-dasharray="22 22"/>`;
      };
      $('lines').setAttribute('viewBox', `0 0 ${data.w} ${data.h}`);
      $('lines').innerHTML = `<g>${data.lots.map(([x, y]) => `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="6" fill="#0d57d8" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 7.5}" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="20" fill="#fff">P</text>`).join('')}</g>`
        + `<g fill="none" stroke-linejoin="round">${streets.map((_, i) => (i === on ? '' : line(i))).join('')}${line(on, true)}</g>`;
      const pin = at();
      $('tags').innerHTML = order.map((i, r) => {
        const hot = r === selected, m = hot ? nearestOnLine(streets[i].pts, pin)[1] : midpoint(streets[i].pts), p = chance(i);
        return `<button type="button" class="pwh-tag${hot ? ' pwh-on' : ''}" data-r="${r}" style="left:${m[0]}px;top:${m[1] + (hot ? 46 : 0)}px" aria-label="${esc(gershayim(streets[i].name))}, סיכוי ${p} אחוז, הערכת דמו"><span>${p}%<small>דמו</small></span></button>`;
      }).join('') + `<div class="pwh-pin" style="left:${pin[0]}px;top:${pin[1]}px"><b>${esc(data.destinations[dest].name)}</b></div>`;
    }

    /* street cards */
    const car = (c) => `<svg viewBox="0 0 24 40" aria-hidden="true"><rect x="2" y="1" width="20" height="38" rx="7" fill="${c}"/><path d="M4.500 13q7.500-5 15 0l-1.500 5h-12z" fill="#20242b"/><path d="M6 30h12l1.300 4q-7.300 3-14.600 0z" fill="#20242b"/><rect x="6" y="19" width="12" height="10" rx="2" fill="#fff" opacity=".22"/></svg>`;
    const spots = (i, free = []) => Array.from({ length: 10 }, (_, k) => (free.includes(k) ? '<i class="pwh-f"></i>' : `<i>${car(CAR_COLORS[(k * 3 + i) % 10])}</i>`)).join('');
    function kerb(i, p) {
      const free = openSpots(i, p);
      return `<div class="pwh-kerb pwh-k-${streets[i].type}" role="img" aria-label="איור: ${free.length} מתוך 10 מקומות מסומנים כפנויים">${spots(i, free)}</div>`;
    }
    function drawCards() {
      $('cards').innerHTML = order.map((i, r) => {
        const s = streets[i], p = chance(i);
        return `<article class="pwh-st${r === selected ? ' pwh-on' : ''}" data-r="${r}"><div class="pwh-sign"><div><h2>${esc(gershayim(s.name))}</h2><small dir="ltr" lang="en">${esc(s.en)}</small></div><div class="pwh-num"><span class="pwh-pct">${p}<i>%</i></span><small class="pwh-est">הערכת דמו</small></div></div>`
          + `<div class="pwh-meta"><span>${TYPE_HE[s.type] || ''}</span><span>${walk(i)} דק׳ הליכה ליעד</span></div>${kerb(i, p)}`
          + `<div class="pwh-go2"><a href="${wazeUrl(data, s.pts, at())}" target="_blank" rel="noopener">לנסוע לשם</a><button type="button" data-street="${s.idx}" aria-haspopup="dialog">פרטים ושעות</button></div></article>`;
      }).join('');
    }
    function rerank() {
      order = rankStreets(streets.map((_, i) => ({ chance: chance(i), walk: walk(i) })));
    }
    function refresh(keep) {
      const cur = order[selected], open = street.at !== null;
      rerank();
      selected = keep || open ? Math.max(0, order.indexOf(cur)) : 0;
      drawCards();
      drawLines();
      if (!keep) street.toChosenTime();
      street.draw();
      if (keep || open) showCard(false);
      if (!keep && open) lookAtSelected();
      else if (!keep) { $('cards').scrollLeft = 0; $('cards').scrollTop = 0; lookAtSelected(); }
    }
    function showCard(smooth) {
      const c = $('cards').children[selected], box = $('cards');
      if (!c || !box.clientWidth) return;
      quietUntil = Date.now() + 700;
      const behavior = smooth ? 'smooth' : 'auto';
      if (wide()) box.scrollTo({ top: c.offsetTop - box.offsetTop - 12, behavior });
      else box.scrollTo({ left: c.offsetLeft - box.offsetLeft - (box.clientWidth - c.offsetWidth - 14), behavior });
    }
    function choose(r, scroll) {
      if (r === selected && !scroll) return;
      selected = r;
      [...$('cards').children].forEach((c, i) => c.classList.toggle('pwh-on', i === r));
      drawLines();
      lookAtSelected();
      if (scroll) showCard(true);
      if (street.at !== null && street.at !== order[r]) toStreet(order[r]);
    }

    /* one street up close */
    const street = streetLib.create({
      $, app, data, streets, walk, gershayim, spots, openSpots,
      dest: () => data.destinations[dest],
      offset: () => offset,
      when: (minutes) => WHEN.find(([m]) => m === minutes)[1],
      waze: (i) => wazeUrl(data, streets[i].pts, at()),
      minutesTo: (pts, p) => walkMinutes(pts, p, data.metersPerUnit),
    });
    let opened = false; // the panel has an entry of its own in the history
    function toStreet(i) {
      const hash = '#' + streetLib.slug(streets[i].en);
      if (street.at !== null) { root.location.replace(hash); return; } // from street to street, Back still closes
      opened = true;
      root.location.hash = hash;
    }
    function closeStreet() {
      if (opened) root.history.back();
      else root.location.replace('#map');
    }
    // What the panel covers must not take the focus.
    function fence() {
      const open = street.at !== null;
      $('map').inert = $('tabs').inert = open && !wide();
      $('sheet').inert = $('top').inert = open && !beside();
      $('dim').hidden = !open;
      host.classList.toggle('pwh-open', open);
      if (open && !wide()) $('street').setAttribute('aria-modal', 'true');
      else $('street').removeAttribute('aria-modal');
    }
    function setStreet(i) {
      if (i === street.at) return;
      street.set(i);
      fence();
      if (i === null) opened = false;
      if (view !== 'map') return;
      if (i !== null) {
        selected = order.indexOf(i);
        [...$('cards').children].forEach((c, r) => c.classList.toggle('pwh-on', r === selected));
        drawLines();
        showCard(false);
      }
      lookAtSelected();
      if (i !== null) $('stN').focus({ preventScroll: true });
      else $('cards').children[selected].querySelector('button').focus({ preventScroll: true });
    }
    $('stX').addEventListener('click', closeStreet);
    $('dim').addEventListener('click', closeStreet);

    /* controls */
    $('when').innerHTML = WHEN.map(([m, t]) => `<button type="button" data-min="${m}" aria-pressed="false">${t}</button>`).join('');
    const paintWhen = () => $('when').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.min) === offset)));
    $('when').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      offset = Number(b.dataset.min);
      app.setOffset(offset);
      paintWhen();
      refresh();
    });
    const menu = (open) => { $('destL').hidden = !open; $('destB').setAttribute('aria-expanded', String(open)); };
    function paintDest() {
      $('destT').textContent = data.destinations[dest].name;
      $('destL').innerHTML = data.destinations.map((d, i) => `<li><button type="button" data-d="${i}"${i === dest ? ' aria-current="true"' : ''}>${esc(d.name)}</button></li>`).join('')
        + '<li><button type="button" data-act="search">חיפוש רחוב אחר</button></li>';
    }
    $('destB').addEventListener('click', () => menu($('destL').hidden));
    $('destL').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      dest = Number(b.dataset.d);
      menu(false);
      paintDest();
      refresh();
      $('destB').focus();
    });
    doc.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('destL').hidden) { menu(false); $('destB').focus(); }
      else if (street.at !== null && !doc.querySelector('.pw-overlay.show,.reserve-modal.show')) closeStreet();
    });
    $('cards').addEventListener('click', (e) => {
      const card = e.target.closest('.pwh-st');
      if (card && !e.target.closest('a,button')) choose(Number(card.dataset.r), !wide());
    });
    $('cards').addEventListener('scroll', () => {
      if (wide() || Date.now() < quietUntil) return;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const edge = $('cards').getBoundingClientRect().right - 14;
        const gaps = [...$('cards').children].map((c) => Math.abs(c.getBoundingClientRect().right - edge));
        choose(gaps.indexOf(Math.min(...gaps)));
      }, 90);
    }, { passive: true });
    $('tags').addEventListener('click', (e) => {
      const b = e.target.closest('.pwh-tag');
      if (b) choose(Number(b.dataset.r), true);
    });
    $('zi').addEventListener('click', () => zoomBy(1.35));
    $('zo').addEventListener('click', () => zoomBy(0.74));

    /* pan with one finger, zoom with two */
    const box = $('map'), fingers = new Map();
    let pinch = 0;
    const onMap = (e) => !e.target.closest('.pwh-sheet,.pwh-mtop,.pwh-zoom,.pwh-tag,.pwh-osm');
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
    box.addEventListener('pointerdown', (e) => {
      if (!onMap(e)) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      box.setPointerCapture(e.pointerId);
      if (fingers.size === 2) pinch = spread() / cam.z;
      menu(false);
    });
    box.addEventListener('pointermove', (e) => {
      const p = fingers.get(e.pointerId);
      if (!p) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2) setZoom(spread() / pinch);
      else if (fingers.size === 1) {
        cam.x = Math.max(0, Math.min(data.w, cam.x - (e.clientX - p[0]) / cam.z));
        cam.y = Math.max(0, Math.min(data.h, cam.y - (e.clientY - p[1]) / cam.z));
      }
      place();
    });
    ['pointerup', 'pointercancel'].forEach((t) => { box.addEventListener(t, (e) => fingers.delete(e.pointerId)); });
    box.addEventListener('wheel', (e) => {
      if (onMap(e)) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.15 : 0.87); }
    }, { passive: false });

    /* «אני עוזב»: the app's own report, for the street in front of you */
    function leave() {
      if (view !== 'map') { root.location.hash = 'map'; show('map'); }
      if (offset) { offset = 0; app.setOffset(0); paintWhen(); refresh(true); } // a report is about right now
      street.toChosenTime();
      street.draw();
      const i = order[selected], before = chance(i);
      if (!app.report(streets[i].idx)) return; // the driver demo asked for its account first
      const after = chance(i);
      refresh(true);
      app.toast(after > before
        ? `תודה! הערכת הדמו ל${gershayim(streets[i].name)} עלתה מ-${before}% ל-${after}%. הדיווח נרשם בדפדפן הזה בלבד (דמו).`
        : 'תודה! הדיווח נרשם בדפדפן הזה בלבד (דמו).');
    }
    $('leave').addEventListener('click', leave);
    $('stLeave').addEventListener('click', leave);

    /* car park, drawn isometric from the lot's own capacity and hourly curve */
    const PLAN = { A: { c: 20, r: 4 }, B: { c: 18, r: 5 }, C: { c: 25, r: 2 } };
    const shade = (hex, m) => 'rgb(' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * m)).join() + ')';
    function fillRank(zone, n) {
      const key = (a) => ((a * 97 + 31 + zone * 13) % 101) + a / 1e3, out = [];
      Array.from({ length: n }, (_, i) => i).sort((a, b) => key(a) - key(b)).forEach((v, k) => { out[v] = k; });
      return out;
    }
    function rowOffsets(n) { // bays in pairs with a driving lane between them
      const y = [];
      let k = 0;
      for (let i = 0; i < n; i++) { y.push(k); k += 2.1 + (i % 2 === 0 ? 2.3 : 0); }
      return { y, depth: k + 0.3 };
    }
    function drawLot() {
      if (!lotModel) return;
      const pt = lotModel.hourlyPoint(hour), cv = $('iso'), w = cv.parentElement.clientWidth, big = w >= 760;
      const dpr = Math.min(2, root.devicePixelRatio || 1), cos = 0.866, sin = 0.5, total = lotModel.ATIDIM_LOT.totalCapacity;
      const Z = lotModel.ATIDIM_LOT.zones.map((z) => {
        const p = PLAN[z.id], q = rowOffsets(p.r);
        return { ...z, ...p, ys: q.y, dep: q.depth, wid: p.c + 1 };
      });
      const ext = (z) => (z.wid + z.dep) * cos;
      const u = big ? Math.min(19, (w - 50) / (ext(Z[0]) + ext(Z[1]) + 3)) : (w - 22) / Math.max(...Z.map(ext));
      const hgt = (z) => (z.wid + z.dep) * sin * u;
      let spot;
      if (big) {
        const x0 = (w - (ext(Z[0]) + ext(Z[1]) + 2) * u) / 2;
        spot = [[x0 + ext(Z[1]) * u + 2 * u, 40], [x0, 40], [(w - ext(Z[2]) * u) / 2, 40 + Math.max(hgt(Z[0]), hgt(Z[1])) * 0.86]];
      } else {
        let y = 30;
        spot = Z.map((z) => { const r = [(w - ext(z) * u) / 2, y]; y += hgt(z) * 0.8 + 26; return r; });
      }
      const h = Math.round(Math.max(...Z.map((z, i) => spot[i][1] + hgt(z))) + 44);
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.height = h + 'px';
      const g = cv.getContext('2d');
      g.scale(dpr, dpr);
      const labels = [];
      let left = pt.occupied;
      Z.forEach((z, zi) => {
        const [ox, oy] = spot[zi], P = (x, y, k = 0) => [ox + (x - y + z.dep) * cos * u, oy + (x + y) * sin * u - k * u];
        const quad = (pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach((p, i) => { if (i) g.lineTo(...p); else g.moveTo(...p); }); g.closePath(); g.fill(); };
        const t = 1.1; // height of the blue-white kerb the deck sits on
        quad([P(0, z.dep), P(z.wid, z.dep), P(z.wid, z.dep, -t), P(0, z.dep, -t)], '#0a43ad');
        quad([P(z.wid, 0), P(z.wid, z.dep), P(z.wid, z.dep, -t), P(z.wid, 0, -t)], '#083488');
        const k = z.wid / 14, k2 = z.dep / 8;
        for (let i = 1; i < 14; i += 2) quad([P(i * k, z.dep), P(i * k + k, z.dep), P(i * k + k, z.dep, -t), P(i * k, z.dep, -t)], '#fff');
        for (let i = 1; i < 8; i += 2) quad([P(z.wid, i * k2), P(z.wid, i * k2 + k2), P(z.wid, i * k2 + k2, -t), P(z.wid, i * k2, -t)], '#d5dcea');
        quad([P(0, 0), P(z.wid, 0), P(z.wid, z.dep), P(0, z.dep)], '#474c56');
        const occupied = zi === Z.length - 1 ? left : Math.round((pt.occupied * z.capacity) / total);
        left -= occupied;
        const rank = fillRank(zi, z.capacity);
        for (let r = 0; r < z.r; r++) {
          const y = z.ys[r] + 0.15;
          for (let c = 0; c < z.c; c++) {
            const x = 0.5 + c;
            if (rank[r * z.c + c] >= occupied) quad([P(x + 0.1, y + 0.1), P(x + 0.9, y + 0.1), P(x + 0.9, y + 1.9), P(x + 0.1, y + 1.9)], '#ffc90a');
          }
          g.strokeStyle = 'rgba(255,255,255,.75)';
          g.lineWidth = Math.max(1, u * 0.09);
          g.beginPath();
          for (let c = 0; c <= z.c; c++) { g.moveTo(...P(0.5 + c, y)); g.lineTo(...P(0.5 + c, y + 2)); }
          g.stroke();
          if (r % 2 === 0 && r < z.r - 1) {
            g.setLineDash([u * 0.9, u * 0.9]);
            g.strokeStyle = 'rgba(255,255,255,.55)';
            g.beginPath();
            g.moveTo(...P(1, y + 3.2));
            g.lineTo(...P(z.wid - 1, y + 3.2));
            g.stroke();
            g.setLineDash([]);
          }
          for (let c = 0; c < z.c; c++) {
            if (rank[r * z.c + c] >= occupied) continue;
            const x = 0.64 + c, X = x + 0.72, a = y + 0.18, b = y + 1.84, q = CAR_COLORS[(c * 3 + r * 5 + zi * 2) % 10];
            quad([P(x + 0.06, b + 0.1), P(X + 0.16, b + 0.1), P(X + 0.16, a + 0.1), P(X, a)], 'rgba(0,0,0,.28)');
            quad([P(x, b), P(X, b), P(X, b, 0.42), P(x, b, 0.42)], shade(q, 0.72));
            quad([P(X, a), P(X, b), P(X, b, 0.42), P(X, a, 0.42)], shade(q, 0.56));
            quad([P(x, a, 0.42), P(X, a, 0.42), P(X, b, 0.42), P(x, b, 0.42)], q);
            const a2 = a + 0.42, b2 = b - 0.34, x2 = x + 0.07, X2 = X - 0.07;
            quad([P(x2, b2, 0.42), P(X2, b2, 0.42), P(X2, b2 - 0.12, 0.74), P(x2, b2 - 0.12, 0.74)], '#20242b');
            quad([P(X2, a2, 0.42), P(X2, b2, 0.42), P(X2, b2 - 0.12, 0.74), P(X2, a2 + 0.14, 0.74)], '#2b3038');
            quad([P(x2, a2 + 0.14, 0.74), P(X2, a2 + 0.14, 0.74), P(X2, b2 - 0.12, 0.74), P(x2, b2 - 0.12, 0.74)], shade(q, 0.97));
          }
        }
        const [name, where] = z.name.slice(0, -1).split(' ('); // 'אזור A (קרקע)'
        labels.push({ at: P(0, 0), name, where: where.replace('מפלס -1', 'מפלס \u200e-1\u200f'), free: z.capacity - occupied });
      });
      cv.setAttribute('aria-label', `איור הדגמה. בשעה ${pt.label}: ${pt.available} מקומות פנויים מתוך ${total}`);
      $('zones').innerHTML = labels.map((l, i) => `<li style="left:${big ? l.at[0] + 30 : 14}px;top:${big ? l.at[1] - 14 : l.at[1] + (i ? 0 : -4)}px">${esc(l.name)}\u200f, ${esc(l.where)}: <b>${l.free}</b> פנויים</li>`).join('');
      $('freeN').textContent = pt.available;
      $('freeT').innerHTML = `מקומות פנויים<br>מתוך ${total}`;
      $('hrL').textContent = `יום טיפוסי, שעה ${pt.label}`;
      const m = lotModel.computeArrivalMargin(hour);
      $('margin').textContent = `מגיעים ב-${pt.label}? כדאי לתכנן בין ${m.from} ל-${m.to}. ${m.textHe.split(' · ')[1]}.`;
      const curve = lotModel.getHourlyCurve(), cw = $('curve').parentElement.clientWidth, bw = ((cw - 46) / 23) * 0.72;
      $('curve').setAttribute('viewBox', `0 0 ${cw} 98`);
      $('curve').innerHTML = curve.map((c, i) => `<rect x="${23 + ((cw - 46) * i) / 23 - bw / 2}" y="${96 - c.rate * 90}" width="${bw}" height="${c.rate * 90}" rx="2" fill="${i === hour ? '#ffc90a' : c.isPeak ? '#fff' : '#6d7580'}"/>`).join('');
      $('hr').value = hour;
      $('hr').setAttribute('aria-valuetext', `${pt.label}, ${pt.available} פנויים`);
    }
    $('hr').addEventListener('input', (e) => { hour = Number(e.target.value); drawLot(); });

    /* views. The full map lives in the same page: leaving home only uncovers it. */
    let pending = null;
    function show(next) {
      const first = view === null, moved = next !== view;
      view = next;
      const home = next !== 'classic';
      doc.body.classList.toggle('pwh-home', home);
      host.hidden = !home;
      if (!home) {
        if (!first || root.location.hash === '#classic') app.openClassic();
        if (pending) { const act = pending; pending = null; app.act(act.name, act.street); }
        return;
      }
      HOME_VIEWS.forEach((v) => { $(v).hidden = v !== next; });
      $('tabs').querySelectorAll('a').forEach((a) => {
        if (a.hash === '#' + next) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      if (next === 'map') {
        if (!$('img').getAttribute('src')) $('img').src = $('img').dataset.src;
        offset = app.offset();
        paintWhen();
        refresh(!first);
        place();
        lookAtSelected();
      }
      if (next === 'lot') drawLot();
      if (moved && !first) {
        root.scrollTo(0, 0);
        const h1 = $(next).querySelector('h1');
        if (h1) h1.focus({ preventScroll: true });
      }
    }
    function route() {
      const from = view, had = street.at;
      show(viewFor(root.location.search, root.location.hash));
      const i = streetLib.streetOf(root.location.hash, streets);
      setStreet(i === -1 ? null : i);
      if (view !== 'classic' && (from === 'classic' || (had !== null && street.at === null))) app.closeAll();
    }
    // [data-street] opens that street's panel, [data-act] something the full map owns.
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act],[data-street]');
      if (!b) return;
      menu(false);
      if (b.dataset.street) { toStreet(streets.findIndex((s) => s.idx === Number(b.dataset.street))); return; }
      pending = { name: b.dataset.act, street: street.at === null ? null : streets[street.at].idx };
      root.location.hash = 'classic';
    });
    $('world').style.width = data.w + 'px';
    $('world').style.height = data.h + 'px';
    order = streets.map((_, i) => i);
    paintDest();
    rerank();
    route();
    root.addEventListener('hashchange', route);
    root.addEventListener('resize', () => { if (view === 'lot') drawLot(); else if (view === 'map') { fence(); lookAtSelected(); street.draw(); } });
    // The model follows the clock and reports fade, so an open map keeps up.
    let shown = '';
    setInterval(() => {
      const now = streets.map((_, i) => chance(i)).join();
      if (view === 'map' && !doc.hidden) {
        if (now !== shown) refresh(true);
        else street.draw(); // the hours move on and reports get older
      }
      shown = now;
    }, 60000);
    return { show, refresh };
  }

  return { HOME_VIEWS, viewFor, nearestOnLine, midpoint, walkMinutes, toLatLng, wazeUrl, rankStreets, joinStreets, openSpots, mount };
});
