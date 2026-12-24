/* ======================================================================
   Live Mentoring: the anatomy of a trade. Eight decisions, in order, each
   one a layer on the chart: what the market did, where it matters, which
   way you may trade, the reason for being here, the candle that confirms
   it, where the idea is wrong, whether it pays twice the risk, and how
   much. The section is pinned; the scroll takes the decisions one at a
   time, about a third of a screen each, then lets the trade play out to
   its target.

   The market is illustrative: a rising market that pulls back into the
   old high it broke, confirms there and runs to 2R. It is drawn from a
   handful of fixed points with a seeded wobble between them, so it is the
   same on every load.
   ====================================================================== */
(() => {
  'use strict';
  const el = document.querySelector('.anat');
  if (!el) return;
  const { $, $$, clamp, lerp, part, pageTop, reduced, rand } = B3;

  const box = $('.anat__chart', el), svg = $('.anat__svg', el);
  const items = $$('.anat__item', el), bar = $('.anat__bar i', el), stepOut = $('[data-anat-step]', el);

  // --- the market ------------------------------------------------------
  const KEYS = [[0, 60400], [3, 59820], [6, 60900], [8, 61600], [11, 61150], [15, 63900], [18, 62700], [20, 62050],
    [24, 64300], [27, 65600], [29, 65100], [31, 64500], [34, 63750], [35, 64150], [36, 63800], [37, 64700],
    [39, 65250], [41, 64950], [43, 65700], [45, 65550], [47, 66300], [49, 66050], [51, 66900], [53, 67380], [55, 67100]];
  const T = 37, END = 55;                                       // the trigger candle, the last
  const ENTRY = 64700, STOP = 63400, RISK = ENTRY - STOP, TARGET = ENTRY + 2 * RISK;
  const LEVEL = [63650, 64100], CEILING = 65750;
  const ACCOUNT = 10000, PCT = 1;
  const r = rand(7);
  const close = [];
  for (let i = 0; i <= END; i++) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let k = 0; k < KEYS.length - 1; k++) if (KEYS[k][0] <= i && KEYS[k + 1][0] >= i) { a = KEYS[k]; b = KEYS[k + 1]; break; }
    const t = b[0] === a[0] ? 0 : (i - a[0]) / (b[0] - a[0]);
    const exact = a[0] === i ? a[1] : b[0] === i ? b[1] : null;
    close.push(exact != null ? exact : lerp(a[1], b[1], t) + (r() - .5) * 260);
  }
  const force = { 3: { l: 59700 }, 15: { h: 64050 }, 20: { l: 61950 }, 27: { h: 65750 }, 34: { l: 63620 }, 36: { l: 63540 }, 37: { l: 63620, h: 64820 }, 53: { h: 67460 } };
  let prev = 60250;
  const candles = close.map((c, i) => {
    const o = prev; prev = c;
    let h = Math.max(o, c) + 40 + r() * 150, l = Math.min(o, c) - 40 - r() * 150;
    if (force[i]) { if (force[i].h) h = force[i].h; if (force[i].l) l = force[i].l; }
    return { o, c, h, l };
  });
  const SWINGS = [[3, 'l'], [15, 'h'], [20, 'l'], [27, 'h'], [34, 'l']];
  const size = ACCOUNT * PCT / 100 / RISK;                      // in coins
  const fmt = n => Math.round(n).toLocaleString('en-US');
  // a trader's colours, each with one job: green up and to the target, red
  // down and to the stop, blue for the level; gold is still the setup and
  // its trigger. They match --up, --dn and --lv in services.css.
  const UP = '#16b364', DN = '#e42313', LV = '#0e7a43', ACCENT_INK = '#0e7a43';

  // --- drawing -----------------------------------------------------------
  function tag(x, y, text, kind = '', anchor = 'start') {
    const w = text.length * 6.7 + 16, h = 22;
    const x0 = anchor === 'end' ? -w : anchor === 'middle' ? -w / 2 : 0;
    return `<g class="tag ${kind}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">` +
      `<rect x="${x0.toFixed(1)}" y="${-h / 2}" width="${w.toFixed(1)}" height="${h}"/>` +
      `<text x="${(x0 + 8).toFixed(1)}" y="4">${text}</text></g>`;
  }

  function render() {
    const W = Math.max(320, box.clientWidth), H = Math.max(240, box.clientHeight);
    const narrow = W < 560;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.classList.toggle('is-narrow', narrow);
    const padL = narrow ? 10 : 22, padR = narrow ? 58 : 74, padT = narrow ? 18 : 26, padB = narrow ? 18 : 26;
    const slots = END + 1 + (narrow ? 3 : 13);                     // room on the right for the labels
    const cw = (W - padL - padR) / slots;
    const LO = 59300, HI = 68100;
    const x = i => padL + (i + .5) * cw;
    const y = p => padT + (HI - p) / (HI - LO) * (H - padT - padB);
    const right = W - padR;
    let s = '';

    // grid and axis
    s += '<g class="grid">';
    for (let p = 60000; p <= 68000; p += 1000) s += `<line x1="${padL}" x2="${right}" y1="${y(p).toFixed(1)}" y2="${y(p).toFixed(1)}"/>`;
    s += '</g><g class="axis">';
    for (let p = 60000; p <= 68000; p += (narrow ? 2000 : 1000)) s += `<text x="${right + 10}" y="${(y(p) + 4).toFixed(1)}">${fmt(p)}</text>`;
    s += '</g>';

    // 2: the levels (drawn under the candles)
    s += '<g class="L" data-l="2">' +
      `<rect x="${x(8).toFixed(1)}" y="${y(LEVEL[1]).toFixed(1)}" width="${(right - x(8)).toFixed(1)}" height="${(y(LEVEL[0]) - y(LEVEL[1])).toFixed(1)}" fill="rgba(47,106,216,.09)"/>` +
      `<line class="draw" x1="${x(8).toFixed(1)}" x2="${right}" y1="${y(LEVEL[1]).toFixed(1)}" y2="${y(LEVEL[1]).toFixed(1)}" stroke="${LV}" stroke-width="1.3" stroke-dasharray="3 4"/>` +
      `<line x1="${x(8).toFixed(1)}" x2="${right}" y1="${y(LEVEL[0]).toFixed(1)}" y2="${y(LEVEL[0]).toFixed(1)}" stroke="${LV}" stroke-width="1" stroke-dasharray="3 4" opacity=".55"/>` +
      `<line x1="${x(24).toFixed(1)}" x2="${right}" y1="${y(CEILING).toFixed(1)}" y2="${y(CEILING).toFixed(1)}" stroke="#a3a3a3" stroke-width="1" stroke-dasharray="2 5"/>` +
      tag(right - 6, y((LEVEL[0] + LEVEL[1]) / 2), narrow ? 'Level' : 'Level · the old high', 'tag--line tag--lv', 'end') +
      '</g>';

    // 4: the setup
    const sx0 = x(28) - cw * .7, sx1 = x(36) + cw * .7;
    const sTop = Math.max(...candles.slice(28, 37).map(c => c.h)), sBot = Math.min(...candles.slice(28, 37).map(c => c.l));
    s += '<g class="L" data-l="4">' +
      `<rect x="${sx0.toFixed(1)}" y="${(y(sTop) - 8).toFixed(1)}" width="${(sx1 - sx0).toFixed(1)}" height="${(y(sBot) - y(sTop) + 16).toFixed(1)}" fill="rgba(22,179,100,.12)" stroke="${ACCENT_INK}" stroke-width="1" stroke-dasharray="4 4"/>` +
      tag(sx0 + 12, y(sTop) - 38, narrow ? 'Pullback' : 'Pullback into the level', 'tag--brand-green') +
      '</g>';

    // 7: the reward and the risk, as boxes from the trigger on
    const bx = x(T) - cw * .5;
    s += '<g class="L" data-l="7">' +
      `<rect x="${bx.toFixed(1)}" y="${y(TARGET).toFixed(1)}" width="${(right - bx).toFixed(1)}" height="${(y(ENTRY) - y(TARGET)).toFixed(1)}" fill="rgba(18,162,111,.13)"/>` +
      `<rect x="${bx.toFixed(1)}" y="${y(ENTRY).toFixed(1)}" width="${(right - bx).toFixed(1)}" height="${(y(STOP) - y(ENTRY)).toFixed(1)}" fill="rgba(224,74,63,.12)"/>` +
      `<line x1="${bx.toFixed(1)}" x2="${right}" y1="${y(TARGET).toFixed(1)}" y2="${y(TARGET).toFixed(1)}" stroke="${UP}" stroke-width="1.4"/>` +
      `<line x1="${bx.toFixed(1)}" x2="${right}" y1="${y(ENTRY).toFixed(1)}" y2="${y(ENTRY).toFixed(1)}" stroke="#0a0a0a" stroke-width="1.2"/>` +
      tag(right - 6, y(TARGET) - 14, narrow ? 'Target · 2R' : `Target ${fmt(TARGET)} · 2R`, 'tag--up', 'end') +
      tag(right - 6, y(ENTRY) - 14, narrow ? 'Entry' : `Entry ${fmt(ENTRY)}`, '', 'end') +
      (narrow ? '' : `<text class="note note--dn" x="${(bx + cw * 3).toFixed(1)}" y="${(y(STOP) - 7).toFixed(1)}">1R</text>` +
        `<text class="note note--up" x="${(bx + cw * 3).toFixed(1)}" y="${(y(TARGET) + 16).toFixed(1)}">2R</text>`) +
      '</g>';

    // the candles
    s += '<g class="cds">';
    const bw = Math.max(2, cw * .56);
    candles.forEach((c, i) => {
      const up = c.c >= c.o;
      const cls = `cd ${up ? 'up' : 'dn'}${i > T ? ' fut' : ''}${i === T ? ' trig' : ''}`;
      const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
      s += `<g class="${cls}" style="--i:${i}"><line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${y(c.h).toFixed(1)}" y2="${y(c.l).toFixed(1)}"/>` +
        `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.2, bot - top).toFixed(1)}"/></g>`;
    });
    s += '</g>';

    // 1: the structure, through the swings
    const sw = SWINGS.map(([i, k]) => [x(i), y(k === 'h' ? candles[i].h : candles[i].l) + (k === 'h' ? -6 : 6), k]);
    s += '<g class="L" data-l="1">' +
      `<polyline class="draw" points="${sw.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="#0a0a0a" stroke-width="1.4" stroke-linejoin="round"/>` +
      sw.map(([px, py, k], j) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="#fff" stroke="#0a0a0a" stroke-width="1.2"/>` +
        (j ? `<text class="note" x="${px.toFixed(1)}" y="${(k === 'h' ? py - 10 : py + 18).toFixed(1)}" text-anchor="middle">${k === 'h' ? 'HH' : 'HL'}</text>` : '')).join('') +
      '</g>';

    // 3: the bias, a rising floor under the lows
    const a = [3, candles[3].l], b = [34, candles[34].l], slope = (b[1] - a[1]) / (b[0] - a[0]);
    const tx0 = 1, tx1 = END + (narrow ? 1 : 3);
    s += '<g class="L" data-l="3">' +
      `<line class="draw" x1="${x(tx0).toFixed(1)}" y1="${y(a[1] + slope * (tx0 - a[0]) - 120).toFixed(1)}" x2="${x(tx1).toFixed(1)}" y2="${y(a[1] + slope * (tx1 - a[0]) - 120).toFixed(1)}" stroke="#16b364" stroke-width="2.4" stroke-linecap="round"/>` +
      tag(x(9), y(a[1] + slope * (9 - a[0]) - 120) + 22, 'Bias · long only', 'tag--brand-green') +
      '</g>';

    // 5: the trigger
    const tc = candles[T];
    s += '<g class="L" data-l="5">' +
      `<circle class="pulse" cx="${x(T).toFixed(1)}" cy="${y(tc.c).toFixed(1)}" r="7" fill="none" stroke="#16b364" stroke-width="1.5"/>` +
      tag(x(T) + cw, y(tc.l) + 34, narrow ? 'Confirmed' : 'Engulfing close', '', 'start') +
      '</g>';

    // 6: the stop
    s += '<g class="L" data-l="6">' +
      `<line class="draw" x1="${bx.toFixed(1)}" x2="${right}" y1="${y(STOP).toFixed(1)}" y2="${y(STOP).toFixed(1)}" stroke="${DN}" stroke-width="1.5" stroke-dasharray="6 4"/>` +
      tag(right - 6, y(STOP) + 16, `Stop ${fmt(STOP)}`, 'tag--line tag--dn', 'end') +
      '</g>';

    // 8: the size, worked out in the corner
    const cx0 = narrow ? 10 : padL + 16, cy0 = narrow ? 14 : padT + 12, cwid = narrow ? 188 : 244;
    const rows = [['Account', fmt(ACCOUNT)], [`Risk ${PCT}%`, fmt(ACCOUNT * PCT / 100), 1], ['Stop distance', fmt(RISK), 1], ['Size', size.toFixed(3) + ' BTC']];
    s += `<g class="L anat__card" data-l="8"><rect x="${cx0}" y="${cy0}" width="${cwid}" height="${rows.length * 24 + 46}" fill="#fff" stroke="#0a0a0a" stroke-width="1"/>` +
      `<text x="${cx0 + 14}" y="${cy0 + 22}" fill="#a3a3a3" font-size="11">HOW MUCH</text>` +
      rows.map(([k, v, risk], i) => `<text x="${cx0 + 14}" y="${cy0 + 48 + i * 24}" fill="#454545" font-size="12">${k}</text>` +
        `<text x="${cx0 + cwid - 14}" y="${cy0 + 48 + i * 24}" text-anchor="end" fill="${risk ? '#c81e10' : '#0a0a0a'}" font-size="13"${i === rows.length - 1 ? ' font-weight="600"' : ''}>${v}</text>`).join('') +
      `<line x1="${cx0 + 14}" x2="${cx0 + cwid - 14}" y1="${cy0 + 36 + (rows.length - 1) * 24 - 2}" y2="${cy0 + 36 + (rows.length - 1) * 24 - 2}" stroke="#d9d9d9"/>` +
      '</g>';

    // 9: the result
    s += '<g class="L" data-l="9">' + tag(x(53), y(candles[53].h) - 26, 'Target hit · +2R', 'tag--up', 'middle') + '</g>';

    // the chart's name
    s += `<text class="note" x="${right}" y="${H - 8}" text-anchor="end" fill="#a3a3a3">BTC / USD · 4h · illustrative</text>`;

    svg.innerHTML = s;
    $$('.draw', svg).forEach(d => { d.style.setProperty('--len', Math.ceil(d.getTotalLength ? d.getTotalLength() : 2000)); });
  }

  const layers = () => $$('.L', svg);
  const futs = () => $$('.cd.fut', svg);


  part({
    top: 0, h: 0, step: null, shown: -1, end: null, L: [], F: [], in: false,
    measure() {
      this.top = pageTop(el);
      this.h = el.offsetHeight;
      render();
      this.L = layers(); this.F = futs();
      this.step = null; this.shown = -1; this.end = null;
    },
    frame(y) {
      const vh = B3.vh;
      if (y + vh < this.top || y > this.top + this.h) return;
      if (!this.in && y + vh * .75 > this.top) { this.in = true; el.classList.add('is-in'); }   // the candles draw in as it arrives
      const s = clamp((y - this.top) / vh, 0, (this.h - vh) / vh);
      const span = (this.h - vh) / vh;                           // 4.2 on a desktop
      const LEAD = .25, PLAY = .55, HOLD = .4;                   // before the first decision, the trade playing out, the end held
      const unit = (span - LEAD - .05 - PLAY - HOLD) / 8;        // each decision's share: about a third of a screen
      const step = s < LEAD ? -1 : Math.min(7, Math.floor((s - LEAD) / unit));
      const play = clamp((s - LEAD - unit * 8 - .05) / PLAY, 0, 1);
      const end = play >= 1 && s > span - HOLD * .8;

      if (step !== this.step) {
        this.step = step;
        items.forEach((it, i) => { it.classList.toggle('is-on', i === step); it.classList.toggle('is-done', i < step); });
        for (let n = 1; n <= 8; n++) el.classList.toggle('s' + n, step >= n - 1);
        this.L.forEach(g => { const n = +g.dataset.l; if (n <= 8) g.classList.toggle('is-on', step >= n - 1); });
        if (stepOut) stepOut.textContent = step < 0 ? '00' : String(step + 1).padStart(2, '0');
      }
      const shown = reduced ? (play > 0 ? this.F.length : 0) : Math.round(play * this.F.length);
      if (shown !== this.shown) {
        this.shown = shown;
        this.F.forEach((c, i) => c.classList.toggle('is-shown', i < shown));
        const res = this.L.find(g => g.dataset.l === '9');
        if (res) res.classList.toggle('is-on', shown >= this.F.length - 2);
      }
      if (end !== this.end) { this.end = end; el.classList.toggle('is-end', end); }
      if (bar) bar.style.transform = `scaleX(${clamp(s / span, 0, 1).toFixed(4)})`;
    },
  });
})();
