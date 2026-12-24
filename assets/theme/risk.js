/* ======================================================================
   Capital Consulting: capital against risk. An illustrative book of six
   holdings, shown two ways: what share of the capital each one is, and
   what share of the risk. Risk here is weight times volatility, which
   ignores correlation; it is enough to show why a review measures the
   second before it trusts the first. The rows re-sort as the view
   changes, and the one whose share grows most turns gold.
   ====================================================================== */
(() => {
  'use strict';
  const el = document.querySelector('.risk');
  if (!el) return;
  const { $, $$, clamp, easeOut, part, reduced } = B3;

  const BOOK = [
    { name: 'Bitcoin', tick: 'BTC', w: 30, vol: 55 },
    { name: 'Ether', tick: 'ETH', w: 15, vol: 70 },
    { name: 'Solana', tick: 'SOL', w: 10, vol: 95 },
    { name: 'gold', tick: 'XAU', w: 25, vol: 15 },
    { name: 'Silver', tick: 'XAG', w: 10, vol: 28 },
    { name: 'Cash', tick: 'USD', w: 10, vol: 1 },
  ];
  const total = BOOK.reduce((t, b) => t + b.w * b.vol, 0);
  BOOK.forEach(b => { b.risk = b.w * b.vol / total * 100; });
  const hot = BOOK.reduce((a, b) => (b.risk / b.w > a.risk / a.w ? b : a));
  const SCALE = 40;                                              // a full bar is 40%

  const INSIGHT = {
    capital: 'By capital, this book looks balanced: a quarter in gold, a tenth in cash, and the rest across three coins.',
    risk: `By risk, it is not. ${hot.name} is a tenth of the capital and ${Math.round(hot.risk)}% of the risk; gold is a quarter of the capital and ${Math.round(BOOK[3].risk)}% of the risk.`,
  };

  const rowsEl = $('.risk__rows', el), sw = $('.risk__switch', el), btns = $$('button', sw), say = $('.risk__insight p', el);
  rowsEl.innerHTML = BOOK.map(b => `<li class="risk__row"><span class="risk__name">${b.name}<small>${b.tick}</small></span>` +
    '<span class="risk__track"><span class="risk__fill"></span></span><span class="risk__pct">0%</span></li>').join('');
  const rows = $$('.risk__row', rowsEl);
  const shown = BOOK.map(() => 0);
  let view = null, touched = false, anim = 0;

  function set(v) {
    if (v === view) return;
    view = v;
    sw.dataset.view = v;
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    const key = v === 'risk' ? 'risk' : 'w';
    const order = BOOK.map((b, i) => i).sort((a, b) => BOOK[b][key] - BOOK[a][key]);
    order.forEach((bi, rank) => rows[bi].style.setProperty('--r', rank));
    rows.forEach((row, i) => {
      $('.risk__fill', row).style.transform = `scaleX(${clamp(BOOK[i][key] / SCALE, 0, 1).toFixed(4)})`;
      row.classList.toggle('is-hot', v === 'risk' && BOOK[i] === hot);
    });
    // the percentages count to their new values
    const from = shown.slice(), to = BOOK.map(b => b[key]), t0 = performance.now();
    cancelAnimationFrame(anim);
    (function tick(now) {
      const t = reduced ? 1 : clamp((now - t0) / 1100, 0, 1), e = easeOut(t);
      rows.forEach((row, i) => {
        shown[i] = from[i] + (to[i] - from[i]) * e;
        $('.risk__pct', row).textContent = (shown[i] < 1 && to[i] < 1 ? shown[i].toFixed(1) : Math.round(shown[i])) + '%';
      });
      if (t < 1) anim = requestAnimationFrame(tick);
    })(t0);
    say.style.opacity = 0;
    setTimeout(() => { say.textContent = INSIGHT[v]; say.style.opacity = 1; }, reduced ? 0 : 260);
  }
  btns.forEach(b => b.addEventListener('click', () => { touched = true; set(b.dataset.v); }));

  // The rows are placed by rank, so the list holds its own height.
  part({
    measure() {
      const rh = B3.mobile ? 64 : Math.max(58, B3.u * .95);
      rowsEl.style.setProperty('--rh', rh + 'px');
      rows.forEach(r => r.style.setProperty('--rh', rh + 'px'));
      rowsEl.style.height = rh * BOOK.length + 'px';
    },
  });

  // Arrive by capital; if nobody has touched it, turn to risk a moment later.
  new IntersectionObserver((es, io) => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    set('capital');
    if (!reduced) setTimeout(() => { if (!touched) set('risk'); }, 2200);
  }, { threshold: .45 }).observe(el);
})();
