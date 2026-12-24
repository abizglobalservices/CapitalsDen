/* ======================================================================
   Desk Tools: the desk itself. Four instruments that work:

     Position size     the size that makes the stop cost a fixed share of
                       the account
     Risk to reward    the multiple of the risk a target pays, and the win
                       rate that breaks even at it
     Liquidation       where an isolated-margin position is closed, and
                       whether the stop comes first
     Journal           trades written down in R, with the running curve

   Everything is worked out in the page; nothing is sent anywhere. The
   journal keeps its entries in this browser only (localStorage), starting
   from six sample trades that say they are samples.
   ====================================================================== */
(() => {
  'use strict';
  const app = document.querySelector('[data-desk]');
  if (!app) return;
  const { $, $$, clamp, easeOut, reduced } = B3;
  // the calculators' forms work as they are typed in: Enter sends nothing
  app.addEventListener('submit', e => e.preventDefault());

  // --- numbers ---------------------------------------------------------
  const num = v => {
    const n = parseFloat(String(v).replace(/[,\s$%×x]/gi, ''));
    return Number.isFinite(n) ? n : NaN;
  };
  const group = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const price = n => group(n, Math.abs(n) >= 1000 ? 0 : Math.abs(n) >= 10 ? 2 : 4);
  const qty = n => (n >= 1000 ? group(n, 0) : n >= 10 ? group(n, 2) : n >= 1 ? group(n, 3) : n.toPrecision(3));
  const money = n => '$' + group(n, Math.abs(n) >= 100 ? 0 : 2);
  const pctf = (n, d = 2) => group(n, d) + '%';

  // A big number that counts to its new value rather than jumping.
  function tween(el, to, fmt, unit) {
    if (!el) return;
    const from = el._v != null && Number.isFinite(el._v) ? el._v : to;
    el._v = to;
    cancelAnimationFrame(el._a);
    const draw = v => { el.innerHTML = (Number.isFinite(v) ? fmt(v) : '—') + (unit ? `<small>${unit}</small>` : ''); };
    if (reduced || !Number.isFinite(to) || !Number.isFinite(from) || from === to) { draw(to); return; }
    const t0 = performance.now();
    (function step(now) {
      const t = clamp((now - t0) / 520, 0, 1);
      draw(from + (to - from) * easeOut(t));
      if (t < 1) el._a = requestAnimationFrame(step);
    })(t0);
  }
  const put = (el, html) => { if (el && el.innerHTML !== html) el.innerHTML = html; };

  // --- tabs ------------------------------------------------------------
  const tabs = $$('.desk__tab', app), panels = $$('.desk__panel', app), ink = $('.desk__ink', app);
  function select(i, focus) {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    ink.style.translate = `${i * 100}% 0`;
    if (focus) tabs[i].focus();
    const run = panels[i]._run;
    if (run) run();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select((i + d + tabs.length) % tabs.length, true);
    });
  });

  // Inputs: numbers with thousands separators, tidied when they lose focus.
  function wire(panel, run) {
    panel._run = run;
    $$('input[data-n]', panel).forEach(inp => {
      inp.addEventListener('input', run);
      inp.addEventListener('blur', () => {
        const n = num(inp.value);
        if (Number.isFinite(n) && inp.dataset.n !== 'raw') inp.value = n >= 1000 ? group(n, n % 1 ? 2 : 0) : String(n);
      });
    });
    $$('.desk__seg', panel).forEach(seg => {
      $$('button', seg).forEach(b => b.addEventListener('click', () => {
        seg.dataset.v = b.dataset.v;
        $$('button', seg).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        run();
      }));
    });
    run();
  }
  const val = (panel, name) => num($(`[name="${name}"]`, panel).value);
  const seg = (panel) => ($('.desk__seg', panel) || {}).dataset?.v || 'long';

  // --- drawing helpers ------------------------------------------------------
  function sizeOf(svg) {
    const b = svg.parentElement.getBoundingClientRect();
    const W = Math.max(160, b.width), H = Math.max(200, b.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    return [W, H];
  }
  const T = (x, y, s, cls = 'lbl', anchor = 'start') => `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}">${s}</text>`;

  // A price ladder: levels by price, top to bottom, with boxes between.
  function ladder(svg, levels, boxes) {
    const [W, H] = sizeOf(svg);
    const ps = levels.map(l => l.p).filter(Number.isFinite);
    if (!ps.length) { svg.innerHTML = ''; return; }
    let hi = Math.max(...ps), lo = Math.min(...ps);
    const pad = (hi - lo) * .12 || hi * .01;
    hi += pad; lo -= pad;
    const top = 14, bot = H - 14, y = p => top + (hi - p) / (hi - lo) * (bot - top);
    const x0 = 0, x1 = W * .52;
    let s = '';
    boxes.forEach(b => {
      if (!Number.isFinite(b.a) || !Number.isFinite(b.b)) return;
      const ya = y(Math.max(b.a, b.b)), yb = y(Math.min(b.a, b.b));
      s += `<rect class="box" x="${x0}" y="${ya.toFixed(1)}" width="${x1.toFixed(1)}" height="${Math.max(1, yb - ya).toFixed(1)}" fill="${b.fill}"${b.stroke ? ` stroke="${b.stroke}"` : ''}/>`;
      if (b.label) s += T(x0 + 10, (ya + yb) / 2 + 4, b.label, 'lbl');
    });
    levels.forEach(l => {
      if (!Number.isFinite(l.p)) return;
      const yy = y(l.p);
      s += `<line x1="${x0}" x2="${(x1 + 12).toFixed(1)}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${l.color || '#0a0a0a'}" stroke-width="${l.w || 1.2}"${l.dash ? ` stroke-dasharray="${l.dash}"` : ''}/>`;
      if (l.name) s += T(x1 + 18, yy - 3, l.name, 'lbl lbl--m') + T(x1 + 18, yy + 11, price(l.p), 'lbl');
    });
    svg.innerHTML = s;
  }

  // --- 01 position size --------------------------------------------------
  const pSize = $('[data-tool="size"]', app);
  if (pSize) {
    const o = n => $(`[data-o="${n}"]`, pSize), svg = $('.desk__viz svg', pSize);
    wire(pSize, () => {
      const acc = val(pSize, 'account'), rp = val(pSize, 'risk'), e = val(pSize, 'entry'), st = val(pSize, 'stop');
      const dist = Math.abs(e - st), riskUsd = acc * rp / 100;
      const ok = acc > 0 && rp > 0 && e > 0 && st > 0 && dist > 0;
      const size = ok ? riskUsd / dist : NaN, value = size * e, lev = value / acc;
      tween(o('size'), size, qty, 'units');
      put(o('risk'), ok ? money(riskUsd) : '—');
      put(o('value'), ok ? money(value) : '—');
      put(o('dist'), ok ? pctf(dist / e * 100) : '—');
      const say = o('say');
      if (!ok) { say.className = 'desk__say is-warn'; put(say, 'Enter a balance, a risk, an entry and a stop that is not the entry.'); }
      else {
        const side = st < e ? 'long' : 'short';
        let msg = `A ${side}. Stopped out, you lose <b>${money(riskUsd)}</b>, ${pctf(rp, rp % 1 ? 2 : 0)} of the account.`;
        msg += lev <= 1 ? ` The position is worth <b>${money(value)}</b>, less than the account, so it needs no leverage.`
          : ` The position is worth <b>${money(value)}</b>, so it needs at least <b>${group(lev, 1)}×</b> leverage.`;
        say.className = 'desk__say' + (lev > 10 ? ' is-warn' : '');
        if (lev > 10) msg += ' A stop this tight makes the position large: check where liquidation sits.';
        put(say, msg);
      }
      // the account, and the part of it the trade risks
      const [W, H] = sizeOf(svg);
      const bw = Math.min(92, W * .34), gap = Math.min(44, W * .12), top = 22, bh = H - 44;
      const rh = ok ? Math.max(2, bh * clamp(rp / 100, 0, 1)) : 0;
      const vh2 = ok ? bh * clamp(lev, 0, 1) : 0;
      let s = `<rect x="0" y="${top}" width="${bw}" height="${bh}" fill="#f4f4f4" stroke="#0a0a0a" stroke-width="1"/>` +
        `<rect class="box" x="0" y="${top}" width="${bw}" height="${rh.toFixed(1)}" fill="#16b364"/>` +
        T(0, top - 8, 'ACCOUNT', 'lbl lbl--m') + T(0, H - 6, ok ? money(acc) : '—') +
        T(bw + 10, top + Math.max(rh, 2) + 4, ok ? `risk ${pctf(rp, rp % 1 ? 2 : 0)}` : '', 'lbl');
      const x2 = bw + gap + 40;
      if (x2 + bw <= W + 1) {
        s += `<rect x="${x2}" y="${top}" width="${bw}" height="${bh}" fill="none" stroke="#d9d9d9" stroke-dasharray="3 4"/>` +
          `<rect class="box" x="${x2}" y="${(top + bh - vh2).toFixed(1)}" width="${bw}" height="${vh2.toFixed(1)}" fill="#0a0a0a"/>` +
          T(x2, top - 8, 'POSITION', 'lbl lbl--m') + T(x2, H - 6, ok ? (lev > 1 ? `${group(lev, 1)}× the account` : `${pctf(lev * 100, 0)} of it`) : '—');
      }
      svg.innerHTML = s;
    });
  }

  // --- 02 risk to reward ---------------------------------------------------
  const pRatio = $('[data-tool="ratio"]', app);
  if (pRatio) {
    const o = n => $(`[data-o="${n}"]`, pRatio), svg = $('.desk__viz svg', pRatio);
    wire(pRatio, () => {
      const e = val(pRatio, 'entry'), st = val(pRatio, 'stop'), tg = val(pRatio, 'target');
      const long = st < e, risk = Math.abs(e - st), reward = long ? tg - e : e - tg;
      const ok = e > 0 && st > 0 && tg > 0 && risk > 0 && reward > 0;
      const R = ok ? reward / risk : NaN, be = ok ? 100 / (1 + R) : NaN;
      tween(o('r'), R, v => group(v, 2), 'R');
      put(o('side'), ok ? (long ? 'Long' : 'Short') : '—');
      put(o('be'), ok ? pctf(be, 0) : '—');
      put(o('reward'), ok ? price(reward) : '—');
      const say = o('say');
      if (!ok) { say.className = 'desk__say is-warn'; put(say, 'The target has to sit on the other side of the entry from the stop.'); }
      else {
        say.className = 'desk__say' + (R < 2 ? ' is-warn' : '');
        put(say, `Risking <b>${price(risk)}</b> a unit to make <b>${price(reward)}</b>. At ${group(R, 2)}R you break even winning <b>${pctf(be, 0)}</b> of the time. ` +
          (R < 2 ? 'Under 2R, the method skips the trade.' : 'It clears the 2R bar.'));
      }
      ladder(svg, [
        { name: 'TARGET', p: tg, color: '#0e7a43' },
        { name: 'ENTRY', p: e },
        { name: 'STOP', p: st, dash: '5 4' },
      ], ok ? [
        { a: e, b: tg, fill: 'rgba(22,179,100,.28)', label: `${group(R, 2)}R` },
        { a: st, b: e, fill: 'rgba(25,24,24,.1)', label: '1R' },
      ] : []);
    });
  }

  // --- 03 liquidation ----------------------------------------------------
  const pLiq = $('[data-tool="liq"]', app);
  if (pLiq) {
    const o = n => $(`[data-o="${n}"]`, pLiq), svg = $('.desk__viz svg', pLiq);
    wire(pLiq, () => {
      const side = seg(pLiq), e = val(pLiq, 'entry'), L = val(pLiq, 'lev'), mm = val(pLiq, 'mm') / 100, st = val(pLiq, 'stop');
      const ok = e > 0 && L >= 1 && mm >= 0 && mm < 1;
      const liq = !ok ? NaN : side === 'long' ? e * (1 - 1 / L + mm) : e * (1 + 1 / L - mm);
      tween(o('liq'), liq, price, 'USD');
      put(o('dist'), ok ? pctf(Math.abs(e - liq) / e * 100) : '—');
      put(o('margin'), ok ? pctf(100 / L, L > 50 ? 2 : 1) : '—');
      const hasStop = Number.isFinite(st) && st > 0;
      put(o('stopd'), ok && hasStop ? pctf(Math.abs(e - st) / e * 100) : '—');
      const say = o('say');
      if (!ok) { say.className = 'desk__say is-warn'; put(say, 'Enter an entry, leverage of 1× or more and a maintenance margin under 100%.'); }
      else if (side === 'long' && L <= 1) { say.className = 'desk__say'; put(say, 'At 1× a long cannot be liquidated in any practical sense: the price would have to fall to almost nothing.'); }
      else if (!hasStop) { say.className = 'desk__say is-warn'; put(say, `Liquidation sits <b>${pctf(Math.abs(e - liq) / e * 100)}</b> from the entry. Set a stop: without one, this is where the trade ends.`); }
      else {
        const wrongSide = side === 'long' ? st >= e : st <= e;
        const first = side === 'long' ? st > liq : st < liq;
        if (wrongSide) { say.className = 'desk__say is-warn'; put(say, `For a ${side}, the stop belongs ${side === 'long' ? 'below' : 'above'} the entry.`); }
        else if (first) {
          say.className = 'desk__say';
          put(say, `The stop at <b>${price(st)}</b> is reached before liquidation at <b>${price(liq)}</b>, with <b>${pctf(Math.abs(st - liq) / e * 100)}</b> to spare. The stop decides this trade, as it should.`);
        } else {
          say.className = 'desk__say is-warn';
          put(say, `The stop is past liquidation: the exchange would close the position at <b>${price(liq)}</b> before the stop at ${price(st)} is reached. Lower the leverage until the stop comes first.`);
        }
      }
      const lv = [{ name: 'ENTRY', p: e }];
      if (hasStop) lv.push({ name: 'STOP', p: st, dash: '5 4' });
      lv.push({ name: 'LIQUIDATION', p: liq, color: '#0e7a43', w: 2 });
      const far = side === 'long' ? Math.min(liq, hasStop ? st : liq) - Math.abs(e - liq) * .25 : Math.max(liq, hasStop ? st : liq) + Math.abs(e - liq) * .25;
      ladder(svg, lv.concat([{ name: '', p: far, color: 'transparent' }]), ok ? [
        { a: liq, b: far, fill: 'url(#desk-hatch)' },
        { a: e, b: hasStop ? st : e, fill: 'rgba(25,24,24,.08)' },
      ] : []);
      svg.insertAdjacentHTML('afterbegin', '<defs><pattern id="desk-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgba(22,179,100,.18)"/><line x1="0" y1="0" x2="0" y2="7" stroke="#12995a" stroke-width="1.4"/></pattern></defs>');
    });
  }

  // --- 04 journal ----------------------------------------------------------
  const pJr = $('[data-tool="journal"]', app);
  if (pJr) {
    const KEY = 'cd-journal-v1';
    const SAMPLE = [
      { m: 'BTC/USD', s: 'long', e: 61200, st: 60300, x: 63000 },
      { m: 'ETH/USD', s: 'long', e: 3420, st: 3350, x: 3350 },
      { m: 'SOL/USD', s: 'short', e: 182, st: 188, x: 170 },
      { m: 'XAU/USD', s: 'long', e: 2410, st: 2395, x: 2395 },
      { m: 'BTC/USD', s: 'long', e: 64700, st: 63400, x: 67300 },
      { m: 'ETH/USD', s: 'short', e: 3610, st: 3680, x: 3540 },
    ];
    const load = () => {
      try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.list)) return d; } catch (e) { /* private window */ }
      return { list: SAMPLE.slice(), sample: true };
    };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* not kept */ } };
    let state = load(), fresh = -1;
    const R = t => (t.s === 'long' ? (t.x - t.e) / (t.e - t.st) : (t.e - t.x) / (t.st - t.e));
    const listEl = $('.jr__list', pJr), curve = $('.jr__curve svg', pJr), note = $('[data-o="sample"]', pJr);
    const o = n => $(`[data-o="${n}"]`, pJr);

    function draw() {
      const rs = state.list.map(R);
      const n = rs.length, wins = rs.filter(v => v > 0).length, total = rs.reduce((a, b) => a + b, 0);
      put(o('n'), String(n));
      put(o('win'), n ? pctf(wins / n * 100, 0) : '—');
      put(o('exp'), n ? (total / n >= 0 ? '+' : '−') + group(Math.abs(total / n), 2) + 'R' : '—');
      tween(o('total'), n ? total : NaN, v => (v >= 0 ? '+' : '−') + group(Math.abs(v), 2), 'R');
      note.hidden = !state.sample;
      listEl.innerHTML = n ? state.list.map((t, i) => {
        const r = rs[i];
        return `<li class="jr__item${i === fresh ? ' is-new' : ''}"><span>${String(i + 1).padStart(2, '0')}</span><span>${t.m}</span><span class="side">${t.s}</span>` +
          `<span>${price(t.e)}</span><span>${price(t.st)}</span><span>${price(t.x)}</span>` +
          `<span class="r${r > 0 ? ' pos' : ''}">${r >= 0 ? '+' : '−'}${group(Math.abs(r), 2)}R</span>` +
          `<button type="button" data-del="${i}" aria-label="Remove trade ${i + 1}">×</button></li>`;
      }).reverse().join('') : '<li class="jr__empty">No trades yet. Add the last one you took, in R.</li>';
      fresh = -1;
      // the running total, in R
      const [W, H] = sizeOf(curve);
      const cum = [0];
      rs.forEach(v => cum.push(cum[cum.length - 1] + v));
      const lo = Math.min(0, ...cum), hi = Math.max(1, ...cum);
      const x = i => 8 + i / Math.max(1, cum.length - 1) * (W - 70), y = v => 10 + (hi - v) / (hi - lo || 1) * (H - 20);
      let s = `<line x1="0" x2="${W - 56}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="#d9d9d9" stroke-dasharray="3 4"/>` + T(W - 50, y(0) + 4, '0R', 'lbl lbl--m');
      if (cum.length > 1) {
        s += `<polyline points="${cum.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}" fill="none" stroke="#0a0a0a" stroke-width="1.6" stroke-linejoin="round"/>`;
        s += cum.slice(1).map((v, i) => `<circle cx="${x(i + 1).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.2" fill="${rs[i] > 0 ? '#16b364' : '#fff'}" stroke="#0a0a0a" stroke-width="1.1"/>`).join('');
        const last = cum[cum.length - 1];
        s += T(W - 50, y(last) + 4, (last >= 0 ? '+' : '−') + group(Math.abs(last), 1) + 'R', 'lbl');
      }
      curve.innerHTML = s;
    }

    const form = $('.desk__form', pJr), msg = $('[data-o="msg"]', pJr);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = { m: ($('[name="market"]', pJr).value || 'Trade').trim().slice(0, 16), s: seg(pJr), e: val(pJr, 'jentry'), st: val(pJr, 'jstop'), x: val(pJr, 'jexit') };
      const good = [t.e, t.st, t.x].every(v => Number.isFinite(v) && v > 0) && (t.s === 'long' ? t.st < t.e : t.st > t.e);
      if (!good) { put(msg, `Needs an entry, a stop ${t.s === 'long' ? 'below' : 'above'} it and an exit.`); return; }
      put(msg, '');
      if (state.sample) state = { list: [], sample: false };
      state.list.push(t);
      fresh = state.list.length - 1;
      save();
      draw();
    });
    listEl.addEventListener('click', e => {
      const b = e.target.closest('[data-del]');
      if (!b) return;
      state.list.splice(+b.dataset.del, 1);
      state.sample = false;
      save();
      draw();
    });
    $('[data-clear]', pJr).addEventListener('click', () => { state = { list: [], sample: false }; save(); draw(); });
    $('[data-samples]', pJr).addEventListener('click', () => { state = { list: SAMPLE.slice(), sample: true }; save(); draw(); });
    wire(pJr, draw);
  }

  // The drawings follow the window's size.
  B3.part({ measure() { const open = panels.find(p => !p.hidden); if (open && open._run) open._run(); } });
  select(0);
})();
