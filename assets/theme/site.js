/* ======================================================================
   Capital's Den v3: what every page runs on
   ----------------------------------------------------------------------
   The helpers, the weighted scroll, the header and its menu, the fill,
   the reveals, the footer's tunnel and the candle pointer, lifted from
   index.html (which keeps its own inline copy, so the homepage stays one
   file) and made to work on any page. A page's own scripts load after
   this one and build on window.B3: B3.part({ measure, frame }) registers
   anything that moves with the page.
   ====================================================================== */
(() => {
  'use strict';

  /* ====================================================================
     Shared
     ==================================================================== */
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const damp = (dt, rate) => 1 - Math.exp(-rate * dt / 1000);
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  let vw = innerWidth, vh = innerHeight, u = vw / 20, mobile = false;
  function metrics() {
    vw = innerWidth;
    vh = innerHeight;
    mobile = vw < 900;
    u = mobile ? vw / 12 : vw / 20;
  }
  metrics();

  const pageTop = el => el.getBoundingClientRect().top + scrollY;

  // A tiny seeded generator, so the drawings are the same on every load.
  function rand(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Everything that moves with the page registers here: `measure` runs on
  // load and resize, `frame` on every animation frame.
  const parts = [];
  const part = p => (parts.push(p), p);

  // The pointer, in viewport pixels and eased toward.
  const mouse = { x: vw / 2, y: vh / 2, sx: vw / 2, sy: vh / 2 };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  // Off a file:// URL a folder link opens a directory listing, so point
  // the pages' clean links at their index.html when read from disk.
  if (location.protocol === 'file:') {
    $$('a[href]').forEach(a => {
      const h = a.getAttribute('href'), m = h.match(/^([^#?:]*\/)(#.*)?$/);
      if (m) a.setAttribute('href', m[1] + 'index.html' + (m[2] || ''));
    });
  }

  /* ====================================================================
     Glide: weighted scrolling on desktop. The wheel and the keyboard move
     a target; the page follows it on a critically damped spring, so it
     gathers speed from rest, carries its momentum, and settles without
     overshooting, at any frame rate. A notch of the wheel lands in about
     four tenths of a second. The scrollbar, find-in-page and focus still
     scroll natively; the spring lets go and picks up from wherever they
     leave the page. Touch keeps the device's own momentum.
     ==================================================================== */
  const glide = (() => {
    const on = fine && !reduced;
    const W = 7.5;                                                  // the spring's rate, per second: lower is heavier (the homepage runs 10)
    let target = scrollY, current = scrollY, vel = 0, set = scrollY;
    let active = false, tween = null, locked = false;
    const max = () => Math.max(0, root.scrollHeight - innerHeight);
    const inOut = t => t * t * t * (t * (t * 6 - 15) + 10);           // smootherstep: no jolt as it leaves or lands
    const halt = () => { current = target = set = scrollY; vel = 0; active = false; tween = null; };

    // Take over from wherever the page is, keeping any speed a tween had.
    // Turning back brakes first, so a change of mind is answered at once
    // rather than carried on past.
    const push = dy => {
      if (!active) { current = target = set = scrollY; vel = 0; }
      else if (vel * dy < 0) vel *= .3;
      tween = null;
      target = clamp(target + dy, 0, max());
      active = true;
    };

    if (on) {
      addEventListener('wheel', e => {
        if (e.ctrlKey || locked) return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (e.target.closest && e.target.closest('[data-native-scroll]')) return;
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 16;
        else if (e.deltaMode === 2) dy *= innerHeight;
        e.preventDefault();
        push(dy);
      }, { passive: false });

      // The keys a reader scrolls with, on the same spring. Anything typed
      // into a field, and a space on a button, stays with the browser.
      addEventListener('keydown', e => {
        if (locked || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const t = e.target;
        if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [data-native-scroll]')) return;
        const page = innerHeight * .86;
        let dy = 0;
        switch (e.key) {
          case 'ArrowDown': dy = 120; break;
          case 'ArrowUp': dy = -120; break;
          case 'PageDown': dy = page; break;
          case 'PageUp': dy = -page; break;
          case ' ':
            if (t && t.closest && t.closest('button, summary, [role="button"]')) return;
            dy = e.shiftKey ? -page : page; break;
          case 'Home': e.preventDefault(); api.to(0); return;
          case 'End': e.preventDefault(); api.to(max()); return;
          default: return;
        }
        e.preventDefault();
        push(dy);
      });
      addEventListener('scroll', () => { if (!active) halt(); }, { passive: true });
    }

    const api = {
      get locked() { return locked; },
      lock(v) { locked = v; if (v && active) halt(); },            // the menu stops the page where it is
      tick(dt, now) {
        if (!active) return;
        // Something else moved the page (the scrollbar, find, a focus): let it.
        if (Math.abs(scrollY - set) > 1.5) { halt(); return; }
        const h = dt / 1000;
        if (tween) {
          const t = clamp((now - tween.t0) / tween.dur, 0, 1);
          const y = lerp(tween.from, tween.to, inOut(t));
          vel = h > 0 ? (y - current) / h : 0;                        // kept, in case the wheel takes over
          current = target = y;
          if (t >= 1) { tween = null; active = false; vel = 0; }
        } else {
          target = clamp(target, 0, max());
          const e = current - target, k = Math.exp(-W * h), c = (vel + W * e) * h;
          current = target + (e + c) * k;
          vel = (vel - W * c) * k;
          const top = max();
          if (current < 0 || current > top) { current = clamp(current, 0, top); vel = 0; }
          if (Math.abs(target - current) < .25 && Math.abs(vel) < 6) { current = target; vel = 0; active = false; }
        }
        scrollTo(0, current);
        set = scrollY;
      },
      to(y) {
        y = clamp(y, 0, max());
        if (!on) { scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); return; }
        if (!active) { current = target = set = scrollY; vel = 0; }
        const dist = Math.abs(y - current);
        tween = { from: current, to: y, t0: performance.now(), dur: clamp(420 + Math.sqrt(dist) * 14, 800, 2000) };
        active = true;
      },
    };
    return api;
  })();


  /* ====================================================================
     Header: in with the page, and there to stay. It steps away over
     anything marked data-hd="hide", and over the footer, which has its
     own links; over data-hd="light" (a dark photograph) its type turns
     light. A section can take it over for a while with B3.hd.
     ==================================================================== */
  const header = $('.hd');
  const sheet = $('#sheet');
  const menuBtn = $('.hd__menu');
  let sheetOpen = false, sheetTimer = 0;
  const hd = { force: null };

  function setSheet(open) {
    if (open === sheetOpen) return;
    sheetOpen = open;
    header.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    clearTimeout(sheetTimer);
    if (open) {
      sheet.hidden = false;
      void sheet.offsetWidth;                                         // drop from the closed state
      sheet.classList.add('is-open');
    } else {
      sheet.classList.remove('is-open');
      sheetTimer = setTimeout(() => { sheet.hidden = true; }, reduced ? 0 : 750);
    }
    root.style.overflow = open ? 'hidden' : '';
    glide.lock(open);
  }
  menuBtn.addEventListener('click', () => setSheet(!sheetOpen));
  $('.sheet__veil', sheet).addEventListener('click', () => setSheet(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen) { setSheet(false); menuBtn.focus(); } });

  part({
    hidden: true, light: false, moved: false, zones: [], footTop: Infinity, half: 0,
    measure() {
      this.half = header.offsetHeight / 2;
      this.zones = $$('[data-hd]').map(el => ({ top: pageTop(el), bottom: pageTop(el) + el.offsetHeight, v: el.dataset.hd }));
      const ft = $('.ft');
      this.footTop = ft ? pageTop(ft) - header.offsetHeight : Infinity;
    },
    frame(y) {
      const probe = y + this.half;
      let v = '';
      for (const z of this.zones) if (probe >= z.top && probe < z.bottom) v = z.v;   // the innermost, listed last, wins
      if (hd.force != null) v = hd.force;
      let hide = !root.classList.contains('is-ready') || y > this.footTop || v === 'hide';
      if (sheetOpen || header.contains(document.activeElement)) hide = false;
      if (hide !== this.hidden) { this.hidden = hide; header.classList.toggle('is-hidden', hide); }
      const light = v === 'light' && !sheetOpen;
      if (light !== this.light) { this.light = light; header.classList.toggle('is-light', light); }
      const moved = y > 30;                                            // once the page moves, the band holds the words
      if (moved !== this.moved) { this.moved = moved; header.classList.toggle('is-moved', moved); }
    },
  });

  /* ====================================================================
     Skip: a long pinned section, marked data-skip, can be passed by. While
     the page is in one, a small pill waits beside the menu button; a press
     fades the page out, sets it just past the section and fades it back.
     ==================================================================== */
  const skips = $$('[data-skip]');
  if (skips.length) {
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'hd__skip';
    skipBtn.tabIndex = -1;
    skipBtn.setAttribute('aria-label', 'Skip this section');
    skipBtn.innerHTML = '<span aria-hidden="true">Skip</span><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.5v7M2 5.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
    $('.hd__bar', header).appendChild(skipBtn);
    const veil = document.createElement('div');
    veil.className = 'skip-veil';
    document.body.appendChild(veil);
    const skip = part({
      spans: [], at: null,
      measure() {
        this.spans = skips.map(el => ({ top: pageTop(el), end: pageTop(el) + el.offsetHeight }));
        this.at = undefined;
      },
      frame(y) {
        // from the section's top to a little before its end: the last of it is not worth skipping
        const at = this.spans.find(s => y >= s.top - 2 && y < s.end - innerHeight * 1.2) || null;
        if (at !== this.at) { this.at = at; skipBtn.classList.toggle('is-on', !!at); skipBtn.tabIndex = at ? 0 : -1; }
      },
    });
    skipBtn.addEventListener('click', () => {
      const at = skip.at;
      if (!at) return;
      if (reduced) { scrollTo(0, at.end); return; }
      veil.classList.add('is-on');
      setTimeout(() => { scrollTo(0, at.end); setTimeout(() => veil.classList.remove('is-on'), 60); }, 240);
    });
  }

  // The desk's time, in Newport Beach: the same clock as About and Contact
  const clock = $('.sheet__clock time');
  let deskTime = null;
  try { deskTime = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }); } catch (e) { /* no time zones here: UTC, and it says so */ }
  const tickClock = () => {
    const d = new Date();
    clock.textContent = deskTime ? deskTime.format(d).replace(/\s+/g, ' ') : d.toISOString().slice(11, 19) + ' UTC';
    clock.dateTime = d.toISOString();
  };
  tickClock();
  setInterval(tickClock, 1000);

  /* ====================================================================
     In-page links glide there; the menu closes on the way
     ==================================================================== */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    e.preventDefault();
    if (!id) return;
    let y = 0, dest = null;
    if (id !== 'top') {
      dest = document.getElementById(id);
      if (!dest) return;
      y = pageTop(dest);
    }
    if (sheetOpen) setSheet(false);
    glide.to(y);
    if (dest) {
      if (!dest.hasAttribute('tabindex')) dest.setAttribute('tabindex', '-1');
      dest.focus({ preventScroll: true });
    } else a.blur();
  });

  /* ====================================================================
     Fill: headlines split into characters that darken as they pass up
     through the viewport
     ==================================================================== */
  function split(el) {
    const chars = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function walk(node) {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const bit of child.textContent.split(/(\s+)/)) {
            if (!bit) continue;
            if (/^\s+$/.test(bit)) { frag.appendChild(document.createTextNode(' ')); continue; }
            const w = document.createElement('span');
            w.className = 'w';
            for (const ch of bit) {
              const c = document.createElement('span');
              c.className = 'c';
              c.textContent = ch;
              w.appendChild(c);
              chars.push(c);
            }
            frag.appendChild(w);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      }
    })(el);
    for (const child of el.children) child.setAttribute('aria-hidden', 'true');
    return chars;
  }

  $$('[data-fill]').forEach(el => {
    const chars = split(el);
    part({
      top: 0, h: 0, last: -1,
      measure() { this.top = pageTop(el); this.h = el.offsetHeight; },
      frame(y) {
        const p = reduced ? 1 : clamp((y + vh * .92 - this.top) / (vh * .55 + this.h * .6), 0, 1);
        if (Math.abs(p - this.last) < .0005) return;
        this.last = p;
        const n = chars.length, soft = 7, head = p * (n + soft);
        for (let i = 0; i < n; i++) {
          const t = clamp((head - i) / soft, 0, 1);
          chars[i].style.opacity = (.1 + .9 * t * t * (3 - 2 * t)).toFixed(3);   // each letter eases in and out of its fade
        }
      },
    });
  });

  /* ====================================================================
     Reveals and magnets
     ==================================================================== */
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  const reveal = el => io.observe(el);
  $$('[data-reveal], [data-iv]').forEach(reveal);

  if (fine && !reduced) {
    const live = new Set();
    $$('[data-magnet], .note').forEach(el => {
      const inner = el.querySelector('[data-magnet-in]') || el.firstElementChild;
      const m = { el, inner, x: 0, y: 0, tx: 0, ty: 0 };
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        m.tx = ((e.clientX - r.left) / r.width - .5) * u * .28;
        m.ty = ((e.clientY - r.top) / r.height - .5) * u * .28;
        live.add(m);
      });
      el.addEventListener('pointerleave', () => { m.tx = 0; m.ty = 0; live.add(m); });
    });
    part({
      frame(y, dt) {
        for (const m of live) {
          const k = damp(dt, 8);
          m.x = lerp(m.x, m.tx, k);
          m.y = lerp(m.y, m.ty, k);
          m.inner.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
          if (!m.tx && !m.ty && Math.abs(m.x) < .05 && Math.abs(m.y) < .05) {
            m.inner.style.translate = '';
            live.delete(m);
          }
        }
      },
    });
  }


  /* ====================================================================
     Footer. The tunnel is 250 rectangles, each 1% smaller than the one
     around it, the largest 4.5 x 4.2 times the footer. Each takes its
     colour from a four-colour cycle that runs five and a half times from
     the outermost to the innermost and flows outwards over time, so bands
     of colour open from the far wall and come towards you. The outermost is
     centred on the pointer and the innermost on the footer, so the mouth
     leans after the pointer while the far wall stays put.
     Rather than paint 250 rectangles, the shader finds, for each pixel, the
     innermost rectangle that still holds it: eight halvings of 0 to 249.
     ==================================================================== */
  const footEl = $('.ft');
  const footSlide = $('.ft__slide', footEl), footIn = $('.ft__in', footEl);
  const tunnelCv = $('.ft__tunnel', footEl);
  if (window.CD_WORDMARK) $('#cd-sprite').innerHTML = window.CD_WORDMARK;
  const TUNNEL = ['#b8f0d2', '#16b364', '#0a5c33', '#5c665f'];    // pale gold, the page's gold, bronze, greige
  const tgl = tunnelCv.getContext('webgl', { alpha: false, antialias: false, depth: false });
  let tunnel = null;
  if (tgl) {
    const vs = 'attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos, 0., 1.); }';
    const fs = `precision highp float;
      uniform vec2 u_size, u_mouth; uniform float u_dpr, u_flow;
      uniform vec3 u_c0, u_c1, u_c2, u_c3;
      bool holds(vec2 p, float i) {
        vec2 c = mix(u_mouth, u_size * .5, i / 249.);
        vec2 h = u_size * vec2(2.25, 2.1) * pow(.99, i);
        vec2 d = abs(p - c);
        return d.x <= h.x && d.y <= h.y;
      }
      vec3 hue(float t) {
        float i = mod(floor(t), 4.), f = fract(t);
        if (i < .5) return mix(u_c0, u_c1, f);
        if (i < 1.5) return mix(u_c1, u_c2, f);
        if (i < 2.5) return mix(u_c2, u_c3, f);
        return mix(u_c3, u_c0, f);
      }
      void main() {
        vec2 p = vec2(gl_FragCoord.x, u_size.y * u_dpr - gl_FragCoord.y) / u_dpr;
        float lo = 0., hi = 249.;
        for (int k = 0; k < 8; k++) {
          float mid = floor((lo + hi + 1.) * .5);
          if (holds(p, mid)) lo = mid; else hi = mid - 1.;
        }
        gl_FragColor = vec4(hue(lo / 249. * 5.5 + u_flow), 1.);
      }`;
    const prog = tgl.createProgram();
    [[tgl.VERTEX_SHADER, vs], [tgl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const sh = tgl.createShader(type); tgl.shaderSource(sh, src); tgl.compileShader(sh); tgl.attachShader(prog, sh);
    });
    tgl.linkProgram(prog);
    if (tgl.getProgramParameter(prog, tgl.LINK_STATUS)) {
      tgl.useProgram(prog);
      tgl.bindBuffer(tgl.ARRAY_BUFFER, tgl.createBuffer());
      tgl.bufferData(tgl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), tgl.STATIC_DRAW);
      const loc = tgl.getAttribLocation(prog, 'a_pos');
      tgl.enableVertexAttribArray(loc);
      tgl.vertexAttribPointer(loc, 2, tgl.FLOAT, false, 0, 0);
      const U = n => tgl.getUniformLocation(prog, n);
      TUNNEL.forEach((hex, i) => tgl.uniform3f(U('u_c' + i), ...[1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255)));
      tunnel = { size: U('u_size'), mouth: U('u_mouth'), dpr: U('u_dpr'), flow: U('u_flow') };
    }
  }
  part({
    top: 0, h: 0, w: 0, sh: 0, dpr: 1, flow: 0, mx: 0, my: 0, live: false, p: -1,
    measure() {
      this.top = pageTop(footEl); this.h = footEl.offsetHeight;
      this.w = footSlide.clientWidth; this.sh = footSlide.clientHeight;
      this.mx = this.w / 2; this.my = this.sh / 2;
      if (!tunnel) return;
      this.dpr = Math.min(devicePixelRatio || 1, 2);
      tunnelCv.width = Math.round(this.w * this.dpr); tunnelCv.height = Math.round(this.sh * this.dpr);
      tgl.viewport(0, 0, tunnelCv.width, tunnelCv.height);
      this.p = -1;
    },
    frame(y, dt) {
      const live = y + vh > this.top && y < this.top + this.h;
      if (live !== this.live) { this.live = live; footEl.classList.toggle('is-live', live); }
      if (!live) return;
      // slide up into place from the footer's first pixel on screen to its last
      const p = reduced ? 1 : clamp((y + vh - this.top) / this.h, 0, 1);
      if (p !== this.p) {
        this.p = p;
        footSlide.style.translate = `0 ${(-200 * (1 - p)).toFixed(2)}px`;
        footIn.style.opacity = clamp((p - .75) / .25, 0, 1).toFixed(3);
      }
      if (!tunnel) return;
      if (!reduced) this.flow += dt * .00042;                          // .007 of a colour per 60th of a second
      const tx = fine && !reduced ? clamp(mouse.x / vw, 0, 1) * this.w : this.w / 2;
      const ty = fine && !reduced ? clamp(mouse.y / vh, 0, 1) * this.sh : this.sh / 2;
      const k = 1 - Math.pow(.85, dt * .06);                           // .15 of the way per 60th of a second
      this.mx = lerp(this.mx, tx, k); this.my = lerp(this.my, ty, k);
      tgl.uniform2f(tunnel.size, this.w, this.sh);
      tgl.uniform2f(tunnel.mouth, this.mx, this.my);
      tgl.uniform1f(tunnel.dpr, tunnelCv.width / this.w);
      tgl.uniform1f(tunnel.flow, this.flow);
      tgl.drawArrays(tgl.TRIANGLES, 0, 3);
    },
  });

  /* ====================================================================
     Bands that flood with gold (the store, and each page's call to
     action): the words rise once a quarter shows, and the gold floods
     once the band reaches the middle of the screen. Grain runs only
     while it is on screen.
     ==================================================================== */
  $$('.store').forEach(band => {
    const shown = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      band.classList.add('is-shown');
      shown.disconnect();
    }, { threshold: .25 });
    shown.observe(band);
    if (reduced) band.classList.add('is-flooded');
    else {
      const flood = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        band.classList.add('is-flooded');
        flood.disconnect();
      }, { rootMargin: '-50% 0px -50% 0px' });
      flood.observe(band);
    }
  });
  const grainIo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-live', e.isIntersecting)));
  $$('.store, .team, [data-grain]').forEach(el => grainIo.observe(el));

  /* ====================================================================
     The pointer: a candlestick, drawn on its own canvas over the page so
     it can move by fractions of a pixel. gold, lit down one side like a
     turned bar, with a hairline edge, a soft shadow and a fine grain.

     It is the candle that is forming. Its speed is read from the pointer's
     own events, and everything it does rides on springs, so it moves the
     same at 60 and 120 frames a second:
       - moving up, it fills and stretches down behind the pointer; moving
         down, it empties to an outline and stretches up; at rest it
         settles back to a full candle
       - it leans into sideways movement and swings back
       - it grows over links, dips when pressed, and gives way to the
         "View", "Drag" and "Visit store" discs
       - over the film its gold turns white, gradually
     Touch screens keep their own behaviour; with reduced motion it
     follows plainly, without springs.
     ==================================================================== */
  const cursorEl = fine ? $('.cursor') : null;
  if (cursorEl) {
    root.classList.add('has-candle');
    const label = $('.cursor__disc span', cursorEl);
    let mode = '', link = false, press = false, seen = false;
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      const next = t ? t.dataset.cursor : '';
      link = !next && !!e.target.closest('a, button, [role="button"], label, summary');
      // a disc can carry its own word (data-cursor-label), and change it
      const word = (t && t.dataset.cursorLabel) || (next === 'drag' ? 'Drag' : next === 'shop' ? 'Visit store' : 'View');
      if (next === mode && word === label.textContent) return;
      mode = next;
      cursorEl.classList.toggle('is-view', mode === 'view');
      cursorEl.classList.toggle('is-drag', mode === 'drag');
      cursorEl.classList.toggle('is-shop', mode === 'shop');
      label.textContent = word;
    });

    // speed, from the pointer's own events
    let ex = 0, ey = 0, et = 0, vx = 0, vy = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now(), gap = now - et;
      if (seen && gap > 0 && gap < 120) {
        const a = 1 - Math.exp(-gap / 45);
        vx += ((e.clientX - ex) / gap - vx) * a;
        vy += ((e.clientY - ey) / gap - vy) * a;
      }
      ex = e.clientX; ey = e.clientY; et = now;
      if (!seen) { seen = true; cursorEl.classList.add('is-seen'); }
    }, { passive: true });
    addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') press = true; });
    addEventListener('pointerup', () => { press = false; });
    root.addEventListener('mouseleave', () => { seen = false; cursorEl.classList.remove('is-seen'); mouse.x = mouse.y = -100; });

    // springs: x chases a target, critically damped at z = 1, swinging below it
    const spring = (x, k, z) => ({ x, v: 0, k, c: 2 * z * Math.sqrt(k) });
    const step = (s, to, dt) => {
      if (reduced) { s.x = to; s.v = 0; return s.x; }
      for (let t = Math.min(dt, 64) / 1000; t > 0; t -= 1 / 240) {
        const h = Math.min(t, 1 / 240);
        s.v += (-s.k * (s.x - to) - s.c * s.v) * h;
        s.x += s.v * h;
      }
      return s.x;
    };
    const S = {
      stretch: spring(0, 240, .78), lean: spring(0, 150, .52), bias: spring(0, 70, 1),
      size: spring(0, 300, .6), show: spring(0, 90, 1), tint: spring(0, 40, 1),
    };
    let biasTo = 0;

    // colour: gold, or the film's white, mixed by tint
    const gold = { lo: [10, 92, 51], hi: [184, 240, 210], mid: [22, 179, 100] };
    const IVORY = { lo: [189, 186, 177], hi: [255, 255, 255], mid: [241, 240, 234] };
    const tone = (key, t, a = 1) => {
      const g = gold[key], w = IVORY[key];
      return `rgba(${Math.round(g[0] + (w[0] - g[0]) * t)}, ${Math.round(g[1] + (w[1] - g[1]) * t)}, ${Math.round(g[2] + (w[2] - g[2]) * t)}, ${a.toFixed(3)})`;
    };

    const cv = document.createElement('canvas');
    cv.className = 'cursor-canvas';
    cv.setAttribute('aria-hidden', 'true');
    cursorEl.before(cv);
    const cx2 = cv.getContext('2d');
    if (!cx2.roundRect) cx2.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
    let dpr = 1, dx = -100, dy = -100;

    // grain: dark and light specks, laid only over what has been drawn
    const g = document.createElement('canvas');
    g.width = g.height = 96;
    const gc = g.getContext('2d'), img = gc.createImageData(96, 96), rg = rand(11);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rg();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v < .5 ? 0 : 255;
      img.data[i + 3] = Math.round(Math.abs(v - .5) * 2 * 80);
    }
    gc.putImageData(img, 0, 0);
    const grain = cx2.createPattern(g, 'repeat');

    // one candle, drawn about (0, 0): body from top to bottom, wick beyond it
    function candle(top, bottom, w, wickUp, wickDown, fill, t, alpha, edge) {
      const x = -w / 2, h = Math.max(1.5, bottom - top), r = Math.min(1.8, w / 3);
      cx2.lineCap = 'round';
      cx2.lineWidth = 1.4;
      cx2.strokeStyle = tone('lo', t, alpha);
      cx2.beginPath();
      cx2.moveTo(0, top - wickUp); cx2.lineTo(0, top);
      cx2.moveTo(0, bottom); cx2.lineTo(0, bottom + wickDown);
      cx2.stroke();
      cx2.beginPath();
      cx2.roundRect(x, top, w, h, r);
      if (fill > .005) {
        const gr = cx2.createLinearGradient(x, 0, x + w, 0);
        gr.addColorStop(0, tone('lo', t, alpha * fill));
        gr.addColorStop(.36, tone('hi', t, alpha * fill));
        gr.addColorStop(.64, tone('mid', t, alpha * fill));
        gr.addColorStop(1, tone('lo', t, alpha * fill));
        cx2.fillStyle = gr;
        cx2.fill();
      }
      cx2.shadowColor = 'transparent';
      if (fill < .995) {                                               // the outline of a hollow one
        cx2.lineWidth = 1.3;
        cx2.strokeStyle = tone('mid', t, alpha * (1 - fill));
        cx2.beginPath();
        cx2.roundRect(x + .65, top + .65, w - 1.3, h - 1.3, Math.max(0, r - .5));
        cx2.stroke();
      }
      if (edge > 0) {                                                  // a hairline, so it reads on white and on gold
        cx2.lineWidth = .7;
        cx2.strokeStyle = `rgba(10, 10, 10, ${(edge * alpha).toFixed(3)})`;
        cx2.beginPath();
        cx2.roundRect(x - .35, top - .35, w + .7, h + .7, r + .3);
        cx2.stroke();
      }
    }

    const rnd = rand(29);
    let box = null, grainAt = 0, gx = 0, gy = 0;

    part({
      measure() {
        dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
        box = [0, 0, vw, vh];                                          // clear all of it next frame
      },
      frame(y, dt, now) {
        const hx = mouse.x, hy = mouse.y;
        const kd = reduced ? 1 : damp(dt, 22);                        // the discs follow a touch behind
        dx = lerp(dx, hx, kd); dy = lerp(dy, hy, kd);
        cursorEl.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
        if (now - et > 40) { const d = Math.exp(-dt / 70); vx *= d; vy *= d; }   // no events: the speed runs down

        // the forming candle's springs
        if (vy < -.035) biasTo = 0; else if (vy > .035) biasTo = 1;
        if (now - et > 420) biasTo = 0;                                  // at rest it settles back to a full candle
        const stretch = Math.max(0, step(S.stretch, clamp(Math.abs(vy) * 17, 0, 26), dt));
        const lean = step(S.lean, reduced ? 0 : clamp(vx * 8, -11, 11), dt);
        const bias = clamp(step(S.bias, biasTo, dt), 0, 1);
        const size = Math.max(0, step(S.size, mode ? 0 : press ? .82 : link ? 1.3 : 1, dt));
        const show = clamp(step(S.show, seen ? 1 : 0, dt), 0, 1);
        const tint = clamp(step(S.tint, cursorEl.classList.contains('is-film') ? 1 : 0, dt), 0, 1);

        // what this frame covers, and what last frame did
        const head = show > .002 && size > .01;
        const R = (40 + stretch) * Math.max(size, 1) + 14;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        if (head) { x0 = hx - R; x1 = hx + R; y0 = hy - R; y1 = hy + R; }
        const drawn = x1 > x0;
        if (!drawn && !box) return;
        cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (box) cx2.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
        if (drawn) cx2.clearRect(x0, y0, x1 - x0, y1 - y0);
        box = drawn ? [x0 - 1, y0 - 1, x1 + 1, y1 + 1] : null;
        if (!drawn) return;

        // the forming candle
        if (head) {
          const top = -9 - stretch * bias, bottom = 9 + stretch * (1 - bias);
          cx2.save();
          cx2.translate(hx, hy);
          cx2.rotate(lean * Math.PI / 180);
          cx2.scale(size, size);
          cx2.shadowColor = `rgba(10, 10, 10, ${(.3 * show * (1 - bias) * (1 - tint)).toFixed(3)})`;
          cx2.shadowBlur = 12 * dpr; cx2.shadowOffsetY = 3 * dpr;
          candle(top, bottom, 8, 7 + stretch * .12, 7 + stretch * .12, 1 - bias, tint, show, .3 * (1 - tint));
          cx2.restore();
        }

        // grain over it, moving at the page's 24 frames a second
        if (now - grainAt > 42) { grainAt = now; gx = rnd() * 96; gy = rnd() * 96; }
        cx2.save();
        cx2.globalCompositeOperation = 'source-atop';
        cx2.translate(gx, gy);
        cx2.fillStyle = grain;
        cx2.fillRect(x0 - gx, y0 - gy, x1 - x0, y1 - y0);
        cx2.restore();
      },
    });
  }

  /* ====================================================================
     Run
     ==================================================================== */
  function measureAll() {
    metrics();
    parts.forEach(p => p.measure && p.measure());
  }
  // Load and decode every picture while the page is idle, one at a time
  // and nearest first, so none is fetched or decoded for the first time in
  // the middle of a scroll.
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
  addEventListener('load', () => idle(() => {
    const imgs = $$('img').filter(img => img.decode)
      .sort((a, b) => Math.abs(pageTop(a) - scrollY) - Math.abs(pageTop(b) - scrollY));
    let i = 0;
    const next = () => {
      if (i >= imgs.length) return;
      const img = imgs[i++];
      img.loading = 'eager';
      img.decode().catch(() => {}).then(() => idle(next));
    };
    next();
  }));

  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(measureAll, 120); });
  addEventListener('load', measureAll);

  // The page's own scripts load after this one and register their parts;
  // start once they all have.
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(64, now - last);
    last = now;
    glide.tick(dt, now);
    const y = scrollY;
    for (const p of parts) if (p.frame) p.frame(y, dt, now);
    requestAnimationFrame(loop);
  }
  document.addEventListener('DOMContentLoaded', () => {
    measureAll();
    requestAnimationFrame(loop);
    const ready = () => requestAnimationFrame(() => {
      measureAll();
      root.classList.add('is-ready');
    });
    Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]).then(ready);
  });

  // What the page's own scripts build on.
  window.B3 = {
    root, reduced, fine, $, $$, clamp, lerp, easeOut, easeInOut, damp, smooth, rand, part, pageTop, mouse, glide, hd, split, reveal,
    get vw() { return vw; }, get vh() { return vh; }, get u() { return u; }, get mobile() { return mobile; },
    remeasure: () => measureAll(),
  };
})();
