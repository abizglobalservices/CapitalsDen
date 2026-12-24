/* ======================================================================
   The store.
     the opening         one gold square grows, parts into four and opens
                         into the four windows' compositions; a window
                         widens as it is pointed at
     the ways to buy     a toggle swaps the price (rolling up, in the
                         serif), the numeral on the plate, the saving, the
                         note and where Purchase goes; the plate's gold
                         takes a breath as it changes
     the dock            the four collections, the one in view marked,
                         while the catalogue is on screen
     the sheet           a piece in full, from the right: its plate opening
                         again, its words, what it includes, and the same
                         choice, kept in step with its card; Esc, the veil
                         or Close shuts it, and #its-name opens it directly
     the checkout        in WordPress, Purchase opens a panel from the right:
                         with WooCommerce and Stripe's official plugin, it
                         says the checkout is opening and goes on to it; with
                         the Bullionite Store plugin, Stripe's own payment
                         form opens in it, and once paid a panel says how it
                         went; until either is set up, a word that the
                         checkout opens soon. On the static site Purchase is
                         a link
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, part, pageTop, reduced, glide } = B3;
  const S = B3.shapes;

  /* -------------------------------------------------- rolling the figures */
  const roll = (box, text, animate) => {
    if (!box) return;
    const cur = box.lastElementChild;
    if (cur && cur.textContent === text) return;
    if (!animate || reduced || !cur) { box.innerHTML = ''; const s = document.createElement('span'); s.textContent = text; box.appendChild(s); return; }
    $$('.is-out', box).forEach(o => o.remove());
    const next = document.createElement('span');
    next.textContent = text;
    next.className = 'is-in-roll';
    cur.className = 'is-out';
    box.appendChild(next);
    setTimeout(() => cur.remove(), 650);
  };
  // the picture catches the light as the choice changes
  const breathe = plate => {
    if (!plate || reduced) return;
    plate.classList.remove('is-sheen'); void plate.offsetWidth; plate.classList.add('is-sheen');
    clearTimeout(plate._sheen);
    plate._sheen = setTimeout(() => plate.classList.remove('is-sheen'), 1600);
  };

  /* ------------------------------------------------------ the ways to buy */
  const products = $$('main [data-product][data-variants]');   // the cards and the Moment; not their Purchase links
  const plateOf = el => $('.st-plate', el) || $('.st-plate', el.closest('section'));
  const vars = el => (el._vars = el._vars || JSON.parse(el.dataset.variants || '[]'));

  // set the choice i on a product's card and, when it is open, in the sheet
  function choose(el, i, animate) {
    el._v = i;
    const scopes = [el];
    if (sheet.el === el) scopes.push(sheet.buy, sheet.panel);
    scopes.forEach(sc => paint(sc, vars(el)[i], i, animate));
    if (animate) breathe(plateOf(el));
    if (animate && sheet.el === el) breathe($('.st-plate', sheet.plate));
  }
  function paint(sc, x, i, animate) {
    const seg = $('.st-seg', sc);
    if (seg) {
      seg.style.setProperty('--v', i);
      $$('button', seg).forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    }
    roll($('[data-price]', sc), x.price, animate);
    const was = $('[data-was]', sc);
    if (was) was.textContent = x.was;
    const sv = $('[data-save]', sc);
    if (sv) { sv.hidden = !x.save; sv.textContent = x.save; }
    const note = $('[data-note]', sc);
    if (note) note.textContent = x.note;
    const buy = $('[data-buy]', sc);
    if (buy) { buy.href = x.href; buy.dataset.way = x.way; $('[data-cta]', buy).textContent = x.cta; }
    const count = $('[data-qty]', sc), unit = $('[data-unit]', sc);
    if (count) count.textContent = x.n;
    if (unit) unit.textContent = x.unit;
    const plate = sc === sheet.panel ? $('.st-plate', sheet.plate) : sc.classList && sc.classList.contains('st-card') ? $('.st-plate', sc) : null;
    const n = plate ? $('[data-n]', plate) : sc.closest && sc.closest('section') && $('[data-n]', sc.closest('section'));
    roll(n, x.n, animate);
  }
  // a toggle, wherever it is: on a card, on the Moment, or in the sheet
  const segOwner = seg => (sheet.buy && sheet.buy.contains(seg) ? sheet.el : seg.closest('[data-product]'));
  document.addEventListener('click', e => {
    const b = e.target.closest('.st-seg button');
    if (!b) return;
    const el = segOwner(b.closest('.st-seg'));
    if (el && +b.dataset.v !== el._v) choose(el, +b.dataset.v, true);
  });
  document.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('.st-seg button');
    if (!b) return;
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const seg = b.closest('.st-seg'), bs = $$('button', seg), el = segOwner(seg);
    const i = (+b.dataset.v + d + bs.length) % bs.length;
    choose(el, i, true);
    bs[i].focus();
  });
  products.forEach(el => { el._v = 0; });

  /* ------------------------------------------------------ the opening windows */
  // One gold square grows in the middle of the four windows, parts into four
  // and glides to each window's centre, where it is exactly the square that
  // window's composition opens out of; the hand-over is invisible, then the
  // four open one after another, the plants print and the hairlines draw.
  const sh = $('.sh');
  if (sh) {
    const wins = $$('.sh__win', sh), row = $('.sh__row', sh), lead = $('.sh__lead', sh), rects = $$('rect', lead);
    const { clamp, lerp } = B3;
    wins.forEach(w => { w._paths = $$('.sh__art path', w); w._k = +w.dataset.comp; S.draw(w._paths, S.bloom(w._k, reduced ? 1 : 0)); });
    // each window's square, in the row's own pixels
    const targets = () => {
      const r = row.getBoundingClientRect();
      return wins.map(w => {
        const m = $('svg', w).getScreenCTM(), c = new DOMPoint(S.CX, S.CY).matrixTransform(m);
        return { x: c.x - r.left, y: c.y - r.top, s: S.SQ * m.a };
      });
    };
    const finish = () => {
      sh.classList.add('is-on', 'is-lined', 'is-split', 'is-set');
      wins.forEach(w => { w.classList.add('is-lit'); S.draw(w._paths, S.bloom(w._k, 1)); });
    };
    const open = () => {
      if (reduced) { finish(); return; }
      sh.classList.add('is-on');
      const r = row.getBoundingClientRect(), T = targets();
      const cx = r.width / 2, cy = r.height / 2, s0 = Math.max(...T.map(t => t.s)) * 1.15;
      lead.style.visibility = 'visible';
      const t0 = performance.now();
      const step = now => {
        const t = now - t0;
        const grow = S.out3(clamp(t / 650, 0, 1)), sp = S.smoother(clamp((t - 560) / 950, 0, 1));
        rects.forEach((rc, i) => {
          const g = T[i], x = lerp(cx, g.x, sp), y = lerp(cy, g.y, sp), z = lerp(s0, g.s, sp) * grow;
          rc.setAttribute('x', (x - z / 2).toFixed(1)); rc.setAttribute('y', (y - z / 2).toFixed(1));
          rc.setAttribute('width', z.toFixed(1)); rc.setAttribute('height', z.toFixed(1));
        });
        if (t > 1000) sh.classList.add('is-lined');
        if (sp < 1) { requestAnimationFrame(step); return; }
        // the hand-over: each window's own square takes the lead's place, and opens
        sh.classList.add('is-split');
        lead.style.visibility = 'hidden';
        wins.forEach((w, i) => setTimeout(() => {
          w._stop = S.run(1900, s => S.draw(w._paths, S.bloom(w._k, s)));
          w.classList.add('is-lit');
        }, i * 110));
        setTimeout(() => sh.classList.add('is-set'), 1700);
      };
      requestAnimationFrame(step);
    };
    if (B3.root.classList.contains('is-ready')) setTimeout(open, 350);
    else new MutationObserver((m, o) => { if (B3.root.classList.contains('is-ready')) { o.disconnect(); setTimeout(open, 450); } })
      .observe(B3.root, { attributes: true, attributeFilter: ['class'] });

    // pointing at a window: its gold takes a breath as it opens wider
    wins.forEach(w => w.addEventListener('pointerenter', () => {
      if (!sh.classList.contains('is-set') || reduced) return;
      if (w._stop) w._stop();
      w._stop = S.run(1200, s => S.draw(w._paths, S.bloom(w._k, .66 + .34 * s)));
    }));
  }

  /* --------------------------------------------- the header, over the shelves */
  // Once the page moves, the header carries the frosted bar the homepage's
  // does, so the logo never sits on a plate; over the night band it stays clear.
  const hdEl = $('.hd');
  if (hdEl) part({
    solid: null,
    frame(y) {
      const solid = y > 40 && !hdEl.classList.contains('is-light');
      if (solid !== this.solid) { this.solid = solid; hdEl.classList.toggle('is-solid', solid); }
    },
  });

  /* --------------------------------------------------------------- the dock */
  const dock = $('.st-dock');
  if (dock) {
    const links = $$('[data-dock]', dock), dot = $('.st-dock__dot', dock);
    const cols = links.map(a => document.getElementById(a.dataset.dock));
    const endEl = $('#compare');
    part({
      tops: [], from: 0, to: 0, on: null, act: -2,
      measure() {
        this.tops = cols.map(c => pageTop(c));
        this.from = this.tops[0] - B3.vh * .5;
        this.to = endEl ? pageTop(endEl) + endEl.offsetHeight - B3.vh * .4 : Infinity;
        this.on = null; this.act = -2;
      },
      frame(y) {
        const on = y > this.from && y < this.to && !sheet.open;
        if (on !== this.on) { this.on = on; dock.classList.toggle('is-on', on); }
        let act = -1;
        this.tops.forEach((t, i) => { if (y + B3.vh * .45 >= t) act = i; });
        if (act !== this.act) {
          this.act = act;
          links.forEach((a, i) => a.classList.toggle('is-on', i === act));
          dock.classList.toggle('has-on', act >= 0);
          if (act >= 0) { const a = links[act]; dot.style.translate = a.offsetLeft + 'px 0'; dot.style.width = a.offsetWidth + 'px'; }
        }
      },
    });
  }

  /* -------------------------------------------------------------- the sheet */
  const sheet = { el: null, open: false, root: $('#sd') };
  if (sheet.root) {
    const root = sheet.root;
    sheet.panel = $('.sd__panel', root);
    sheet.plate = $('.sd__plate', root);
    sheet.buy = $('[data-sheet-buy]', root);
    const body = $('.sd__body', root), kind = $('.sd__kind', root), name = $('.sd__name', root), line = $('.sd__line', root);
    const steps = $$('[data-step]', root);
    let back = null, hideTimer = 0;

    const fill = el => {
      sheet.el = el;
      kind.textContent = el.dataset.kind;
      name.textContent = el.dataset.name;
      line.textContent = el.dataset.line;
      // the plate, again, opening out of its square
      const pl = plateOf(el).cloneNode(true);
      $$('.emb', pl).forEach(e => { e.classList.remove('is-in'); });
      sheet.plate.innerHTML = '';
      sheet.plate.appendChild(pl);
      B3.emblems(sheet.plate);
      const t = document.getElementById('sd-' + el.dataset.product);
      body.innerHTML = '';
      if (t) body.appendChild(t.content.cloneNode(true));
      // the same choice as the card, and the same Purchase
      const seg = $('.st-seg', el), price = $('.st-price', el), note = $('.st-note', el), acts = $('.st-card__acts', el);
      sheet.buy.innerHTML = '';
      [seg, price, note].forEach(n => { if (n) sheet.buy.appendChild(n.cloneNode(true)); });
      if (acts) { const a = acts.cloneNode(true); $$('[data-open]', a).forEach(x => x.remove()); sheet.buy.appendChild(a); }
      paint(sheet.buy, vars(el)[el._v], el._v, false);
      paint(sheet.panel, vars(el)[el._v], el._v, false);
      $$('.sd__in > *', root).forEach((n, k) => n.style.setProperty('--k', k));
      const i = products.indexOf(el);
      steps.forEach(s => {
        const o = products[(i + +s.dataset.step + products.length) % products.length];
        $('b', s).textContent = o.dataset.name;
      });
      sheet.panel.scrollTop = 0;
    };
    const open = (el, from) => {
      clearTimeout(hideTimer);
      fill(el);
      if (sheet.open) {
        // stepping within the sheet: the words rise again
        root.classList.remove('is-open'); void root.offsetWidth; root.classList.add('is-open');
        return;
      }
      back = from || document.activeElement;
      root.hidden = false;
      void root.offsetWidth;
      root.classList.add('is-open');
      sheet.open = true;
      glide.lock(true);
      document.documentElement.classList.add('st-lock');
      if (dock) dock.classList.remove('is-on');
      history.replaceState(null, '', '#' + el.dataset.product);
      setTimeout(() => sheet.panel.focus({ preventScroll: true }), 60);
    };
    const close = () => {
      if (!sheet.open) return;
      sheet.open = false;
      root.classList.remove('is-open');
      glide.lock(false);
      document.documentElement.classList.remove('st-lock');
      history.replaceState(null, '', location.pathname + location.search);
      hideTimer = setTimeout(() => { root.hidden = true; sheet.el = null; }, reduced ? 0 : 900);
      if (back && back.focus) back.focus({ preventScroll: true });
    };
    sheet.close = close;

    document.addEventListener('click', e => {
      const o = e.target.closest('[data-open]');
      if (o) { e.preventDefault(); open(o.closest('[data-product]'), o); return; }
      if (e.target.closest('[data-close]')) close();
      const s = e.target.closest('[data-step]');
      if (s && sheet.el) open(products[(products.indexOf(sheet.el) + +s.dataset.step + products.length) % products.length]);
    });
    addEventListener('keydown', e => {
      if (!sheet.open) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      // the focus stays in the sheet while it is open
      const f = $$('a[href], button:not([disabled]), [tabindex="0"]', sheet.panel).filter(n => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // a link to #a-piece opens it, once the page has settled; #a-piece/way
    // (#single-session/group) opens it on that way of buying it
    const [id, way] = decodeURIComponent(location.hash.slice(1)).split('/');
    const deep = products.find(el => el.dataset.product === id);
    if (deep) addEventListener('load', () => setTimeout(() => {
      const i = way ? vars(deep).findIndex(x => x.label.toLowerCase().replace(/[^a-z0-9]+/g, '-') === way) : -1;
      if (i > 0) choose(deep, i, false);
      open(deep);
    }, 400));
  }

  /* ----------------------------------------------------------- the checkout */
  // With WooCommerce and Stripe's official plugin (WooCommerce Stripe Payment
  // Gateway), a <meta name="bullionite-shop"> names the checkout and the ways
  // of buying on sale: Purchase opens the panel, saying the checkout is
  // opening, and goes on to WooCommerce's checkout with that piece alone in
  // the cart (?bullionite-buy=introduction/one-on-one, never a price), where
  // Stripe's form takes the card.
  //
  // With the Bullionite Store plugin instead, Purchase opens the checkout on
  // this page: a panel from the right, as a
  // piece's sheet opens, with what is being bought at its head and Stripe's
  // own payment form under it (Stripe's embedded checkout, from js.stripe.com:
  // the card goes from that form to Stripe, never through this site). With
  // the Bullionite Store plugin set up, a <meta> says where to ask for a
  // checkout, which ways of buying the site sells, and the key to Stripe's
  // form. Purchase asks for a checkout of that piece, that way (never a
  // price: the prices are the site's), with a ticket the page fetched as it
  // opened, good once and only from this visitor, so a script cannot simply
  // hammer the checkout; the answer opens Stripe's form for that checkout
  // alone. Paid, Stripe takes the page back to the store, where a panel says
  // how it went. When the <meta> carries no key to Stripe's form, the panel
  // takes the buyer to Stripe's own checkout page instead, which comes back
  // here. Without the <meta>, the panel says the checkout opens soon; without
  // the panel (the static site), Purchase is the link it always was.
  const pay = (() => {
    const pane = $('#st-pay');
    if (!pane) return null;
    const panel = $('.sp__panel', pane), mount = $('.sp__mount', pane), says = $$('[data-say]', pane);
    const head = { kind: $('.sp__kind', pane), name: $('.sp__name', pane), way: $('.sp__way', pane), price: $('.sp__price', pane) };
    const meta = $('meta[name="bullionite-checkout"]');
    let cfg = null;
    try { cfg = meta ? JSON.parse(meta.content) : null; } catch (err) { cfg = null; }
    if (cfg && !(cfg.checkout && cfg.ticket && Array.isArray(cfg.items) && Array.isArray(cfg.hosts))) cfg = null;
    const inPage = !!(cfg && cfg.key && /^https:\/\/js\.stripe\.com\//.test(cfg.js || ''));
    // WooCommerce, with Stripe's official plugin, says where its checkout is
    // and which ways of buying it sells; it comes first
    const shopMeta = $('meta[name="bullionite-shop"]');
    let shop = null;
    try { shop = shopMeta ? JSON.parse(shopMeta.content) : null; } catch (err) { shop = null; }
    if (shop && !(typeof shop.checkout === 'string' && Array.isArray(shop.items))) shop = null;

    // which of the panel's states shows: wait, ready (Stripe's form), or a word
    const show = state => {
      pane.dataset.state = state;
      says.forEach(s => { s.hidden = s.dataset.say !== state; });
    };
    const codes = { bst_paused: 'paused', bst_rate: 'rate', bst_closed: 'closed' };
    const stateOf = err => (err && err.message === 'blocked' ? 'blocked' : codes[err && err.message] || 'other');

    /* ------------------------------------------ asking the site for a checkout */
    const ask = (url, body) => fetch(url, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      headers: Object.assign({ 'Content-Type': 'application/json', 'X-Bullionite-Store': '1' }, cfg.rest ? { 'X-WP-Nonce': cfg.rest } : {}),
      body: JSON.stringify(body || {}),
    }).then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok, j })));
    let ticket = '', at = 0, coming = null;
    const fetchTicket = () => coming || (coming = ask(cfg.ticket).then(({ ok, j }) => {
      coming = null;
      if (!ok || !j.ticket) throw new Error(j.code || 'other');
      ticket = j.ticket; at = Date.now();
      return ticket;
    }, err => { coming = null; throw err; }));
    // a ticket younger than the site's minimum waits out the difference
    const ticketed = () => (ticket && Date.now() - at < (cfg.ttl - 60) * 1000 ? Promise.resolve(ticket) : fetchTicket())
      .then(t => new Promise(res => setTimeout(() => res(t), Math.max(0, cfg.wait - (Date.now() - at)))));
    const onStripe = url => { try { const u = new URL(url); return u.protocol === 'https:' && cfg.hosts.includes(u.hostname); } catch (err) { return false; } };
    // A checkout of the piece, the way: for the form here, its secret, kept a
    // while, so closing the panel and opening it again opens the same
    // checkout; for Stripe's own page, its address, which must be Stripe's.
    const kept = new Map();
    const checkout = (it, ui) => {
      const k = it.product + '/' + it.way, hit = kept.get(k);
      if (ui === 'embedded' && hit && Date.now() - hit.at < 20 * 60 * 1000) return Promise.resolve(hit.secret);
      const attempt = again => ticketed().then(t => ask(cfg.checkout, { product: it.product, way: it.way, ticket: t, ui })).then(({ ok, j }) => {
        ticket = '';                                       // each ticket is good once
        if (ok && ui === 'embedded' && typeof j.secret === 'string' && j.secret.indexOf('cs_') === 0) { kept.set(k, { secret: j.secret, at: Date.now() }); return j.secret; }
        if (ok && ui === 'page' && j.url && onStripe(j.url)) return j.url;
        if (!again && j.code === 'bst_ticket') return attempt(true);
        throw new Error(j.code || 'other');
      });
      return attempt(false).catch(err => { ticket = ''; throw err; });
    };

    /* ------------------------------------- Stripe.js, from Stripe, and its form */
    // Stripe.js comes from js.stripe.com alone (never copied here, as Stripe
    // requires), once a Purchase is near: pointed at, focused or pressed
    let stripe = null, warmed = false;
    const loadStripe = () => stripe || (stripe = new Promise((res, rej) => {
      const made = () => {
        try { if (window.Stripe) { res(window.Stripe(cfg.key)); return; } } catch (err) { rej(new Error('other')); return; }
        rej(new Error('blocked'));
      };
      if (window.Stripe) { made(); return; }
      const s = document.createElement('script');
      s.src = cfg.js;
      s.async = true;
      s.onload = made;
      s.onerror = () => { s.remove(); rej(new Error('blocked')); };
      document.head.appendChild(s);
      setTimeout(() => rej(new Error('blocked')), 20000);      // a script that never answers
    }).catch(err => { stripe = null; throw err; }));
    const warm = e => {
      if (!inPage || warmed || !e.target.closest || !e.target.closest('[data-buy]')) return;
      warmed = true;
      loadStripe().catch(() => {});
    };
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('focusin', warm);

    let open = false, run = 0, back = null, hideTimer = 0, form = null, formFor = '', item = null;
    const unmount = () => {
      if (form) { try { form.destroy(); } catch (err) { /* gone already */ } }
      form = null; formFor = '';
      mount.textContent = '';
    };
    // Stripe's form for the piece in hand: one at a time, and only while the
    // panel is open for it
    const start = () => {
      const my = ++run, k = item.product + '/' + item.way;
      if (shop) {
        // WooCommerce's checkout, with this piece alone in the cart: the
        // panel says it is opening while the next page loads
        unmount();
        if (!shop.items.includes(k)) { show('closed'); return; }
        show('wait');
        let to = null;
        try { to = new URL(shop.checkout, location.href); } catch (err) { to = null; }
        if (!to || to.origin !== location.origin) { show('other'); return; }
        to.searchParams.set('bullionite-buy', k);
        location.assign(to.href);
        return;
      }
      if (!cfg || !cfg.items.includes(k)) { unmount(); show('closed'); return; }
      if (!inPage) { toStripe(); return; }                // no key to Stripe's form: Stripe's own page
      if (form && formFor === k) { show('ready'); return; }
      unmount();
      show('wait');
      Promise.all([loadStripe(), checkout(item, 'embedded')]).then(([s, secret]) => {
        if (my !== run) return null;
        const make = s.initEmbeddedCheckout || s.createEmbeddedCheckoutPage;
        return make.call(s, { fetchClientSecret: () => Promise.resolve(secret) }).then(f => {
          if (my !== run) { f.destroy(); return; }
          form = f; formFor = k;
          f.mount(mount);
          show('ready');
        }, err => { kept.delete(k); throw err; });
      }).catch(err => { if (my === run) show(stateOf(err)); });
    };
    // where Stripe.js cannot load, Stripe's own checkout page, which comes back here
    const toStripe = () => {
      const my = ++run;
      show('wait');
      checkout(item, 'page').then(url => { if (my === run) location.assign(url); }, err => { if (my === run) show(stateOf(err) === 'blocked' ? 'other' : stateOf(err)); });
    };

    /* -------------------------------------------------------------- the panel */
    const subject = () => (pane.dataset.subject || '%s').replace('%s', item.name + ' · ' + item.label);
    const fill = (el, x) => {
      head.kind.textContent = el.dataset.kind;
      head.name.textContent = el.dataset.name;
      head.way.textContent = x.note ? x.label + ' · ' + x.note : x.label;
      head.price.textContent = x.price;
      $$('[data-pay-mail]', pane).forEach(m => { m.href = m.getAttribute('href').split('?')[0] + '?subject=' + encodeURIComponent(subject()); });
    };
    const openPane = a => {
      const el = products.find(p => p.dataset.product === a.dataset.product);
      if (!el) return;
      const x = vars(el).find(v => v.way === a.dataset.way) || vars(el)[el._v || 0];
      item = { product: el.dataset.product, way: x.way, name: el.dataset.name, label: x.label };
      // the focus comes back to the piece's own Purchase, wherever it was pressed
      back = sheet.root && sheet.root.contains(a) ? $('[data-buy]', el) : a;
      if (sheet.open) sheet.close();
      clearTimeout(hideTimer);
      fill(el, x);
      if (!open) {
        pane.hidden = false;
        void pane.offsetWidth;
        pane.classList.add('is-open');
        open = true;
        glide.lock(true);
        document.documentElement.classList.add('st-lock');
        if (dock) dock.classList.remove('is-on');
        setTimeout(() => panel.focus({ preventScroll: true }), 60);
      }
      panel.scrollTop = 0;
      start();
    };
    const shut = now => {
      if (!open) return;
      open = false;
      run++;
      pane.classList.remove('is-open');
      glide.lock(false);
      document.documentElement.classList.remove('st-lock');
      clearTimeout(hideTimer);
      // Stripe's form goes once the panel has
      hideTimer = setTimeout(() => { unmount(); pane.hidden = true; show('wait'); }, reduced || now === true ? 0 : 900);
      if (back && back.focus) back.focus({ preventScroll: true });
    };

    document.addEventListener('click', e => {
      const a = e.target.closest('[data-buy]');
      if (a && (a.getAttribute('href') || '').charAt(0) === '#') { e.preventDefault(); openPane(a); return; }   // the free session is a link, as ever
      if (!open) return;
      if (e.target.closest('[data-pay-close]')) { e.preventDefault(); shut(); }
      else if (e.target.closest('[data-pay-again]')) { kept.delete(item.product + '/' + item.way); start(); }
      else if (e.target.closest('[data-pay-page]')) toStripe();
    });
    addEventListener('keydown', e => {
      if (open && e.key === 'Escape') { e.preventDefault(); shut(); }
    });
    // The focus goes round within the panel. Stripe's form is a frame, whose
    // keys this page never hears, so an edge either side of the panel sends
    // the focus back in when it comes out.
    $$('[data-pay-edge]', pane).forEach(edge => edge.addEventListener('focus', () => {
      const f = $$('a[href], button:not([disabled]), iframe', panel).filter(n => n.offsetParent !== null);
      const t = edge.dataset.payEdge === 'start' ? f[f.length - 1] : f[0];
      (t || panel).focus();
    }));
    // back by the Back button from Stripe's page or a bank, the page may be the one it left
    addEventListener('pageshow', e => {
      if (!e.persisted) return;
      ticket = '';
      kept.clear();
      shut(true);
    });
    if (cfg) setTimeout(() => fetchTicket().catch(() => {}), 900);
    return { get open() { return open; } };
  })();

  /* ------------------------------------------------- back from the checkout */
  // The plugin has the page say how a checkout went: a panel from the right,
  // as a piece's sheet opens. Closing it leaves the store, at an address
  // without the checkout's query, so a reload shows the store alone.
  const done = $('#st-done');
  if (done) {
    const panel = $('.st-done__panel', done);
    let shown = false;
    const show = () => {
      shown = true;
      done.classList.add('is-open');
      glide.lock(true);
      document.documentElement.classList.add('st-lock');
      setTimeout(() => panel.focus({ preventScroll: true }), 60);
    };
    const shut = () => {
      if (!shown) return;
      shown = false;
      done.classList.remove('is-open');
      glide.lock(false);
      document.documentElement.classList.remove('st-lock');
      history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(() => { done.hidden = true; }, reduced ? 0 : 900);
    };
    done.addEventListener('click', e => {
      if (!e.target.closest('[data-done-close]')) return;
      e.preventDefault();
      shut();
    });
    addEventListener('keydown', e => {
      if (!shown) return;
      if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
      if (e.key !== 'Tab') return;
      // the focus stays in the panel while it is open
      const f = $$('a[href], button:not([disabled])', panel).filter(n => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    if (document.readyState === 'complete') setTimeout(show, 350);
    else addEventListener('load', () => setTimeout(show, reduced ? 0 : 350));
  }
})();
