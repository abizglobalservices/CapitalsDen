/* ======================================================================
   The service pages' own behaviour, on top of site.js (window.B3):
   the opening panel, headlines that arrive line by line, pictures that
   open upward, chapters beside a held picture, the running line of the
   method, quotations, questions, the photograph bands, the figures and
   the door to the next service.
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, clamp, lerp, easeOut, easeInOut, smooth, damp, part, pageTop, reduced, reveal, hd } = B3;
  const out3 = t => 1 - (1 - t) ** 3;                            // a soft landing, without expo's snap
  const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);     // no jolt as it leaves or lands

  // Scroll-linked pictures follow the scroll rather than sit on it: each
  // keeps its own copy of the position and eases toward the real one, so
  // it carries on a moment after the page stops and settles. A jump (a
  // link, a resize) is taken at once.
  const follow = (cur, to, dt, jump) => {
    if (reduced || cur == null || Math.abs(to - cur) > jump) return to;
    const v = lerp(cur, to, damp(dt, 5.5));
    return Math.abs(to - v) < jump * .0002 ? to : v;
  };

  /* ====================================================================
     Headlines that arrive line by line. The words are laid out, the
     script reads where each line breaks and wraps every line in a mask;
     it does it again when a resize moves the breaks.
     ==================================================================== */
  function splitLines(el) {
    if (el.dataset.src == null) {
      el.dataset.src = el.innerHTML;
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    } else el.innerHTML = el.dataset.src;
    const words = [];
    (function walk(node, em) {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const bit of child.textContent.split(/(\s+)/)) {
            if (!bit) continue;
            if (/^\s+$/.test(bit)) { frag.appendChild(document.createTextNode(' ')); continue; }
            const w = document.createElement('span');
            w.textContent = bit;
            w.dataset.em = em ? '1' : '';
            frag.appendChild(w);
            words.push(w);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          if (child.tagName === 'BR') { child.remove(); continue; }
          walk(child, em || child.tagName === 'EM');
        }
      }
    })(el, false);
    const lines = [];
    let top = null;
    for (const w of words) {
      const t = w.offsetTop;
      if (top === null || Math.abs(t - top) > 3) { lines.push([]); top = t; }
      lines[lines.length - 1].push(w);
    }
    el.innerHTML = lines.map((ws, i) =>
      `<span class="ln" style="--l:${i}" aria-hidden="true"><span>${ws.map(w => (w.dataset.em ? `<em>${w.textContent}</em>` : w.textContent)).join(' ')}</span></span>`).join('');
    el.classList.add('is-split');
    return $$('.ln > span', el);
  }

  $$('[data-lines]').forEach(el => {
    splitLines(el);
    reveal(el);
    let w = el.offsetWidth;
    part({ measure() { if (el.offsetWidth !== w) { w = el.offsetWidth; splitLines(el); } } });
  });
  $$('.sv-next').forEach(reveal);

  // A curtained picture is clipped to nothing until it opens, and a clipped
  // box never counts as on screen; so watch its frame instead.
  const curtains = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    curtains.unobserve(e.target);
    e.target._curtain.classList.add('is-in');
  }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  $$('[data-curtain]').forEach(el => {
    const frame = el.parentElement;
    frame._curtain = el;
    curtains.observe(frame);
  });

  /* ====================================================================
     The gold compositions, as on the homepage's offer panels (in the
     1440 x 900 frame, four pieces each, resampled to 96 points so any
     one can fold into the square and open out of it). Each is one simple
     whole, cut and set apart: a disc in halves, a disc in quarters
     turning, a slanted block in two triangles, a block cut on a rise.
     ==================================================================== */
  const N = 96, CX = 720, CY = 450, SQ = 129, PI = Math.PI;
  const arcPts = (cx, cy, r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
  const nudge = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  // Live Mentoring: a disc cut down the middle, the halves g apart and the right one d higher
  const halves = (r, g, d) => [arcPts(CX - g / 2, CY + d / 2, r, PI / 2, PI * 1.5), arcPts(CX + g / 2, CY - d / 2, r, -PI / 2, PI / 2)];
  // Capital Consulting: four quarter discs, g apart, each a quarter turn on from the last
  const pinwheel = (r, g) => {
    const h = g / 2, quarter = (x, y, a) => [[x, y], ...arcPts(x, y, r, a, a + PI / 2)];
    return [quarter(CX - h, CY - h - r, PI / 2), quarter(CX + h + r, CY - h, PI), quarter(CX + h, CY + h + r, PI * 1.5), quarter(CX - h - r, CY + h, 0)];
  };
  // Young Traders: a triangle up beside a triangle down, each b across from y0 to
  // y1, g apart across the slope they share
  const updown = (b, y0, y1, g) => {
    const gx = g * Math.hypot(b / 2, y1 - y0) / (y1 - y0), x0 = CX - (b * 1.5 + gx) / 2;
    return [[[x0, y1], [x0 + b, y1], [x0 + b / 2, y0]], [[x0 + b / 2 + gx, y0], [x0 + b * 1.5 + gx, y0], [x0 + b + gx, y1]]];
  };
  // Desk Tools: a w x h block cut by a line rising across it, the halves g apart
  // and slid o along the cut
  const trend = (w, h, rise, g, o) => {
    const x0 = CX - w / 2, x1 = CX + w / 2, y0 = CY - h / 2, y1 = CY + h / 2;
    const a = [x0, CY + rise / 2], b = [x1, CY - rise / 2], len = Math.hypot(w, rise), ux = w / len, uy = -rise / len;
    const dx = -uy * g / 2 + ux * o / 2, dy = ux * g / 2 + uy * o / 2;      // half the gap across the cut, half the slide along it
    return [nudge([[x0, y0], [x1, y0], b, a], -dx, -dy), nudge([a, b, [x1, y1], [x0, y1]], dx, dy)];
  };
  const twice = pieces => pieces.concat(pieces);
  // 96 points evenly round the outline, from its top left and always the same
  // way round; a sharp corner takes the point nearest it, so it stays sharp.
  function resample(poly) {
    const pts = poly.slice();
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (area < 0) pts.reverse();
    let s = 0;
    pts.forEach((p, i) => { if (p[1] < pts[s][1] - .5 || (Math.abs(p[1] - pts[s][1]) <= .5 && p[0] < pts[s][0])) s = i; });
    const ring = pts.slice(s).concat(pts.slice(0, s));
    const segs = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    });
    const total = segs.reduce((t, g) => t + g.len, 0);
    const out = [];
    let si = 0, acc = 0;
    for (let i = 0; i < N; i++) {
      const d = total * i / N;
      while (si < segs.length - 1 && acc + segs[si].len < d) { acc += segs[si].len; si++; }
      const g = segs[si], t = g.len ? (d - acc) / g.len : 0;
      out.push([lerp(g.a[0], g.b[0], t), lerp(g.a[1], g.b[1], t)]);
    }
    let at = 0;
    segs.forEach((w, i) => {
      const u = segs[(i + segs.length - 1) % segs.length];
      const ax = u.b[0] - u.a[0], ay = u.b[1] - u.a[1], bx = w.b[0] - w.a[0], by = w.b[1] - w.a[1];
      if (u.len && w.len && Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) > .2) out[Math.round(at / total * N) % N] = w.a.slice();
      at += w.len;
    });
    return out;
  }
  const comps = [
    twice(halves(262, 16, 84)),
    pinwheel(276, 12),
    twice(updown(390, 185, 715, 18)),
    twice(trend(560, 520, 240, 18, 56)),
  ].map(pieces => {
    const rs = pieces.map(resample);
    const xs = rs.flat().map(p => p[0]), ys = rs.flat().map(p => p[1]);
    return { pieces: rs, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  });
  const square = resample([[CX - SQ / 2, CY - SQ / 2], [CX + SQ / 2, CY - SQ / 2], [CX + SQ / 2, CY + SQ / 2], [CX - SQ / 2, CY + SQ / 2]]);
  const toD = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';

  // The square opening out into composition k (s 0 to 1), and the
  // composition folding back into it: the homepage's morph, in halves.
  const bloom = (k, s) => {
    const to = comps[k], k0 = SQ / Math.max(to.w, to.h);
    const kk = k0 + (1 - k0) * out3(s), b = 1 - smooth(0, .3, s);
    return to.pieces.map(pc => pc.map((p, i) => [lerp(CX + (p[0] - CX) * kk, square[i][0], b), lerp(CY + (p[1] - CY) * kk, square[i][1], b)]));
  };
  const fold = (k, s) => {
    const from = comps[k];
    const kx = 1 - (1 - SQ / from.w) * s * s;
    const ky = 1 - (1 - SQ / from.h) * (1 - (1 - s) * (1 - s));
    const b = smooth(.7, 1, s);
    return from.pieces.map(pc => pc.map((p, i) => [lerp(CX + (p[0] - CX) * kx, square[i][0], b), lerp(CY + (p[1] - CY) * ky, square[i][1], b)]));
  };

  // On a portrait screen, frame just the composition, so it fills the width.
  function frameShapes(svg) {
    const narrow = B3.vw / B3.vh < 1;
    svg.setAttribute('viewBox', narrow ? '380 120 680 680' : '0 0 1440 900');
    svg.setAttribute('preserveAspectRatio', narrow ? 'xMidYMid meet' : 'xMidYMid slice');
  }
  // A two-line title is the reference's width, or its longer line plus a
  // column, so the second line always sits a step to the right.
  function titleWidth(t) {
    const w = Math.max(...$$('.ln > span', t).map(s => {
      s.style.display = 'inline-block';
      const r = s.getBoundingClientRect().width;
      s.style.display = '';
      return r;
    }));
    t.style.setProperty('--tw', Math.min(B3.vw * .94, Math.max(B3.u * 10.15, w + B3.u)).toFixed(1) + 'px');
  }

  /* ====================================================================
     The opening panel. In screens scrolled into the section:
       on arrival     the gold square opens out into the composition
       .08  - .88     the panel's words and plant ride up and away, and
                      the composition folds back into the square
       .92  - 1.9     the square opens into a window, gold giving way to
                      the photograph, full bleed
       1.45 - 2.05    the window's sentence rises in, line by line
     ==================================================================== */
  const hero = $('.sv-hero');
  if (hero) {
    const k = +hero.dataset.comp || 0;
    const pin = $('.sv-hero__pin', hero);
    const svg = $('.sv-hero__shapes', hero), paths = $$('path', svg);
    const title = $('.sv-hero__title', hero), plant = $('.sv-hero__plant', hero);
    const quiet = $$('.sv-hero__text, .sv-hero__facts, .sv-hero__index, .sv-hero__cue', hero);
    const win = $('.sv-hero__window', hero), photo = $('.sv-hero__photo', hero), gold = $('.sv-hero__accent', hero);
    const say = $('.sv-hero__say', hero), meta = $('.sv-hero__meta', hero);
    let sayLines = splitLines(say);
    let sayW = say.offsetWidth;
    part({
      top: 0, h: 0, sq: null, intro: 0, key: '', drift: -1, open: -1, force: null, ss: null,
      measure() {
        this.top = pageTop(hero);
        this.h = hero.offsetHeight;
        frameShapes(svg);
        titleWidth(title);
        if (say.offsetWidth !== sayW) { sayW = say.offsetWidth; sayLines = splitLines(say); }
        // where the square sits on the pinned screen
        const m = svg.getScreenCTM(), pr = pin.getBoundingClientRect();
        if (m) {
          const x = m.a * (CX - SQ / 2) + m.e - pr.left, y = m.d * (CY - SQ / 2) + m.f - pr.top;
          this.sq = { x, y, s: m.a * SQ };
        }
        this.key = ''; this.drift = -1; this.open = -1;
      },
      frame(y, dt) {
        const vh = B3.vh, vw = B3.vw;
        if (y > this.top + this.h) { this.ss = null; if (this.force) { this.force = null; hd.force = null; } return; }
        const s = this.ss = follow(this.ss, clamp((y - this.top) / vh, 0, (this.h - vh) / vh), dt, 1.5);
        if (B3.root.classList.contains('is-ready')) this.intro = reduced ? 1 : Math.min(1, this.intro + dt / 2000);
        let f = reduced ? (s < .9 ? 0 : 1) : clamp((s - .08) / .8, 0, 1);
        const o = reduced ? (s < 1 ? 0 : 1) : clamp((s - .92) / .98, 0, 1);
        if (f > 0) this.intro = 1;

        // the composition
        if (o < 1) {
          const key = f > 0 ? 'f' + f.toFixed(4) : 'b' + this.intro.toFixed(4);
          if (key !== this.key) {
            this.key = key;
            const pts = f > 0 ? fold(k, smoother(f)) : bloom(k, this.intro);
            pts.forEach((p, j) => paths[j].setAttribute('d', toD(p)));
          }
        }
        svg.style.visibility = o > .02 ? 'hidden' : '';

        // the panel rides up and away as it folds
        if (f !== this.drift) {
          this.drift = f;
          if (f > 0) {
            title.style.translate = `0 ${(-f * .3 * vh).toFixed(1)}px`;
            title.style.opacity = (1 - smooth(0, .6, f)).toFixed(3);
            plant.style.translate = `0 ${(-f * .2 * vh).toFixed(1)}px`;
            plant.style.opacity = (1 - smooth(.15, .95, f)).toFixed(3);
            quiet.forEach(q => { q.style.opacity = (1 - smooth(0, .35, f)).toFixed(3); });
          } else {
            title.style.translate = title.style.opacity = plant.style.translate = plant.style.opacity = '';
            quiet.forEach(q => { q.style.opacity = ''; });
          }
        }

        // the window
        if (o !== this.open && this.sq) {
          this.open = o;
          if (o <= 0) win.style.visibility = 'hidden';
          else {
            win.style.visibility = 'visible';
            const e = smoother(o), q = this.sq;
            const t = lerp(q.y, 0, e), l = lerp(q.x, 0, e), r = lerp(vw - q.x - q.s, 0, e), b = lerp(vh - q.y - q.s, 0, e);
            win.style.clipPath = `inset(${t.toFixed(2)}px ${r.toFixed(2)}px ${b.toFixed(2)}px ${l.toFixed(2)}px)`;
            gold.style.opacity = (1 - smooth(.05, .5, o)).toFixed(3);
            photo.style.transform = `scale(${(1.2 - .2 * out3(o)).toFixed(4)})`;
          }
        }
        const sp = reduced ? (o >= 1 ? 1 : 0) : clamp((s - 1.45) / .6, 0, 1);
        sayLines.forEach((ln, i) => {
          const t = clamp(sp * 1.4 - i * .2, 0, 1);
          ln.style.transform = t >= 1 ? 'none' : `translateY(${((1 - out3(t)) * 108).toFixed(2)}%)`;
        });
        if (meta) meta.style.opacity = smooth(.5, 1, sp).toFixed(3);

        // over the open window the header's type turns light
        const force = o > .55 ? 'light' : null;
        if (force !== this.force) { this.force = force; hd.force = force; }
      },
    });
  }

  /* ====================================================================
     Chapters: the picture beside the words wipes up to the next as each
     chapter nears the middle of the screen; a gold rail keeps count.
     ==================================================================== */
  $$('.sv-ch').forEach(ch => {
    const imgs = $$('.sv-ch__img', ch), steps = $$('.sv-ch__step', ch);
    const count = $('.sv-ch__count b', ch), rail = $('.sv-ch__rail i', ch);
    part({
      spots: [], from: 0, to: 0, on: -1, last: '', m: null,
      measure() {
        this.spots = steps.map(s => ({ top: pageTop(s), h: s.offsetHeight }));
        this.from = this.spots[0].top;
        const e = this.spots[this.spots.length - 1];
        this.to = e.top + e.h;
        this.last = '';
      },
      frame(y, dt) {
        if (B3.mobile) return;
        const vh = B3.vh;
        if (y + vh < this.from - vh * .5 || y > this.to + vh * .5) { this.m = null; return; }
        const mid = this.m = follow(this.m, y + vh * .5, dt, vh * 1.5);
        let on = 0;
        // each picture wipes up over most of a screen, starting a little
        // before its chapter reaches the middle
        const ts = this.spots.map((c, i) => {
          if (mid >= c.top + c.h * .2) on = i;
          return reduced ? (mid >= c.top ? 1 : 0) : clamp((mid - c.top + vh * .35) / (vh * .8), 0, 1);
        });
        const key = ts.map(t => t.toFixed(4)).join();
        if (key !== this.last) {
          this.last = key;
          ts.forEach((t, i) => {
            if (i === 0) return;
            const e = smoother(t);
            imgs[i].style.clipPath = e >= 1 ? 'none' : `inset(${((1 - e) * 100).toFixed(3)}% 0 0 0)`;
            imgs[i].style.transform = `scale(${(1.1 - .1 * out3(t)).toFixed(4)})`;
          });
        }
        if (on !== this.on) {
          this.on = on;
          steps.forEach((s, i) => s.classList.toggle('is-on', i === on));
          if (count) count.textContent = String(on + 1).padStart(2, '0');
        }
        if (rail) rail.style.transform = `scaleY(${clamp((mid - this.from) / (this.to - this.from), 0, 1).toFixed(4)})`;
      },
    });
  });

  /* ====================================================================
     The running line: drifts on its own, and the scroll pushes it.
     ==================================================================== */
  $$('.sv-ticker').forEach(tk => {
    const track = $('.sv-ticker__track', tk);
    const one = track.innerHTML;
    part({
      x: 0, v: 0, w: 1, top: 0, h: 0, lastY: null,
      measure() {
        track.innerHTML = one;
        this.w = track.scrollWidth || 1;
        const copies = Math.max(2, Math.ceil((B3.vw * 2) / this.w) + 1);
        track.innerHTML = one.repeat(copies);
        [...track.children].forEach((c, i) => { if (i >= track.children.length / copies) c.setAttribute('aria-hidden', 'true'); });
        this.top = pageTop(tk); this.h = tk.offsetHeight;
      },
      frame(y, dt) {
        const dy = this.lastY == null ? 0 : y - this.lastY;
        this.lastY = y;
        if (reduced || y + B3.vh < this.top || y > this.top + this.h) return;
        this.v = lerp(this.v, dy, damp(dt, 5));
        const dir = tk.dataset.dir === 'right' ? 1 : -1;
        this.x += dir * (dt * .028 + Math.abs(this.v) * .55);
        if (this.x < -this.w) this.x += this.w;
        if (this.x > 0) this.x -= this.w;
        track.style.transform = `translate3d(${this.x.toFixed(2)}px,0,0)`;
      },
    });
  });

  /* ====================================================================
     Quotations: one at a time, the words arriving; on their own every
     nine seconds while the band is on screen and not being read closely.
     ==================================================================== */
  $$('.sv-quotes').forEach(qs => {
    const items = $$('.sv-quote', qs), count = $('.sv-quotes__count', qs), stage = $('.sv-quotes__stage', qs);
    items.forEach(it => {
      const t = $('.sv-quote__text', it);
      t.setAttribute('aria-label', t.textContent.trim());
      let i = 0;
      t.innerHTML = t.textContent.trim().split(/\s+/).map(w => `<span class="qw" aria-hidden="true" style="--i:${i++}">${w}</span>`).join(' ');
    });
    let on = -1, timer = 0, seen = false, hover = false, visible = false;
    const pad = n => String(n).padStart(2, '0');
    function show(n) {
      n = (n + items.length) % items.length;
      if (n === on) return;
      if (on >= 0) {
        const old = items[on];
        old.classList.remove('is-on');
        old.classList.add('is-out');
        setTimeout(() => old.classList.remove('is-out'), 700);
      }
      on = n;
      items[on].classList.add('is-on');
      if (count) count.textContent = `${pad(on + 1)} / ${pad(items.length)}`;
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (reduced || items.length < 2) return;
      timer = setTimeout(() => { if (visible && !hover && !document.hidden) show(on + 1); else schedule(); }, 9000);
    }
    const prev = $('[data-prev]', qs), next = $('[data-next]', qs);
    if (prev) prev.addEventListener('click', () => show(on - 1));
    if (next) next.addEventListener('click', () => show(on + 1));
    qs.addEventListener('pointerenter', () => { hover = true; });
    qs.addEventListener('pointerleave', () => { hover = false; });
    new IntersectionObserver(es => {
      visible = es.some(e => e.isIntersecting);
      if (visible && !seen) { seen = true; show(0); }
    }, { threshold: .3 }).observe(qs);
    part({ measure() { stage.style.minHeight = Math.max(...items.map(it => it.offsetHeight)) + 'px'; } });
  });

  /* ====================================================================
     Questions: each answer opens and closes in place.
     ==================================================================== */
  $$('.sv-faq__item').forEach(d => {
    const sum = $('summary', d), body = $('.sv-faq__a', d);
    let anim = null;
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (anim) anim.cancel();
      const opening = !d.classList.contains('is-open');
      d.classList.toggle('is-open', opening);
      if (reduced) { d.open = opening; B3.remeasure(); return; }
      if (opening) d.open = true;
      const h = body.scrollHeight;
      anim = body.animate(opening ? [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }] : [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: opening ? 750 : 550, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      anim.onfinish = () => { anim = null; if (!opening) d.open = false; B3.remeasure(); };
    });
  });

  /* ====================================================================
     Pictures that move a little against the scroll.
     ==================================================================== */
  $$('[data-parallax]').forEach(img => {
    const box = img.parentElement, amt = +img.dataset.parallax || .12;
    part({
      top: 0, h: 0, last: '', p: null,
      measure() { this.top = pageTop(box); this.h = box.offsetHeight; this.last = ''; },
      frame(y, dt) {
        const vh = B3.vh;
        if (reduced || y + vh < this.top || y > this.top + this.h) { this.p = null; return; }
        const p = this.p = follow(this.p, (y + vh - this.top) / (vh + this.h), dt, 1);
        const v = ((.5 - p) * amt * 2 * vh).toFixed(1);
        if (v !== this.last) { this.last = v; img.style.transform = `translate3d(0, ${v}px, 0)`; }
      },
    });
  });

  /* ====================================================================
     Figures that count up as they arrive.
     ==================================================================== */
  const counter = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    counter.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = pre + to + suf; return; }
    const t0 = performance.now(), dur = 2000;
    (function step(now) {
      const t = clamp((now - t0) / dur, 0, 1);
      el.textContent = pre + Math.round(to * easeOut(t)) + suf;
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => counter.observe(el));

  /* ====================================================================
     The door to the next service: its composition, whole.
     ==================================================================== */
  $$('.sv-next').forEach(nx => {
    const svg = $('.sv-next__shapes', nx), paths = $$('path', svg), title = $('.sv-next__title', nx);
    const k = +nx.dataset.comp || 0;
    comps[k].pieces.forEach((p, j) => paths[j].setAttribute('d', toD(p)));
    part({ measure() { frameShapes(svg); titleWidth(title); } });
  });

  /* ====================================================================
     Emblems: a small window on an offer panel's field,
       <span class="emb" data-emb="k"><svg>four paths, perhaps its plant</svg></span>
     waiting as the gold square and opening out of it on arrival. Used by
     the journal and the company pages; B3.emblems(root) sets up any added
     later.
     ==================================================================== */
  const draw = (paths, pieces) => paths.forEach((p, j) => p.setAttribute('d', toD(pieces[j])));
  // s from 0 to 1 over dur ms (the shapes ease themselves); returns a stop
  const run = (dur, f, done) => {
    const t0 = performance.now();
    let id = 0;
    const step = now => { const s = clamp((now - t0) / dur, 0, 1); f(s); if (s < 1) id = requestAnimationFrame(step); else if (done) done(); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  };
  const opens = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    opens.unobserve(e.target);
    const el = e.target, k = +el.dataset.emb, paths = $$('path', el);
    el.classList.add('is-in');
    run(1800, s => draw(paths, bloom(k, s)));
  }), { rootMargin: '0px 0px -6% 0px', threshold: .4 });
  const emblems = root => $$('.emb', root).forEach(el => {
    if (el._emb) return;
    el._emb = true;
    const k = +el.dataset.emb;
    draw($$('path', el), bloom(k, reduced ? 1 : 0));
    if (reduced) el.classList.add('is-in');
    else opens.observe(el);
  });
  emblems(document);

  // For the pages' own scripts.
  B3.splitLines = splitLines;
  B3.shapes = { comps, bloom, fold, toD, frameShapes, titleWidth, follow, out3, smoother, CX, CY, SQ, draw, run };
  B3.emblems = emblems;
})();
