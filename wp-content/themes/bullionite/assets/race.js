/* ======================================================================
   Young Traders: the competition, run as a race (a pinned strip of lanes
   that the scroll carries sideways), and the board, a sample final.

   The board is an illustration and says so: three made-up finalists on
   the competition's real stakes ($5,000, $3,000 and $2,000), their gains
   moving by a seeded random walk while it is on screen, re-sorting as
   they pass each other. It shows how the final is scored, not who is in it.
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, clamp, lerp, easeInOut, part, pageTop, reduced, rand } = B3;

  /* ------------------------------------------------------------ the race */
  const track = $('.track');
  if (track) {
    const strip = $('.track__strip', track), lanes = $$('.track__lane', track);
    const meter = $('.track__meter i', track), laneOut = $('[data-lane]', track);
    const lines = $('.track__lanes', track);
    lines.innerHTML = Array.from({ length: 9 }, (_, i) => `<i style="top:${(8 + i * 10.5).toFixed(2)}%"></i>`).join('');
    part({
      top: 0, h: 0, run: 0, x: -1, on: -1, spots: [], p: null,
      measure() {
        this.top = pageTop(track);
        this.h = track.offsetHeight;
        strip.style.transform = '';
        this.run = Math.max(0, strip.scrollWidth - B3.vw);
        this.spots = lanes.map(l => l.offsetLeft);
        this.x = -1;
      },
      frame(y, dt) {
        const vh = B3.vh;
        if (y + vh < this.top || y > this.top + this.h) { this.p = null; return; }
        // the strip follows the scroll a touch behind it, so it has weight
        const to = clamp((y - this.top) / (this.h - vh), 0, 1);
        const p = this.p = reduced || this.p == null || Math.abs(to - this.p) > .3 ? to : lerp(this.p, to, B3.damp(dt, 6));
        const x = (reduced ? p : lerp(p, easeInOut(p), .25)) * this.run;
        if (Math.abs(x - this.x) > .05) {
          this.x = x;
          strip.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`;
          if (meter) meter.style.transform = `scaleX(${p.toFixed(4)})`;
        }
        let on = -1;
        this.spots.forEach((left, i) => { if (left - x < B3.vw * .6) on = i; });
        if (on !== this.on) {
          this.on = on;
          lanes.forEach((l, i) => l.classList.toggle('is-on', i === on));
          if (laneOut) laneOut.textContent = on < 0 ? 'Start' : `Lane ${String(on + 1).padStart(2, '0')} / ${String(lanes.length).padStart(2, '0')}`;
        }
      },
    });
  }

  /* ----------------------------------------------------------- the board */
  const board = $('.board');
  if (board) {
    const r = rand(2026);
    const HANDLES = ['north.wick', 'slow.hands', 'the.retest'];
    const START = [6.8, 9.4, 4.1];                                // gain so far, %
    const CAPITAL = [5000, 3000, 2000];                           // first, second and third place's stake
    const people = HANDLES.map((h, i) => {
      const hist = [];
      let v = 0;
      for (let k = 0; k < 24; k++) { v += (START[i] - v) * (.12 + r() * .1) + (r() - .5) * 1.4; hist.push(v); }
      hist.push(START[i]);
      const trades = 12 + Math.floor(r() * 30);
      return { h, ret: START[i], hist, trades, cap: CAPITAL[i], rank: i, was: i };
    });
    const rowsEl = $('.board__rows', board);
    rowsEl.innerHTML = people.map(() => '<li class="board__row"><span class="board__rank"></span><span class="board__name"></span>' +
      '<svg class="board__spark" viewBox="0 0 120 30" preserveAspectRatio="none"><polyline/></svg>' +
      '<span class="board__ret r"></span><span class="board__trades r"></span><span class="board__cap r"></span><span class="board__move"></span></li>').join('');
    const rows = $$('.board__row', rowsEl);

    const pct = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';
    const usd = v => '$' + Math.round(v).toLocaleString('en-US');
    function spark(hist) {
      const lo = Math.min(...hist), hi = Math.max(...hist), span = hi - lo || 1;
      return hist.map((v, i) => `${(i / (hist.length - 1) * 120).toFixed(1)},${(28 - (v - lo) / span * 26).toFixed(1)}`).join(' ');
    }
    function paint(first) {
      const order = people.slice().sort((a, b) => b.ret - a.ret);
      order.forEach((p, rank) => { p.was = first ? rank : p.rank; p.rank = rank; });
      people.forEach((p, i) => {
        const row = rows[i];
        row.style.setProperty('--r', p.rank);
        row.classList.toggle('is-podium', true);
        row.classList.toggle('is-lead', p.rank === 0);
        $('.board__rank', row).textContent = String(p.rank + 1).padStart(2, '0');
        $('.board__name', row).textContent = p.h;
        $('polyline', row).setAttribute('points', spark(p.hist));
        const ret = $('.board__ret', row);
        ret.textContent = pct(p.ret);
        ret.classList.toggle('is-neg', p.ret < 0);
        $('.board__trades', row).textContent = p.trades;
        $('.board__cap', row).textContent = usd(p.cap * (1 + p.ret / 100));
        const mv = $('.board__move', row);
        const d = p.was - p.rank;
        mv.textContent = d > 0 ? '▲' : d < 0 ? '▼' : '–';
        mv.className = 'board__move' + (d > 0 ? ' up' : '');
        if (!first && d > 0) {
          row.classList.remove('is-up');
          void row.offsetWidth;
          row.classList.add('is-up');
          setTimeout(() => row.classList.remove('is-up'), 700);
        }
      });
    }
    function tick() {
      const n = 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const p = people[Math.floor(r() * people.length)];
        const d = (r() - .44) * 2.4;
        p.ret = Math.round((p.ret + d) * 10) / 10;
        p.hist.push(p.ret);
        if (p.hist.length > 26) p.hist.shift();
        if (r() < .6) p.trades++;
      }
      paint(false);
    }
    paint(true);

    let visible = false, timer = 0;
    const loop = () => {
      clearTimeout(timer);
      if (reduced) return;
      timer = setTimeout(() => { if (visible && !document.hidden) tick(); loop(); }, 2300);
    };
    new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); }, { threshold: .2 }).observe(board);
    loop();

    part({
      measure() {
        const rh = B3.mobile ? 56 : Math.max(56, B3.u * .86);
        rows.forEach(row => row.style.setProperty('--rh', rh + 'px'));
        rowsEl.style.height = rh * rows.length + 'px';
      },
    });
  }
})();
