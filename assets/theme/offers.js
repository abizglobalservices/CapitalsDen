/* ======================================================================
   What we offer: the opening, the tour, and the chooser.

   THE OPENING, on the clock, once the page is ready (later by the length
   of the page wipe when it arrives through one):
       0    - 650ms   a gold square grows in the middle
       450  - 1400    it parts into four, each carried to its own quarter
       900  - 2300    each square opens out into its offer's composition
       1150 - 2000    the hairlines between the quarters draw out
       1500 - 2700    the plant prints develop
       1650           the names rise, panel after panel
       1900           the plaque where the four meet opens
       2500           the index, the cue and the header come in

   THE TOUR, on the scroll, in screens into the section. A camera over the
   sheet of four: hold on all four; in to the first until it is the whole
   screen; across to each of the others in turn, pulling back a little as
   it crosses; and back out to the four. Zoom runs geometrically and the
   centre of view linearly, both on smootherstep, and the whole tour
   follows the scroll a moment behind it, so it settles when the page
   stops. A click on a panel of the sheet, or on the index, flies straight
   to that panel instead of touring the ones between: the page is set at
   its stop at once (the stage is pinned, so nothing else moves) and the
   camera crosses on the clock, handing back to the scroll as it lands.
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, clamp, lerp, smooth, part, pageTop, reduced, hd } = B3;
  const { comps, bloom, toD, follow, out3, smoother } = B3.shapes;
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);

  // Any small drawing of a composition on the page: <svg data-comp="k">.
  $$('svg[data-comp]').forEach(svg => {
    const k = +svg.dataset.comp;
    $$('path', svg).forEach((p, j) => p.setAttribute('d', toD(comps[k].pieces[j])));
  });

  // Arriving through the page wipe, wait for most of it before opening.
  let delay = 0;
  addEventListener('pagereveal', e => { if (e.viewTransition) delay = 650; });

  const stage = $('.wo');
  if (stage) {
    const pin = $('.wo__pin', stage);
    const cells = $$('.wo__cell', stage).map((el, i) => ({
      el, i, col: i % 2, row: i >> 1,
      svg: $('.wo__shapes', el), paths: $$('.wo__shapes path', el),
      plant: $('.wo__plant', el), title: $('.wo__title', el), cover: $('.wo__cover', el),
      box: '', cw: -1, shown: null, key: '',
    }));
    const crossH = $('.wo__cross .h', stage), crossV = $('.wo__cross .v', stage);
    const index = $$('.wo__index button', stage), bar = $('.wo__bar i', stage), plaque = $('.wo__plaque', stage);

    // the tour: [screens in, what is in view] (-1 is all four)
    const KEYS = [[0, -1], [.5, -1], [1.4, 0], [2.4, 0], [3.3, 1], [4.3, 1], [5.2, 2], [6.2, 2], [7.1, 3], [8.1, 3], [9.0, -1], [9.4, -1]];
    const STOPS = [1.9, 3.8, 5.7, 7.6];
    const view = (f, W, H) => (f < 0 ? { z: .5, x: W, y: H } : { z: 1, x: (f % 2) * W + W / 2, y: (f >> 1) * H + H / 2 });
    function camera(s, W, H) {
      let a = KEYS[KEYS.length - 1], b = a;
      for (let k = 0; k < KEYS.length - 1; k++) if (s <= KEYS[k + 1][0]) { a = KEYS[k]; b = KEYS[k + 1]; break; }
      const t = b[0] > a[0] ? smoother(span(s, a[0], b[0])) : 0;
      const A = view(a[1], W, H), B = view(b[1], W, H);
      let z = A.z * Math.pow(B.z / A.z, t);
      if (a[1] >= 0 && b[1] >= 0 && a[1] !== b[1]) z *= 1 - .2 * Math.sin(Math.PI * t);   // a pull back as it crosses
      return { z, x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), focus: t < .5 ? a[1] : b[1] };
    }

    // Pointing at a panel on the sheet dims the other three: only once the
    // opening has settled and the pointer has moved, so a pointer left where
    // the reader clicked to get here does not dim three of the four on arrival.
    let armed = false;
    addEventListener('pointermove', () => { if (tour.set) armed = true; }, { passive: true });
    const point = c => {
      if (!armed || !tour.overview || c.el.classList.contains('is-hover')) return;
      c.el.classList.add('is-hover');
      stage.classList.add('is-over');
    };
    cells.forEach(c => {
      c.el.addEventListener('pointerenter', () => point(c));
      c.el.addEventListener('pointermove', () => point(c), { passive: true });
      c.el.addEventListener('pointerleave', () => { c.el.classList.remove('is-hover'); stage.classList.remove('is-over'); });
      // on the sheet a panel takes the tour straight to itself; in close, it opens the service
      c.cover.addEventListener('click', e => {
        if (!tour.overview) return;
        e.preventDefault();
        tour.fly(c.i);
      });
    });
    index.forEach((b, i) => b.addEventListener('click', () => tour.fly(i)));
    // one camera to another: zoom geometric, the centre of view linear
    const mix = (a, b, t) => ({ z: a.z * Math.pow(b.z / a.z, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), focus: t < .5 ? a.focus : b.focus });

    const tour = part({
      top: 0, h: 0, W: 1, H: 1, t0: -1, s: null, overview: true, focus: -2, stage: '', crossKey: '',
      titled: false, plaqued: false, set: false, portrait: null, cam: null, flight: null,
      // Straight to panel i: the page goes to its stop now, the camera follows
      // on the clock, longer for a longer way, and dips back a little as it
      // crosses from one panel to another (as the tour itself does).
      fly(i) {
        const y = this.top + STOPS[i] * B3.vh;
        if (!reduced) {
          const a = this.cam || { ...view(-1, this.W, this.H), focus: -1 }, b = { ...view(i, this.W, this.H), focus: i };
          const far = Math.hypot((b.x - a.x) / this.W, (b.y - a.y) / this.H);   // in panels
          this.flight = { a, b, t0: performance.now(), dur: 1100 + 350 * Math.min(far, 1.5), dip: a.z > .75 ? .2 * Math.min(far, 1.4) : 0 };
          this.s = (y - this.top) / B3.vh;
        }
        scrollTo(0, y);
      },
      measure() {
        this.top = pageTop(stage);
        this.h = stage.offsetHeight;
        this.W = pin.clientWidth;
        this.H = pin.clientHeight;
        const portrait = this.W / this.H < 1;
        if (portrait !== this.portrait) { this.portrait = portrait; stage.classList.toggle('is-portrait', portrait); }
        cells.forEach(c => {
          c.svg.setAttribute('viewBox', portrait ? '380 120 680 680' : '0 0 1440 900');
          c.svg.setAttribute('preserveAspectRatio', portrait ? 'xMidYMid meet' : 'xMidYMid slice');
          // each name is the panel's own width, or its longer line plus a column
          const cw = c.el.getBoundingClientRect().width || this.W / 2;
          const w = Math.max(...$$('.ln > span', c.title).map(sp => {
            sp.style.display = 'inline-block';
            const r = sp.getBoundingClientRect().width;
            sp.style.display = '';
            return r;
          }));
          c.el.style.setProperty('--twr', Math.min(.94, Math.max(portrait ? .8 : .5075, w / cw + .05)).toFixed(4));
          c.box = ''; c.key = '';
        });
        this.crossKey = ''; this.stage = ''; cells.forEach(c => { c.dev = -1; });
      },
      frame(y, dt, now) {
        const W = this.W, H = this.H;
        if (y > this.top + this.h) return;

        // --- the opening, on the clock
        if (this.t0 < 0 && B3.root.classList.contains('is-ready')) this.t0 = now + (reduced ? -1e5 : delay);
        const t = this.t0 < 0 ? -1 : now - this.t0;
        const grow = reduced ? 1 : out3(span(t, 0, 650));
        const split = reduced ? 1 : smoother(span(t, 450, 1400));
        const bl = reduced ? 1 : span(t, 900, 2300);
        const cross = reduced ? 1 : out3(span(t, 1150, 2000));
        const dev = reduced ? 1 : span(t, 1500, 2700);
        if (!this.titled && t >= 1650) { this.titled = true; stage.classList.add('is-titled'); }
        if (!this.plaqued && t >= 1900) { this.plaqued = true; stage.classList.add('is-plaqued'); }
        if (!this.set && t >= 2500) { this.set = true; stage.classList.add('is-set'); }
        hd.force = this.set ? (hd.force === 'hide' ? null : hd.force) : 'hide';

        // --- the camera, on the scroll
        const raw = clamp((y - this.top) / B3.vh, 0, (this.h - B3.vh) / B3.vh);
        const s = this.s = follow(this.s, raw, dt, 2);
        // with reduced motion the camera holds on each view and cuts between them
        let cam = camera(reduced ? (s < 1 ? 0 : s < 2.85 ? 1.9 : s < 4.75 ? 3.8 : s < 6.65 ? 5.7 : s < 8.55 ? 7.6 : 9.2) : s, W, H);
        if (this.flight) {
          const f = this.flight, p = clamp((now - f.t0) / f.dur, 0, 1), e = smoother(p);
          const fc = mix(f.a, f.b, e);
          fc.z *= 1 - f.dip * Math.sin(Math.PI * e);
          // over its last quarter it hands back to the scroll, so a scroll taken on the way is no jump
          cam = mix(fc, cam, smooth(.75, 1, p));
          if (p >= 1) this.flight = null;
        }
        this.cam = cam;
        const z = cam.z, cx = cam.x - W / (2 * z), cy = cam.y - H / (2 * z);
        const ov = 1 - smooth(.5, .66, z), zo = smooth(.88, .995, z);
        this.overview = z < .75;
        const key = `${ov.toFixed(3)}|${zo.toFixed(3)}|${(this.set ? 1 : 0)}`;
        if (key !== this.stage) {
          this.stage = key;
          stage.style.setProperty('--ov', (ov * (this.set ? 1 : 0)).toFixed(3));
          stage.style.setProperty('--zo', zo.toFixed(3));
          stage.classList.toggle('is-close', ov < .5);
        }

        // --- each panel's box
        cells.forEach(c => {
          let x = (c.col * W - cx) * z, yy = (c.row * H - cy) * z;
          const w = W * z, h = H * z;
          // before the split, all four sit on the middle, as one
          x += (W / 2 - (x + w / 2)) * (1 - split);
          yy += (H / 2 - (yy + h / 2)) * (1 - split);
          const box = `${x.toFixed(2)}|${yy.toFixed(2)}|${w.toFixed(2)}|${h.toFixed(2)}`;
          const shown = t >= 0 && x < W && yy < H && x + w > 0 && yy + h > 0;
          if (shown !== c.shown) { c.shown = shown; c.el.style.visibility = shown ? 'visible' : 'hidden'; }
          if (shown && box !== c.box) {
            c.box = box;
            const st = c.el.style;
            st.left = x.toFixed(2) + 'px'; st.top = yy.toFixed(2) + 'px';
            st.width = w.toFixed(2) + 'px'; st.height = h.toFixed(2) + 'px';
            st.setProperty('--cw', w.toFixed(2) + 'px');
          }
          // the square: grown, then opened into the composition
          const k2 = `${grow.toFixed(4)}|${bl.toFixed(4)}`;
          if (shown && k2 !== c.key) {
            c.key = k2;
            c.svg.style.transform = grow < 1 ? `scale(${grow.toFixed(4)})` : '';
            bloom(c.i, bl).forEach((p, j) => c.paths[j].setAttribute('d', toD(p)));
          }
          // the print develops: in from nothing, settling from a touch large
          if (shown && c.dev !== dev) {
            c.dev = dev;
            if (c.plant) c.plant.style.opacity = (smooth(0, 1, dev) * (this.portrait ? .6 : 1)).toFixed(3);
            if (c.plant) c.plant.style.transform = dev >= 1 ? '' : `scale(${(1.06 - .06 * out3(dev)).toFixed(4)})`;
          }
        });

        // --- the hairlines, on the boundaries between the panels
        const bx = (W - cx) * z, by = (H - cy) * z;
        const ck = `${bx.toFixed(1)}|${by.toFixed(1)}|${cross.toFixed(3)}|${split.toFixed(3)}`;
        if (ck !== this.crossKey) {
          this.crossKey = ck;
          const sx = bx + (W / 2 - bx) * (1 - split), sy = by + (H / 2 - by) * (1 - split);
          crossV.style.transform = `translate3d(${sx.toFixed(1)}px,0,0) scaleY(${cross.toFixed(4)})`;
          crossH.style.transform = `translate3d(0,${sy.toFixed(1)}px,0) scaleX(${cross.toFixed(4)})`;
        }
        // the plaque rides the meeting point, and leaves as the camera goes in
        const px = (bx - W / 2).toFixed(1), py = (by - H / 2).toFixed(1), po = ov.toFixed(3);
        if (plaque._k !== px + py + po) {
          plaque._k = px + py + po;
          plaque.style.transform = `translate3d(${px}px, ${py}px, 0)`;
          plaque.style.opacity = po;
        }

        // --- where the tour is
        if (cam.focus !== this.focus) {
          this.focus = cam.focus;
          index.forEach((b, i) => b.classList.toggle('is-on', i === cam.focus));
          cells.forEach(c => c.cover.setAttribute('data-cursor-label', this.overview ? 'View' : 'Explore'));
        }
        if (bar) bar.style.transform = `scaleX(${clamp(s / ((this.h - B3.vh) / B3.vh), 0, 1).toFixed(4)})`;
        if (!this.overview) stage.classList.remove('is-over');
      },
    });
  }

  /* ====================================================================
     Which one is yours: pick a line, and the offers that answer it light
     up, the first marked as the place to start.
     ==================================================================== */
  const fit = $('.fit');
  if (fit) {
    const asks = $$('.fit__ask', fit), tiles = $$('.fit__tile', fit), why = $('.fit__why', fit);
    const idle = why.innerHTML;
    let timer = 0;
    const pick = (b, on) => {
      asks.forEach(x => { x.setAttribute('aria-checked', String(x === b && on)); x.tabIndex = (on ? x === b : x === asks[0]) ? 0 : -1; });
      const picks = on ? b.dataset.fit.split(',').map(Number) : [];
      fit.classList.toggle('has-pick', on);
      tiles.forEach(tile => {
        const k = +tile.dataset.i;
        tile.classList.toggle('is-match', picks.includes(k));
        tile.classList.toggle('is-first', picks[0] === k);
      });
      clearTimeout(timer);
      why.style.opacity = 0;
      timer = setTimeout(() => { why.innerHTML = on ? b.dataset.why : idle; why.style.opacity = 1; }, reduced ? 0 : 280);
    };
    asks.forEach((b, i) => {
      b.addEventListener('click', () => pick(b, b.getAttribute('aria-checked') !== 'true'));
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const nb = asks[(i + d + asks.length) % asks.length];
        nb.focus();
        pick(nb, true);
      });
    });
  }

  /* ====================================================================
     Side by side: the column under the pointer comes forward.
     ==================================================================== */
  const cmp = $('.cmp__table');
  if (cmp) {
    cmp.addEventListener('pointerover', e => { const c = e.target.closest('[data-c]'); cmp.dataset.hl = c ? c.dataset.c : ''; });
    cmp.addEventListener('pointerleave', () => { cmp.dataset.hl = ''; });
  }
})();
