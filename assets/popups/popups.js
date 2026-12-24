/* ======================================================================
   Capital's Den Popups: when a moment appears, how it moves, and how it goes.

     the memory     this browser's own (localStorage, else a cookie): when
                    each moment was shown, closed or taken up, the visit
                    (thirty minutes away ends it), what was read in the
                    journal and looked at in the store. Nothing leaves it
     the rules      the same moment is not shown again for days once shown,
                    longer once closed, for months once any of them was
                    taken up; two in a visit at most, minutes apart; none in
                    the first seconds, none while a menu, a piece or the
                    checkout is open, none while someone types.
                    Administrators are not remembered: each moment comes to
                    them whenever its moment comes, one a page, and the
                    console says what each is waiting for
     the moments    the seed, a few seconds in, once part of the page or a
                    couple of screens are read; the stay, as the pointer
                    heads up and out for the tabs (on a phone, a quick
                    scroll back up, or back to the top, after reading); the
                    note, once a piece of the journal is mostly read; the
                    guide, in the store, for someone who has looked closely
                    or browsed a while
     closing        its Close, Esc, "Not now", a click on the veil, or a
                    swipe down on a phone; the focus goes back where it was
     the pointer    a plate tilts under it, the gold pieces drift toward it,
                    a light follows it, the button is drawn to it
   ====================================================================== */
