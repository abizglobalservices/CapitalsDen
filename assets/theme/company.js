/* ======================================================================
   The company pages' behaviour, on top of site.js and services.js:
     the opening    the sun, opened out of the gold square, drifts slower
                    than the page
     the fusion     two halves, psychology and mathematics, close on the
                    scroll and become one; a leaf prints over the whole
     the path       carried sideways by the scroll, each stop lit as it
                    passes the reading line
     portraits      each opens round as it arrives, its gold behind it
     the clock      the time in Pakistan, the colon and the seconds
                    in gold
     the postcard   a topic, a note, a postmark, and the reader's own email
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, clamp, lerp, part, pageTop, reduced, glide } = B3;
  const { follow, smoother } = B3.shapes;
  const span = (x, a, b) => clamp((x - a) / (b - a), 0, 1);

  // Anything marked to arrive: a class, once, as it comes on screen.
  const arrive = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    arrive.unobserve(e.target);
    e.target.classList.add('is-in');
  }), { rootMargin: '0px 0px -10% 0px', threshold: .15 });
  $$('.pt, .rule__mark, .pc').forEach(el => arrive.observe(el));

  /* ---------------------------------------------------------- the opening */
  const hero = $('.ab-hero');
  if (hero && !reduced) {
    // The disc and the plant move themselves rather than their frame: a
    // moved frame would print the plant only onto the disc, not the paper.
    const sun = $$('.ab-hero__disc, .ab-hero__plant', hero), words = $('.ab-hero__words', hero);
    part({
      h: 1,
      measure() { this.h = hero.offsetHeight; },
      frame(y) {
        if (y > this.h) return;
        sun.forEach(el => { el.style.transform = `translate3d(0, ${(y * .32).toFixed(1)}px, 0)`; });
        words.style.transform = `translate3d(0, ${(-y * .06).toFixed(1)}px, 0)`;
      },
    });
  }

  /* ----------------------------------------------------------- the fusion */
  // In screens into the section (it is 3.3 long, 2.3 of them pinned):
  //   0   - .15   apart, each half with its word and its side
  //   .15 - 1.2   they close, the sides and words giving way
  //   1.2 - 1.55  one disc; the leaf prints over it, the sentence rises
  //   1.6 - 1.9   the last line
  const fu = $('.fu');
  if (fu) {
    const halves = $$('[data-half]', fu), words = $$('.fu__word', fu), sides = $$('.fu__side', fu);
    const plant = $('.fu__plant', fu), one = $('.fu__one', fu), then = $('.fu__then', fu), stage = $('.fu__stage', fu);
    part({
      top: 0, span: 1, s: null, last: -1,
      measure() { this.top = pageTop(fu); this.span = (fu.offsetHeight - B3.vh) / B3.vh; this.s = null; this.last = -1; },
      frame(y, dt) {
        const vh = B3.vh;
        if (y < this.top - vh || y > this.top + fu.offsetHeight) return;
        const raw = reduced ? 2 : clamp((y - this.top) / vh, 0, this.span);
        const s = this.s = follow(this.s, raw, dt, .8);
        if (Math.abs(s - this.last) < .0004) return;
        this.last = s;
        const w = stage.offsetWidth;
        const c = smoother(span(s, .15, 1.2));                  // how closed
        const o = (1 - c) * (B3.mobile ? w * .34 : w * .68);    // each half's distance out
        const tilt = (1 - c);
        halves[0].style.transform = `translate3d(${(-o).toFixed(1)}px,0,0) rotate(${(-7 * tilt).toFixed(2)}deg)`;
        halves[1].style.transform = `translate3d(${o.toFixed(1)}px,0,0) rotate(${(11 * tilt).toFixed(2)}deg)`;
        const f = span(s, .75, 1.1);
        words.forEach(el => { el.style.opacity = (1 - f).toFixed(3); });
        sides.forEach((el, k) => {
          const g = span(s, .45 + k * .05, .85 + k * .05);
          el.style.opacity = (1 - g).toFixed(3);
          el.style.transform = `translate3d(0, ${(-g * 24).toFixed(1)}px, 0)`;
        });
        const joined = span(s, 1.2, 1.55);
        if (plant) plant.style.opacity = (joined * .62).toFixed(3);
        if (plant) plant.style.transform = `scale(${(1.06 - joined * .06).toFixed(4)})`;
        const r = span(s, 1.28, 1.6);
        one.style.opacity = r.toFixed(3);
        one.style.transform = `translate3d(0, ${((1 - smoother(r)) * 26).toFixed(1)}px, 0)`;
        const t = span(s, 1.6, 1.9);
        then.style.opacity = t.toFixed(3);
        then.style.transform = `translate3d(0, ${((1 - smoother(t)) * 20).toFixed(1)}px, 0)`;
      },
    });
  }

  /* ------------------------------------------------------------- the path */
  const path = $('.path');
  if (path) {
    const track = $('.path__track', path), stops = $$('.path__stop', path), fill = $('.path__line i', path), count = $('[data-on]', path);
    let on = -1;
    const light = k => {
      if (k === on) return;
      on = k;
      stops.forEach((st, i) => st.classList.toggle('is-on', i <= k && k >= 0));
      if (count) count.textContent = String(Math.max(1, k + 1)).padStart(2, '0');
    };
    // In the pin's progress p (desktop):
    //   0   - .86  the gold's head runs from the first stop's node to the
    //              last's; the track slides to keep it at the reading line
    //              until the track runs out, then the head walks on across
    //              the screen; each stop lights as the head reaches it
    //   .86 - .94  past the last stop the gold runs on to the end of the line
    //   .94 - 1    the finished line holds, then the page moves on
    const RUN = .86, FILL = .94;
    part({
      top: 0, span: 1, travel: 0, s: null, marks: [], nodes: [], width: 1, last: -1,
      measure() {
        track.style.transform = '';
        this.top = pageTop(path);
        this.span = Math.max(1, path.offsetHeight - B3.vh);
        this.travel = Math.max(0, track.scrollWidth - B3.vw);
        this.marks = stops.map(st => B3.mobile ? pageTop(st) : st.offsetLeft);
        this.nodes = stops.map(st => { const n = $('.path__node', st); return st.offsetLeft + n.offsetLeft + n.offsetWidth / 2; });
        this.width = fill.parentElement.offsetWidth || B3.vw;
        this.s = null; this.last = -1;
      },
      frame(y, dt) {
        const vh = B3.vh, vw = B3.vw;
        if (B3.mobile) {
          // no pin on a phone: the line fills down, a stop lights at the middle
          const p = clamp((y + vh * .55 - pageTop(track)) / track.offsetHeight, 0, 1);
          if (Math.abs(p - this.last) > .001) { this.last = p; fill.style.transform = `scaleY(${p.toFixed(4)})`; }
          let k = -1;
          this.marks.forEach((m, i) => { if (y + vh * .6 >= m) k = i; });
          light(k);
          return;
        }
        if (y < this.top - vh || y > this.top + path.offsetHeight) return;
        const raw = reduced ? 1 : clamp((y - this.top) / this.span, 0, 1);
        const p = this.s = follow(this.s, raw, dt, .5);
        if (Math.abs(p - this.last) < .0002) return;
        this.last = p;
        const n = this.nodes, head = lerp(n[0], n[n.length - 1], clamp(p / RUN, 0, 1));
        const x = clamp(head - vw * .55, 0, this.travel);
        track.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
        // the gold runs to the head, and past the last stop on to the line's end
        const to = lerp(head - x, this.width, smoother(span(p, RUN, FILL)));
        fill.style.transform = `scaleX(${clamp(to / this.width, 0, 1).toFixed(4)})`;
        let k = -1;
        n.forEach((m, i) => { if (m <= head + 1) k = i; });
        light(k);
      },
    });
  }

  /* ------------------------------------------------------------ the clock */
  const clocks = $$('[data-clock]');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
    const parts = clocks.map(c => ({ t: $('[data-t]', c), ap: $('[data-ap]', c), s: $('.clock__s i', c), key: '' }));
    let seen = true;
    new IntersectionObserver(es => { seen = es.some(e => e.isIntersecting); if (seen) tick(); }).observe(clocks[0].closest('section') || clocks[0]);
    const tick = () => {
      const now = new Date();
      const bits = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
      const key = bits.hour + ':' + bits.minute;
      const blink = now.getMilliseconds() > 500;
      parts.forEach(p => {
        if (p.key !== key) { p.key = key; p.t.innerHTML = `${bits.hour}<i>:</i>${bits.minute}`; p.ap.textContent = bits.dayPeriod; }
        const colon = $('i', p.t);
        if (colon) colon.classList.toggle('is-off', blink && !reduced);
        if (p.s) p.s.style.transform = `scaleX(${((+bits.second + now.getMilliseconds() / 1000) / 60).toFixed(4)})`;
      });
      if (seen && !reduced) requestAnimationFrame(tick);
      else if (reduced) setTimeout(tick, 1000);
    };
    tick();
  }

  /* --------------------------------------------------------- the postcard */
  const pc = $('[data-postcard]');
  if (pc) {
    const state = $('[data-state]', pc), date = $('[data-date]', pc), year = $('[data-year]', pc);
    const radios = $$('input[name="topic"]', pc), send = $('.pc__send', pc);
    const mail = pc.dataset.mail || 'info@abizglobalservices.github.io/CapitalsDen';
    const today = new Date();
    date.textContent = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' }).format(today).toUpperCase();
    year.textContent = today.getFullYear();

    // The questions in the opening choose the topic and carry you down.
    $$('.ct-asks [data-topic]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const r = radios.find(x => x.dataset.key === a.dataset.topic);
      if (r) r.checked = true;
      glide.to(pageTop(pc) - B3.vh * .12);
      setTimeout(() => $('textarea', pc).focus({ preventScroll: true }), 900);
    }));

    const bad = el => { el.classList.remove('is-bad'); void el.offsetWidth; el.classList.add('is-bad'); };
    pc.addEventListener('input', e => e.target.classList.remove('is-bad'));
    pc.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(pc);
      const name = (f.get('name') || '').trim(), email = (f.get('email') || '').trim(), note = (f.get('message') || '').trim();
      const topic = f.get('topic') || 'A question';
      const wrong = [];
      if (!note) wrong.push(pc.elements.message);
      if (!name) wrong.push(pc.elements.name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) wrong.push(pc.elements.email);
      // keep the whole card in view while it answers
      const show = () => { const t = pageTop(pc) - (B3.mobile ? 56 : B3.u) - 24; if (Math.abs(scrollY - t) > 40 && (pc.getBoundingClientRect().top < 0 || pc.getBoundingClientRect().bottom > B3.vh)) glide.to(t); };
      if (wrong.length) {
        wrong.forEach(bad);
        wrong[0].focus({ preventScroll: true });
        show();
        state.classList.remove('is-ok');
        state.textContent = wrong.length === 1 && wrong[0] === pc.elements.email && email ? 'That email doesn’t look right.' : 'Every field is needed.';
        return;
      }
      const subject = `${topic}, from ${name}`;
      const body = `${note}\n\n${name}\n${email}`;
      const href = `mailto:${mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const stamp = () => { pc.classList.remove('is-sent'); void pc.offsetWidth; pc.classList.add('is-sent'); state.classList.add('is-ok'); };
      show();
      // In Capital's Den, the Submissions plugin takes it: the card is postmarked
      // once it is kept. If it cannot be, the note is offered as an email.
      const box = window.CapitalsDenSubmissions;
      if (box) {
        if (send.disabled) return;
        send.disabled = true;
        state.classList.remove('is-ok');
        state.textContent = 'Sending…';
        box.send('contact', pc, { topic, name, email, message: note }).then(() => {
          stamp();
          state.textContent = 'Postmarked. It is with the desk, and we will write back to you.';
          pc.elements.message.value = '';
        }, err => {
          err.fields.forEach(n => { if (n !== 'topic' && pc.elements[n]) bad(pc.elements[n]); });
          state.textContent = err.message + ' ';
          if (err.fields.length) return;
          const a = document.createElement('a');
          a.href = href;
          a.textContent = 'Send it by email instead.';
          state.appendChild(a);
        }).then(() => { send.disabled = false; });
        return;
      }
      stamp();
      state.innerHTML = `Postmarked. Your email app should open with it written out; if it doesn’t, write to <a href="mailto:${mail}">${mail}</a>.`;
      setTimeout(() => { location.href = href; }, reduced ? 0 : 750);
    });
  }

  // Copy the address, and say so.
  $$('[data-copy-mail]').forEach(b => b.addEventListener('click', () => {
    const t = $('span', b), was = t.textContent;
    const done = () => { t.textContent = 'Copied'; setTimeout(() => { t.textContent = was; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copyMail).then(done, done);
    else done();
  }));
})();
