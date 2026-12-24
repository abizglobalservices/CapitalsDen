/* ======================================================================
   The journal's behaviour, on top of site.js and services.js:
     plates         each draws itself in as it arrives
     the live plate the catalog's opening figure, turning through the notes
     filters        the catalog by kind and topic; the blog by topic,
                    writer and words, with a topic in the address
     the peek       the post's picture, following the pointer down the
                    archive
     the strip      the blog's latest pictures, drifting under its title
     the gold       the offer panels' compositions, opening out of the
                    gold square as they arrive; under the live plate,
                    folding back into it and opening as the next
     reading        minutes left, where you are in the piece, copy link
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, clamp, lerp, damp, part, pageTop, reduced, fine, glide } = B3;

  /* ------------------------------------------------------------- plates */
  // A plate is clipped to nothing until it arrives, and a clipped box never
  // counts as on screen; so its parent is watched instead.
  const plates = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    plates.unobserve(e.target);
    e.target._plate.classList.add('is-in');
  }), { rootMargin: '0px 0px -10% 0px', threshold: .1 });
  $$('[data-plate]').forEach(p => {
    if (p.closest('.fn-live')) return;
    p.parentElement._plate = p;
    plates.observe(p.parentElement);
  });

  /* ------------------------------------------------------------ the gold */
  // The emblems themselves open by services.js; the live plate and the
  // strip use its helpers.
  const S = B3.shapes, shape = S.draw, run = S.run, emblems = B3.emblems;

  /* ----------------------------------------------------- the live plate */
  const live = $('[data-live]');
  if (live) {
    const slides = $$('.fn-live__plate', live), items = $$('.fn-live__item', live), dots = $$('.fn-live__dots button', live);
    const HOLD = 5200;
    live.style.setProperty('--live-t', HOLD + 'ms');
    let on = -1, timer = 0, visible = true;
    // the gold under the plate: the note's composition, folding into the
    // square as the sheet lifts and opening into the next as it lands
    const gold = $$('.fn-live__accent path', live);
    let gk = -1, stop = null;
    shape(gold, S.bloom(0, reduced ? 1 : 0));
    const morph = k => {
      if (stop) stop();
      if (reduced) { shape(gold, S.bloom(k, 1)); gk = k; return; }
      const from = gk;
      gk = k;
      const open = () => { stop = run(1700, s => shape(gold, S.bloom(k, s))); };
      if (from < 0) open();
      else stop = run(800, s => shape(gold, S.fold(from, S.smoother(s))), open);
    };
    const show = i => {
      if (on >= 0) {
        const old = slides[on];
        old.classList.remove('is-on');
        setTimeout(() => $('.plate', old).classList.remove('is-in'), 900);   // ready to draw again next time
      }
      on = (i + slides.length) % slides.length;
      if (on % 4 !== gk || gk < 0) morph(on % 4);
      slides[on].classList.add('is-on');
      requestAnimationFrame(() => requestAnimationFrame(() => $('.plate', slides[on]).classList.add('is-in')));
      items.forEach((it, k) => it.classList.toggle('is-on', k === on));
      dots.forEach((d, k) => { d.classList.remove('is-on'); if (k === on) { void d.offsetWidth; d.classList.add('is-on'); } });
      clearTimeout(timer);
      if (!reduced) timer = setTimeout(() => { if (visible && !document.hidden) show(on + 1); else schedule(); }, HOLD);
    };
    const schedule = () => { clearTimeout(timer); timer = setTimeout(() => show(on + 1), 1200); };
    dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
    new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); }).observe(live);
    const start = () => show(0);
    if (B3.root.classList.contains('is-ready')) setTimeout(start, 700);
    else new MutationObserver((m, o) => { if (B3.root.classList.contains('is-ready')) { o.disconnect(); setTimeout(start, 700); } })
      .observe(B3.root, { attributes: true, attributeFilter: ['class'] });
  }

  // Cards that disappear and reappear move to their new places rather than
  // jump there: measured before, measured after, and played between.
  function flip(els, change) {
    const before = new Map(els.map(el => [el, el.getBoundingClientRect()]));
    change();
    if (reduced) return;
    els.forEach(el => {
      if (el.classList.contains('is-gone')) return;
      const a = before.get(el), b = el.getBoundingClientRect();
      if (!a || !a.width) { el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.16, 1, .3, 1)' }); return; }
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  }

  /* ----------------------------------------------------- the catalog */
  const cat = $('.fn-cat');
  if (cat) {
    const cards = $$('.fn-card', cat), out = $('[data-shown]', cat);
    let kind = 'all', topic = 'all';
    const apply = () => flip(cards, () => {
      let n = 0;
      cards.forEach(c => {
        const ok = (kind === 'all' || c.dataset.kind === kind) && (topic === 'all' || c.dataset.topic === topic);
        c.classList.toggle('is-gone', !ok);
        if (ok) { n++; const p = $('.plate', c); if (p) p.classList.add('is-in'); }
      });
      out.textContent = n;
      B3.remeasure();
    });
    $$('[data-kind]', cat).forEach(b => b.tagName === 'BUTTON' && b.addEventListener('click', () => {
      kind = b.dataset.kind;
      $$('button[data-kind]', cat).forEach(x => x.classList.toggle('is-on', x === b));
      apply();
    }));
    $$('button[data-topic]', cat).forEach(b => b.addEventListener('click', () => {
      topic = b.dataset.topic;
      $$('button[data-topic]', cat).forEach(x => x.classList.toggle('is-on', x === b));
      apply();
    }));
  }

  /* ------------------------------------------------------- the blog */
  const arch = $('.bl-archive');
  if (arch) {
    const rows = $$('.bl-row', arch), years = $$('.bl-year', arch);
    const out = $('[data-shown]', arch), empty = $('.bl-empty', arch), search = $('[data-search]', arch);
    const chips = $$('.chip[data-topic]', arch), whos = $$('.bl-who button', arch);
    const more = $('.bl-more', arch), LIMIT = 30;
    let topic = 'all', who = 'all', q = '', all = false;
    // Left alone, the archive shows its latest thirty and offers the rest;
    // a filter or a search always shows every match.
    const apply = (fresh) => {
      let n = 0, seen = 0;
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const open = all || rows.length <= LIMIT || topic !== 'all' || who !== 'all' || words.length > 0;
      rows.forEach(r => {
        const match = (topic === 'all' || r.dataset.topic === topic) && (who === 'all' || r.dataset.author === who) && words.every(w => r.dataset.q.includes(w));
        const ok = match && (open || seen++ < LIMIT);
        const was = !r.classList.contains('is-gone');
        r.classList.toggle('is-gone', !ok);
        if (ok) n++;
        if (ok && !was && fresh && !reduced) { r.classList.remove('is-new'); void r.offsetWidth; r.classList.add('is-new'); }
      });
      years.forEach(y => {
        const k = $$('.bl-row:not(.is-gone)', y).length;
        y.classList.toggle('is-gone', !k);
        $('[data-n]', y).textContent = k;
      });
      out.textContent = open ? n : `${n} of ${rows.length}`;
      empty.hidden = n > 0;
      if (more) more.hidden = open;
      B3.remeasure();
    };
    const moreBtn = $('[data-more]', arch);
    if (moreBtn) moreBtn.addEventListener('click', () => { all = true; apply(true); });
    const setTopic = (t, scroll) => {
      topic = t;
      chips.forEach(c => c.classList.toggle('is-on', c.dataset.topic === t));
      apply(true);
      if (scroll) glide.to(pageTop(arch) - B3.vh * .05);
      try { history.replaceState(null, '', t === 'all' ? location.pathname : `#t-${t}`); } catch (e) { /* file:// */ }
    };
    const setWho = (w, scroll) => {
      who = w;
      whos.forEach(b => b.classList.toggle('is-on', b.dataset.author === w));
      apply(true);
      if (scroll) glide.to(pageTop(arch) - B3.vh * .05);
    };
    chips.forEach(c => c.addEventListener('click', () => setTopic(c.dataset.topic)));
    whos.forEach(b => b.addEventListener('click', () => setWho(b.dataset.author)));
    $$('.bl-author').forEach(b => b.addEventListener('click', () => setWho(b.dataset.author, true)));
    let st = 0;
    if (search) search.addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => { q = search.value.trim(); apply(false); }, 120); });
    const clear = $('[data-clear]', arch);
    if (clear) clear.addEventListener('click', () => { if (search) search.value = ''; q = ''; who = 'all'; whos.forEach(b => b.classList.toggle('is-on', b.dataset.author === 'all')); setTopic('all'); });
    // a topic in the address, as a post's breadcrumb links to it
    apply(false);
    const m = location.hash.match(/^#t-([a-z0-9-]+)$/);
    if (m && chips.some(c => c.dataset.topic === m[1])) setTimeout(() => setTopic(m[1], true), 600);

    // the peek: the post's picture, following the pointer, a little behind
    const peek = $('.bl-peek'), imgs = $$('img', peek);
    if (peek && fine && !reduced) {
      let over = null, x = 0, y = 0, px = 0, py = 0, v = 0, cur = 0, shown = false, src = '';
      arch.addEventListener('pointerover', e => {
        const a = e.target.closest('.bl-row a[data-peek]');
        if (a === over) return;
        over = a;
        if (!a) { peek.classList.remove('is-on'); return; }
        if (a.dataset.peek !== src) {
          src = a.dataset.peek;
          cur = 1 - cur;
          imgs[cur].src = src;
          imgs[cur].classList.add('is-on');
          imgs[1 - cur].classList.remove('is-on');
        }
        peek.classList.add('is-on');
      });
      arch.addEventListener('pointerleave', () => { over = null; peek.classList.remove('is-on'); });
      part({
        frame(yy, dt) {
          const tx = B3.mouse.x + 28, ty = B3.mouse.y - peek.offsetHeight * .5;
          if (!shown) { px = tx; py = ty; shown = true; }
          const k = damp(dt, 9);
          const nx = lerp(px, tx, k);
          v = lerp(v, nx - px, damp(dt, 6));
          px = nx; py = lerp(py, ty, k);
          peek.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${clamp(v * .35, -6, 6).toFixed(2)}deg)`;
        },
      });
    }
  }

  // the strip under the blog's title: drifts on its own, pushed by the scroll
  const strip = $('.bl-strip');
  if (strip && $('.bl-strip__item', strip)) {
    const track = $('.bl-strip__track', strip);
    const n = $$('.bl-strip__item', strip).length;
    // two copies, end to end, so the drift can wrap without a seam; built
    // once, so the gold in it opens once
    track.insertAdjacentHTML('beforeend', track.innerHTML);
    $$('.bl-strip__item', track).forEach((it, i) => it.style.setProperty('--i', i % n));
    emblems(track);
    part({
      x: 0, v: 0, w: 1, lastY: null, top: 0,
      measure() {
        const items = track.children;
        this.w = items[n].offsetLeft - items[0].offsetLeft;
        this.top = pageTop(strip);
      },
      frame(y, dt) {
        const dy = this.lastY == null ? 0 : y - this.lastY;
        this.lastY = y;
        if (reduced || y > this.top + strip.offsetHeight) return;
        this.v = lerp(this.v, dy, damp(dt, 5));
        this.x -= dt * .022 + Math.abs(this.v) * .5;
        if (this.x < -this.w) this.x += this.w;
        track.style.transform = `translate3d(${this.x.toFixed(2)}px,0,0)`;
      },
    });
  }

  // Long reading under the header: once the page moves, the bar takes the
  // paper behind it, except over a dark band, where the type goes light.
  const hdEl = $('.hd');
  if (hdEl) part({
    s: null,
    frame(y) {
      const solid = y > 60 && !hdEl.classList.contains('is-light');
      if (solid !== this.s) { this.s = solid; hdEl.classList.toggle('is-solid', solid); }
    },
  });

  /* ------------------------------------------------------- reading */
  const ar = $('.ar');
  if (ar) {
    const body = $('.ar__body', ar), bar = $('.ar__bar i', ar), left = $('[data-left]', ar);
    const toc = $$('.ar__toc a', ar), heads = toc.map(a => document.getElementById(a.getAttribute('href').slice(1)));
    const words = +ar.dataset.words || 800;
    part({
      top: 0, h: 1, marks: [], on: -1, last: -1,
      measure() {
        this.top = pageTop(body);
        this.h = body.offsetHeight;
        this.marks = heads.map(h => (h ? pageTop(h) : Infinity));
      },
      frame(y) {
        const vh = B3.vh;
        const p = clamp((y + vh * .6 - this.top) / this.h, 0, 1);
        if (Math.abs(p - this.last) > .001) {
          this.last = p;
          if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
          if (left) left.textContent = Math.max(p >= .995 ? 0 : 1, Math.ceil(words * (1 - p) / 230));
        }
        let on = -1;
        this.marks.forEach((m, i) => { if (y + vh * .35 >= m) on = i; });
        if (on !== this.on) { this.on = on; toc.forEach((a, i) => a.classList.toggle('is-on', i === on)); }
      },
    });
    const copy = $('[data-copy]', ar);
    if (copy) copy.addEventListener('click', () => {
      const done = () => { copy.classList.add('is-done'); setTimeout(() => copy.classList.remove('is-done'), 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, done);
      else done();
    });
  }
})();