(() => {
  'use strict';
  const C = window.CAPITALS_DEN_POPUPS;
  if (!C || !Array.isArray(C.pops) || !C.pops.length || !('content' in document.createElement('template'))) return;
  const doc = document, root = doc.documentElement;
  const $ = (s, c = doc) => c.querySelector(s), $$ = (s, c = doc) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const now = () => Date.now();
  const SEC = 1e3, MIN = 6e4, DAY = 864e5;
  const R = C.rules, W = C.words || {};
  const ADMIN = !!C.admin;                                   // tries them: nothing remembered, every time

  /* ---------------------------------------------------------- the memory */
  // Without somewhere to remember, nothing is shown: a moment that could not
  // be remembered would come back on every page.
  const KEY = 'capitalsden_popups';
  const disk = (() => {
    try {
      localStorage.setItem(KEY + '_t', '1');
      localStorage.removeItem(KEY + '_t');
      return { get: () => localStorage.getItem(KEY), set: v => localStorage.setItem(KEY, v) };
    } catch (e) { /* no localStorage: a cookie, then */ }
    if (!navigator.cookieEnabled) return null;
    return {
      get: () => { const m = doc.cookie.match(new RegExp('(?:^|; )' + KEY + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; },
      set: v => { doc.cookie = KEY + '=' + encodeURIComponent(v) + '; path=/; max-age=' + 400 * 86400 + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); },
    };
  })();
  if (!disk && !C.preview && !ADMIN) return;
  let mem;
  try { mem = JSON.parse((disk && disk.get()) || '{}'); } catch (e) { mem = {}; }
  if (!mem || typeof mem !== 'object' || mem.v !== 1) mem = { v: 1 };
  mem.pops = mem.pops || {};
  mem.read = mem.read || {};
  // What another tab, or a page before this one, wrote meanwhile is kept,
  // each time at its latest: a page's stale copy never undoes a newer memory.
  const later = (a, b) => Math.max(a || 0, b || 0) || undefined;
  const merge = (a, b) => {
    if (!a || typeof a !== 'object' || a.v !== 1) return b;
    b.done = later(a.done, b.done);
    b.last = later(a.last, b.last);
    Object.keys(a.pops || {}).forEach(id => {
      const q = a.pops[id] || {}, p = b.pops[id] = b.pops[id] || {};
      ['shown', 'closed', 'done'].forEach(k => { const v = later(q[k], p[k]); if (v) p[k] = v; });
      p.n = Math.max(p.n || 0, q.n || 0);
    });
    Object.keys(a.read || {}).forEach(k => { b.read[k] = Math.max(b.read[k] || 0, a.read[k] || 0); });
    if (a.viewed && (!b.viewed || a.viewed.at > b.viewed.at)) b.viewed = a.viewed;
    if (a.visit && b.visit) {
      if (a.visit.at === b.visit.at) ['shown', 'pages', 'last'].forEach(k => { b.visit[k] = Math.max(a.visit[k] || 0, b.visit[k] || 0); });
      else if (a.visit.at > b.visit.at) b.visit = a.visit;
    }
    return b;
  };
  const save = () => {
    if (!disk || C.preview || ADMIN) return;
    let stored = null;
    try { stored = JSON.parse(disk.get() || 'null'); } catch (e) { stored = null; }
    mem = merge(stored, mem);
    const t = now();
    Object.keys(mem.read).forEach(k => { if (t - mem.read[k] > 30 * DAY) delete mem.read[k]; });
    const keys = Object.keys(mem.read).sort((a, b) => mem.read[b] - mem.read[a]);
    keys.slice(40).forEach(k => delete mem.read[k]);
    try { disk.set(JSON.stringify(mem)); } catch (e) { /* full: it is forgotten */ }
  };

  // the visit: a new one after thirty minutes away
  const t0 = now();
  if (!mem.visit || t0 - mem.visit.last > 30 * MIN) mem.visit = { at: t0, last: t0, pages: 0, shown: 0 };
  mem.visit.pages++;
  mem.visit.last = t0;
  save();
  addEventListener('pagehide', () => { mem.visit.last = now(); save(); });

  let shownHere = false;
  const can = id => {
    if (C.preview) return C.preview === id;
    if (ADMIN) return !shownHere;                                   // one a page, every time
    const p = mem.pops[id] || {}, t = now();
    if (mem.done && t - mem.done < R.done * DAY) return false;      // the offer was taken, through any of them
    if (p.closed && t - p.closed < R.closed * DAY) return false;
    if (p.shown && t - p.shown < R.shown * DAY) return false;
    if (mem.last && t - mem.last < R.gap * MIN) return false;
    return mem.visit.shown < R.visit;
  };
  // for an administrator, the console says what each moment is waiting for
  const said = {};
  const why = (id, text) => {
    if (!ADMIN || said[id] === text) return;
    said[id] = text;
    console.info('Capital\'s Den Popups · ' + id + ': ' + text); // eslint-disable-line no-console
  };
  // not over the site's own panels, nor while someone types
  const busy = () => {
    if (doc.visibilityState !== 'visible') return true;
    if (root.classList.contains('st-lock') || $('.sheet.is-open, #sd.is-open, #st-pay.is-open, #st-done, .hd.is-open')) return true;
    if (window.B3 && B3.glide && B3.glide.locked) return true;
    const a = doc.activeElement;
    return !!(a && a.matches && a.matches('input, textarea, select, [contenteditable="true"]'));
  };

  /* ------------------------------------------------------------ the counts */
  const H = Object.assign({ 'Content-Type': 'application/json', 'X-CapitalsDen-Popups': '1' }, C.rest ? { 'X-WP-Nonce': C.rest } : {});
  const tell = (id, what) => {
    if (!C.count || C.preview) return;
    try { fetch(C.event, { method: 'POST', credentials: 'same-origin', keepalive: true, headers: H, body: JSON.stringify({ id, what }) }).catch(() => {}); } catch (e) { /* uncounted */ }
  };

  /* ------------------------------------------------- the gold compositions */
  // The site's own: the square that opens into the halves, the pinwheel,
  // the two triangles or the cut block, as on its service pages.
  const shapes = (() => {
    const N = 96, CX = 720, CY = 450, SQ = 129, PI = Math.PI;
    const out3 = t => 1 - (1 - t) ** 3;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const arc = (cx, cy, r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
    const nudge = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
    const halves = (r, g, d) => [arc(CX - g / 2, CY + d / 2, r, PI / 2, PI * 1.5), arc(CX + g / 2, CY - d / 2, r, -PI / 2, PI / 2)];
    const pinwheel = (r, g) => {
      const h = g / 2, q = (x, y, a) => [[x, y], ...arc(x, y, r, a, a + PI / 2)];
      return [q(CX - h, CY - h - r, PI / 2), q(CX + h + r, CY - h, PI), q(CX + h, CY + h + r, PI * 1.5), q(CX - h - r, CY + h, 0)];
    };
    const updown = (b, y0, y1, g) => {
      const gx = g * Math.hypot(b / 2, y1 - y0) / (y1 - y0), x0 = CX - (b * 1.5 + gx) / 2;
      return [[[x0, y1], [x0 + b, y1], [x0 + b / 2, y0]], [[x0 + b / 2 + gx, y0], [x0 + b * 1.5 + gx, y0], [x0 + b + gx, y1]]];
    };
    const trend = (w, h, rise, g, o) => {
      const x0 = CX - w / 2, x1 = CX + w / 2, y0 = CY - h / 2, y1 = CY + h / 2;
      const a = [x0, CY + rise / 2], b = [x1, CY - rise / 2], len = Math.hypot(w, rise), ux = w / len, uy = -rise / len;
      const dx = -uy * g / 2 + ux * o / 2, dy = ux * g / 2 + uy * o / 2;
      return [nudge([[x0, y0], [x1, y0], b, a], -dx, -dy), nudge([a, b, [x1, y1], [x0, y1]], dx, dy)];
    };
    const twice = p => p.concat(p);
    // 96 points round an outline, from its top left, the same way round
    const resample = poly => {
      const pts = poly.slice();
      let area = 0;
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; });
      if (area < 0) pts.reverse();
      let s = 0;
      pts.forEach((p, i) => { if (p[1] < pts[s][1] - .5 || (Math.abs(p[1] - pts[s][1]) <= .5 && p[0] < pts[s][0])) s = i; });
      const ring = pts.slice(s).concat(pts.slice(0, s));
      const segs = ring.map((a, i) => { const b = ring[(i + 1) % ring.length]; return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
      const total = segs.reduce((t, g) => t + g.len, 0), out = [];
      let si = 0, acc = 0;
      for (let i = 0; i < N; i++) {
        const d = total * i / N;
        while (si < segs.length - 1 && acc + segs[si].len < d) { acc += segs[si].len; si++; }
        const g = segs[si], t = g.len ? (d - acc) / g.len : 0;
        out.push([lerp(g.a[0], g.b[0], t), lerp(g.a[1], g.b[1], t)]);
      }
      return out;
    };
    const comps = [twice(halves(262, 16, 84)), pinwheel(276, 12), twice(updown(390, 185, 715, 18)), twice(trend(560, 520, 240, 18, 56))].map(pieces => {
      const rs = pieces.map(resample), xs = rs.flat().map(p => p[0]), ys = rs.flat().map(p => p[1]);
      return { pieces: rs, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    });
    const square = resample([[CX - SQ / 2, CY - SQ / 2], [CX + SQ / 2, CY - SQ / 2], [CX + SQ / 2, CY + SQ / 2], [CX - SQ / 2, CY + SQ / 2]]);
    const toD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
    const bloom = (k, s) => {
      const to = comps[k], k0 = SQ / Math.max(to.w, to.h), kk = k0 + (1 - k0) * out3(s), b = 1 - smooth(0, .3, s);
      return to.pieces.map(pc => pc.map((p, i) => [lerp(CX + (p[0] - CX) * kk, square[i][0], b), lerp(CY + (p[1] - CY) * kk, square[i][1], b)]));
    };
    const draw = (paths, pieces) => paths.forEach((p, j) => p.setAttribute('d', toD(pieces[j])));
    const run = (dur, f) => {
      const start = performance.now();
      let id = 0;
      const step = t => { const s = clamp((t - start) / dur, 0, 1); f(s); if (s < 1) id = requestAnimationFrame(step); };
      id = requestAnimationFrame(step);
      return () => cancelAnimationFrame(id);
    };
    return { bloom, draw, run };
  })();
  const comps = (el, wait) => $$('.bp-comp', el).forEach(svg => {
    const k = +svg.dataset.comp || 0, paths = $$('path', svg);
    shapes.draw(paths, shapes.bloom(k, reduced ? 1 : 0));
    if (reduced) return;
    setTimeout(() => { svg._stop = shapes.run(1800, s => shapes.draw(paths, shapes.bloom(k, s))); }, wait);
    // pointed at, the gold takes a breath, as the store's windows do
    svg.closest('[data-bp-tilt], .bp-stay__stage, .bp-guide__art')?.addEventListener('pointerenter', () => {
      if (svg._stop) svg._stop();
      svg._stop = shapes.run(1200, s => shapes.draw(paths, shapes.bloom(k, .66 + .34 * s)));
    });
  });

  /* ------------------------------------------------------------ the pointer */
  const lean = el => {
    if (!fine || reduced) return;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', (((e.clientX - r.left) / r.width) - .5).toFixed(3));
      el.style.setProperty('--ly', (((e.clientY - r.top) / r.height) - .5).toFixed(3));
    }, { passive: true });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--lx', 0); el.style.setProperty('--ly', 0); });
    $$('[data-bp-tilt]', el).forEach(t => {
      t.addEventListener('pointermove', e => {
        const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        t.style.setProperty('--rx', (x * 9).toFixed(2) + 'deg');
        t.style.setProperty('--ry', (-y * 9).toFixed(2) + 'deg');
      }, { passive: true });
      t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    });
    const stage = $('[data-bp-stage]', el);
    if (stage) el.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--px', (e.clientX - r.left).toFixed(0) + 'px');
      stage.style.setProperty('--py', (e.clientY - r.top).toFixed(0) + 'px');
    }, { passive: true });
    $$('[data-bp-magnet]', el).forEach(m => {
      m.addEventListener('pointermove', e => {
        const r = m.getBoundingClientRect();
        m.style.setProperty('--gx', ((e.clientX - r.left - r.width / 2) * .16).toFixed(1) + 'px');
        m.style.setProperty('--gy', ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + 'px');
      }, { passive: true });
      m.addEventListener('pointerleave', () => { m.style.setProperty('--gx', '0px'); m.style.setProperty('--gy', '0px'); });
    });
  };

  // a swipe down, on a touch screen, sends it away
  const swipe = (el, part, from) => {
    part.setAttribute('data-bp-swipe', '');
    let y0 = null, dy = 0;
    part.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || e.target.closest('input, textarea, a, button')) return;
      if (from && e.clientY - part.getBoundingClientRect().top > from) return;   // the dialog: from its top only
      y0 = e.clientY; dy = 0;
      part.classList.add('is-swiping');
    });
    addEventListener('pointermove', e => {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      part.style.setProperty('--sy', dy + 'px');
    }, { passive: true });
    const end = () => {
      if (y0 === null) return;
      y0 = null;
      part.classList.remove('is-swiping');
      part.style.setProperty('--sy', '0px');
      if (dy > 70) close('swipe');
    };
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  };

  /* ----------------------------------------------------------- the moments */
  // words that arrive one after another, once the moment has opened
  const RISE = {
    'first-session': ['.bp-seed__words > *', .62],
    'before-you-go': ['.bp-stay__top, .bp-stay__ask > *, .bp-or', .7],
    'next-note': ['.bp-note > .bp-kicker, .bp-note > .bp-title, .bp-note > .bp-line, .bp-note > .bp-acts', .5],
    'store-guide': ['.bp-guide__words, .bp-guide .bp-acts', .75],
  };
  let open = null;

  // what the moment knows of the visitor: the pieces read, the piece looked at
  const tailor = (id, el) => {
    const pick = more => $$('[data-v]', el).forEach(s => { s.hidden = (s.dataset.v === 'more') !== more; });
    if (id === 'next-note') {
      const n = Object.keys(mem.read).length;
      pick(n >= 2);
      if (n < 2) el.setAttribute('data-first', '');
      $$('[data-bp-count]', el).forEach(c => {
        if (reduced || n < 2) { c.textContent = n; return; }
        const t1 = performance.now() + 700;
        const step = t => { const s = clamp(1 - (t1 - t) / 900, 0, 1); c.textContent = Math.round(n * (1 - (1 - s) ** 3)); if (s < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }
    if (id === 'store-guide') {
      const v = mem.viewed, more = !!(v && v.name && now() - v.at < DAY);
      pick(more);
      const slot = $('[data-bp-piece]', el);
      if (more && slot) {
        const text = slot.dataset.bpPiece.replace('%s', v.name), last = text.slice(-1);
        slot.textContent = /[.?!]/.test(last) ? text.slice(0, -1) : text;
        if (/[.?!]/.test(last)) { const stop = doc.createElement('span'); stop.className = 'bp-stop'; stop.textContent = last; slot.appendChild(stop); }
      }
    }
  };

  const show = id => {
    const tpl = doc.getElementById('bp-' + id);
    if (!tpl || open) return;
    const el = tpl.content.firstElementChild.cloneNode(true);
    tailor(id, el);
    const [sel, base] = RISE[id];
    $$(sel, el).forEach((n, i) => { n.setAttribute('data-rise', ''); n.style.setProperty('--d', (base + i * .07).toFixed(2)); });
    doc.body.appendChild(el);
    const modal = el.classList.contains('bp-stay');
    open = { id, el, modal, back: doc.activeElement, at: now() };
    shownHere = true;
    why(id, 'shown');
    // remembered at once: a reload a minute later does not bring it back
    const p = mem.pops[id] = mem.pops[id] || {};
    p.shown = now();
    p.n = (p.n || 0) + 1;
    mem.last = now();
    mem.visit.shown++;
    save();
    tell(id, 'shown');

    void el.offsetWidth;
    el.classList.add('is-in');
    comps(el, modal ? 650 : 520);
    lean(el);
    const part = $('.bp-seed__in, .bp-stay__box, .bp-guide__in', el) || el;
    if (!fine) swipe(el, part, modal ? 64 : 0);
    if (modal) {
      root.classList.add('bp-lock');
      if (window.B3 && B3.glide) B3.glide.lock(true);
      setTimeout(() => { const box = $('.bp-stay__box', el); if (box) box.focus({ preventScroll: true }); }, 120);
      form(el, id);
    }
  };

  const close = how => {
    if (!open) return;
    const { id, el, modal, back } = open;
    open = null;
    if (how !== 'go' && how !== 'sent') {
      (mem.pops[id] = mem.pops[id] || {}).closed = now();
      save();
      tell(id, 'close');
    }
    el.classList.remove('is-in');
    el.classList.add('is-out');
    if (modal) {
      root.classList.remove('bp-lock');
      if (window.B3 && B3.glide) B3.glide.lock(false);
      if (back && back.focus && doc.contains(back)) back.focus({ preventScroll: true });
    }
    setTimeout(() => el.remove(), reduced ? 0 : 800);
  };

  // taken up: the button went to the booking page, or a request was sent
  const took = (id, how) => {
    mem.done = now();
    (mem.pops[id] = mem.pops[id] || {}).done = now();
    save();
    if (how === 'go') tell(id, 'go');
  };

  doc.addEventListener('click', e => {
    if (!open || !open.el.contains(e.target)) return;
    const go = e.target.closest('[data-bp-go]');
    if (go) { took(open.id, 'go'); return; }                // the link carries on to the booking page
    const x = e.target.closest('[data-bp-close]');
    if (x) {
      if (x.tagName !== 'A') e.preventDefault();             // "Compare the courses" still goes there
      close(open.modal && $('[data-bp-done]', open.el) && !$('[data-bp-done]', open.el).hidden ? 'sent' : 'x');
    }
  });
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); close('esc'); return; }
    if (e.key !== 'Tab' || !open.modal) return;
    // in the dialog, the focus goes round
    const box = $('.bp-stay__box', open.el);
    const f = $$('a[href], button:not([disabled]), input:not([tabindex="-1"])', box).filter(n => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (doc.activeElement === first || doc.activeElement === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ----------------------------------------------- the request, before you go */
  const valid = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || (/^\+?[\d\s().-]{7,24}$/.test(v) && (v.match(/\d/g) || []).length >= 7);
  const form = (el, id) => {
    const f = $('[data-bp-form]', el);
    if (!f) return;
    const state = $('[data-bp-state]', f), send = $('button[type="submit"]', f), reach = f.elements.reach;
    reach.addEventListener('input', () => { reach.removeAttribute('aria-invalid'); state.textContent = ''; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = reach.value.trim();
      if (!valid(v)) { reach.setAttribute('aria-invalid', 'true'); state.textContent = W.reach || ''; reach.focus(); return; }
      if (C.preview) { done(el, f.elements.name.value); return; }
      send.disabled = true;
      state.textContent = W.sending || '';
      fetch(C.request, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error', headers: H,
        body: JSON.stringify({ name: f.elements.name.value.trim(), reach: v, website: f.elements.website.value, ms: now() - (open ? open.at : 0), moment: id, page: location.pathname }),
      }).then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
        if (!ok || !j.ok) throw new Error(j.message || '');
        took(id, 'sent');
        done(el, j.name || '');
      }).catch(err => {
        send.disabled = false;
        state.textContent = (err && err.message) || W.failed || '';
      });
    });
  };
  const done = (el, name) => {
    const ask = $('[data-bp-ask]', el), fin = $('[data-bp-done]', el);
    if (name) $('[data-bp-name]', fin).textContent = ', ' + name.trim().split(/\s+/)[0];
    ask.hidden = true;
    fin.hidden = false;
    $$('.bp-done > *', el).forEach((n, i) => { n.setAttribute('data-rise', ''); n.style.setProperty('--d', (i * .07).toFixed(2)); });
    fin.focus({ preventScroll: true });
  };

  /* ------------------------------------------------------------ the signals */
  const sig = { active: 0, depth: 0, screens: 0, read: 0, opens: 0, buying: false };
  // what is being read: a post's or a note's text, else the page's main (the manual)
  const article = $('.ar__body') || $('article.ar') || $('main') || null;
  const measure = () => {
    const h = root.scrollHeight - innerHeight;
    sig.depth = Math.max(sig.depth, h > 0 ? scrollY / h : 1);
    sig.screens = Math.max(sig.screens, scrollY / innerHeight);
    if (article) {
      const r = article.getBoundingClientRect();
      sig.read = Math.max(sig.read, clamp((innerHeight * .6 - r.top) / r.height, 0, 1));
    }
  };
  // a piece of the journal read: remembered, for the note's count, whether or not the note shows
  const noteRead = () => {
    if (C.kind !== 'journal' || !C.path || mem.read[C.path] || sig.read < .6) return;
    mem.read[C.path] = now();
    save();
  };
  // the store: a piece looked at closely, and its name; Purchase pressed
  if (C.kind === 'store') doc.addEventListener('click', e => {
    const o = e.target.closest('[data-open], [data-step]');
    if (o) {
      sig.opens++;
      setTimeout(() => {
        const name = ($('#sd-t') && $('#sd-t').textContent) || (o.closest('[data-name]') && o.closest('[data-name]').dataset.name) || '';
        if (name) { mem.viewed = { name: name.slice(0, 80), at: now() }; save(); }
      }, 50);
    }
    if (e.target.closest('[data-buy]')) sig.buying = true;
  });

  // leaving: the pointer heads for the tabs; on a phone, a quick scroll back up after reading
  const leave = () => {
    const p = C.pops.find(x => x.id === 'before-you-go');
    if (!p || open) return;
    if (busy()) { why(p.id, 'left, while a panel was open or a field in use'); return; }
    if (!can(p.id)) return;
    if (now() - mem.visit.at < (p.after || 0) * SEC && sig.active < (p.after || 0) * SEC) { why(p.id, 'left before ' + (p.after || 0) + ' s on the site'); return; }
    show(p.id);
  };
  if (fine) {
    // Heading for the tabs: the pointer leaves the page at its top, or near
    // it while moving up. A quick hand leaves from well below the edge, so the
    // edge alone is not enough; the last moves say which way it was going.
    let py = 1e4, vy = 0, pt = 0;
    addEventListener('mousemove', e => {
      const t = performance.now();
      if (pt && t - pt < 250) vy = (e.clientY - py) / (t - pt);
      py = e.clientY;
      pt = t;
    }, { passive: true });
    const upAndOut = e => e.clientY <= 60 || (py < 200 && vy < -.05);
    doc.addEventListener('mouseout', e => { if (!e.relatedTarget && upAndOut(e)) leave(); });
    root.addEventListener('mouseleave', e => { if (upAndOut(e)) leave(); });
  } else {
    // on a phone: a quick scroll back up after reading, or all the way back
    // to the top (for the menu, or to leave)
    const seen = [];
    addEventListener('scroll', () => {
      const y = scrollY, t = performance.now();
      seen.push([t, y]);
      while (seen.length && t - seen[0][0] > 900) seen.shift();
      const peak = Math.max(...seen.map(v => v[1]));
      if (sig.screens >= 2 && peak - y > innerHeight * .4) { seen.length = 0; leave(); }
      else if (sig.screens >= 3 && y < innerHeight * .5) leave();
    }, { passive: true });
  }

  // when each moment is due
  const due = {
    'first-session': p => sig.active >= (p.delay || 0) * SEC && (sig.depth * 100 >= (p.scroll || 0) || sig.screens >= (p.screens || 2)),
    'next-note': p => sig.active >= 8 * SEC && sig.read * 100 >= (p.scroll || 0),
    'store-guide': p => !sig.buying && (sig.opens >= (p.opens || 2) || sig.active >= (p.delay || 40) * SEC),
  };

  if (C.preview) { setTimeout(() => show(C.preview), 700); return; }

  let last = performance.now();
  const tick = () => {
    const t = performance.now(), dt = t - last;
    last = t;
    if (doc.visibilityState === 'visible') sig.active += Math.min(dt, 1000);
    measure();
    noteRead();
    if (open || sig.active < 6 * SEC) return;
    for (const p of C.pops) {
      if (!due[p.id]) continue;
      if (!can(p.id)) { why(p.id, 'not on this visit (already shown, closed or taken up)'); continue; }
      if (!due[p.id](p)) { why(p.id, wait(p)); continue; }
      if (busy()) { why(p.id, 'due, waiting while a panel is open or a field in use'); return; }
      show(p.id);
      return;
    }
  };
  // what a moment still waits for, in words, for an administrator
  const wait = p => ({
    'first-session': () => 'waits for ' + p.delay + ' s on the page and ' + p.scroll + '% read or ' + (p.screens || 2) + ' screens scrolled',
    'next-note': () => 'waits for ' + p.scroll + '% of the piece read',
    'store-guide': () => 'waits for ' + (p.opens || 2) + ' pieces looked at, or ' + p.delay + ' s in the store',
  })[p.id]();
  if (C.pops.some(p => p.id === 'before-you-go')) why('before-you-go', 'comes when the pointer heads for the tabs' + (fine ? '' : ' (on a touch screen: a quick scroll back up)') + ', after ' + C.pops.find(p => p.id === 'before-you-go').after + ' s on the site');
  setInterval(tick, 400);
})();
