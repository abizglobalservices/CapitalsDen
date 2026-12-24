/* ======================================================================
   The Academy page's own behaviour, on top of site.js and services.js
   (window.B3): the header's Book button, the opening's parallax, the two
   charts drawing themselves and The Program's crosshair, the words that
   rise as they arrive, the live trade's player, and the form.
   The rows that open in place are services.js's (.sv-faq__item).
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, part, reveal, reduced, fine, clamp } = B3;
  const MAIL = 'info@abizglobalservices.github.io/CapitalsDen';

  /* ====================================================================
     The header: its Book pill is the Academy's here, to the form below,
     kept on a phone too. It steps away while the form is on screen.
     ==================================================================== */
  const book = $('.hd__book');
  if (book) {
    book.href = '#book';
    book.innerHTML = '<span class="hd__book-l">Book Free Session</span><span class="hd__book-s" aria-hidden="true">Book</span><i aria-hidden="true"></i>';
    book.setAttribute('aria-label', 'Book Free Session');
    book.classList.add('is-kept');
    const form = $('#book');
    if (form && 'IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => book.classList.toggle('is-away', e.isIntersecting)), { rootMargin: '-20% 0px -20% 0px' }).observe(form);
    }
  }

  /* ====================================================================
     Words that rise as they arrive; the opening's arrive with the page
     ==================================================================== */
  $$('[data-rise]').forEach(el => { if (!el.closest('.ac-hero')) reveal(el); });
  const cta = $('.ac-book__t');
  if (cta) reveal(cta);

  /* ====================================================================
     The opening: the photograph lags behind the scroll, the words lift
     away faster and fade, so the page is drawn up out of it
     ==================================================================== */
  const hero = $('.ac-hero'), media = $('.ac-hero__media'), words = $('.ac-hero__in');
  if (hero && media && words && !reduced) {
    part({
      h: 0, last: -1,
      measure() { this.h = hero.offsetHeight; this.last = -1; },
      frame(y) {
        const v = clamp(y, 0, this.h);
        if (v === this.last) return;
        this.last = v;
        media.style.transform = v ? `translate3d(0, ${(v * .38).toFixed(1)}px, 0)` : '';
        words.style.transform = v ? `translate3d(0, ${(-v * .28).toFixed(1)}px, 0)` : '';
        words.style.opacity = v ? Math.max(0, 1 - v / this.h * 1.45).toFixed(3) : '';
      },
    });
  }

  /* ====================================================================
     The Program's chart draws itself once its band arrives
     ==================================================================== */
  const program = $('.ac-program');
  if (program) {
    if (reduced || !('IntersectionObserver' in window)) program.classList.add('is-charted');
    else {
      const seen = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        program.classList.add('is-charted');
        seen.disconnect();
      }), { rootMargin: '0px 0px -18% 0px', threshold: .05 });
      seen.observe(program);
    }
  }

  /* ====================================================================
     A crosshair on it, as a terminal's: it snaps to the nearest candle and
     reads out the price and the month. For a mouse, and a wide chart.
     ==================================================================== */
  const bed = $('.ac-bed'), svg = bed && $('.ac-chart', bed);
  if (program && svg && fine && svg.dataset.chart) {
    let s = null;
    try { s = JSON.parse(svg.dataset.chart); } catch (e) { s = null; }
    const vline = $('.xh-v', svg), hline = $('.xh-h', svg), priceG = $('.xh-price', svg), dateG = $('.xh-date', svg);
    if (s && vline && hline && priceG && dateG) {
      const priceT = $('text', priceG), dateT = $('text', dateG);
      const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const top = s.padT, bottom = s.h - s.padB, pitch = (s.w - s.padL - s.padR) / s.n;
      const at = { x: 0, y: 0 };
      let pending = 0;
      const draw = () => {
        pending = 0;
        const ctm = svg.getScreenCTM();
        if (!ctm) return;
        const pt = svg.createSVGPoint();
        pt.x = at.x; pt.y = at.y;
        const p = pt.matrixTransform(ctm.inverse());
        const i = clamp(Math.round((p.x - s.padL) / pitch - .5), 0, s.n - 1);
        const x = s.padL + (i + .5) * pitch;
        const y = clamp(p.y, top, bottom);
        vline.setAttribute('transform', `translate(${x.toFixed(1)},0)`);
        hline.setAttribute('transform', `translate(0,${y.toFixed(1)})`);
        priceG.setAttribute('transform', `translate(0,${y.toFixed(1)})`);
        dateG.setAttribute('transform', `translate(${x.toFixed(1)},0)`);
        priceT.textContent = (s.lo + (1 - (y - top) / (bottom - top)) * (s.hi - s.lo)).toFixed(2);
        const m = (s.month - 1) + i * s.step;
        dateT.textContent = `${MONTHS[m % 12]} ${s.year + Math.floor(m / 12)}`.toUpperCase();
      };
      // shown from the move itself: a band scrolled up under a still pointer
      // never hears it enter
      program.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || innerWidth < 1024) return;
        at.x = e.clientX; at.y = e.clientY;
        bed.classList.add('is-xh');
        if (!pending) pending = requestAnimationFrame(draw);
      }, { passive: true });
      program.addEventListener('pointerleave', () => {
        bed.classList.remove('is-xh');
        if (pending) { cancelAnimationFrame(pending); pending = 0; }
      });
    }
  }

  /* ====================================================================
     The live gold trade: the poster until it is pressed, then the player
     in its place. The player's hosts are greeted as the poster nears, so
     the press is answered at once; nothing of it loads until then.
     ==================================================================== */
  const video = $('#mentorVideo');
  const url = video && video.dataset.video;
  if (video && url && 'IntersectionObserver' in window) {
    let hosts = [];
    try {
      const origin = new URL(url, location.href).origin;
      hosts = [origin];
      if (/wistia\./.test(origin)) hosts.push('https://fast.wistia.com', 'https://embed-fastly.wistia.com');
      if (/vimeo\./.test(origin)) hosts.push('https://i.vimeocdn.com', 'https://f.vimeocdn.com');
    } catch (e) { hosts = []; }
    const near = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      near.disconnect();
      hosts.forEach(href => {
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = href;
        link.crossOrigin = '';
        document.head.appendChild(link);
      });
    }, { rootMargin: '600px 0px' });
    near.observe(video);
  }
  if (video) {
    video.addEventListener('click', () => {
      if (video.classList.contains('is-playing')) return;
      if (!url) {
        const note = $('#videoNote');
        if (note) note.textContent = 'Video coming soon. Book your free session below';
        return;
      }
      const frame = document.createElement('iframe');
      frame.src = url;
      frame.title = 'Watch Me Execute a Live gold Trade';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      video.textContent = '';
      video.appendChild(frame);
      video.classList.add('is-playing');
      video.removeAttribute('aria-label');
    });
  }

  /* ====================================================================
     The form: a first name, an email, and a phone number if they like.
     In Capital's Den it goes to the Capital's Den Academy Popup plugin when that
     is active and takes the page's form (the same emails and sequence as
     its popup's); otherwise to the Submissions plugin, which keeps it and
     tells the desk. With neither, the reader's own email app opens with
     the request written out, to the desk.
     ==================================================================== */
  const form = $('#bookForm'), state = $('#formStatus');
  if (form && state) {
    const fields = { name: $('#bookName', form), email: $('#bookEmail', form), phone: $('#bookPhone', form) };
    const button = $('button[type="submit"]', form);
    const to = form.dataset.mail || MAIL;
    const say = (text, how) => { state.textContent = text; state.dataset.state = how || ''; };
    const wrong = (el, on) => {
      if (!el) return;
      (el.closest('.ac-form__pill') || el).classList.toggle('is-wrong', on);
      if (on) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    };
    const tell = (key, text) => { wrong(fields[key], true); say(text, 'error'); };
    Object.values(fields).forEach(el => el && el.addEventListener('input', () => {
      if (!el.hasAttribute('aria-invalid')) return;
      wrong(el, false);
      if (!$('[aria-invalid]', form)) say('');
    }));
    // the first thing wrong, as [field, words], or null
    const check = v => {
      if (!v.name || /https?:|www\.|[<>@]/i.test(v.name)) return ['name', 'Please enter your first name.'];
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return ['email', 'Please enter a valid email address.'];
      if (v.phone) {
        const digits = v.phone.replace(/\D/g, '').length;
        if (!/^\+?[\d\s().\-/]+(?:(?:x|ext\.?)\s*\d+)?$/i.test(v.phone) || digits < 7 || digits > 20) {
          return ['phone', 'Please check your phone number, or leave it empty.'];
        }
      }
      return null;
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = {
        name: fields.name ? fields.name.value.trim().replace(/\s+/g, ' ') : '',
        email: fields.email.value.trim(),
        phone: fields.phone ? fields.phone.value.trim() : '',
      };
      Object.values(fields).forEach(el => wrong(el, false));
      const bad = check(v);
      if (bad) {
        tell(bad[0], bad[1]);
        fields[bad[0]].focus();
        return;
      }
      const academy = window.CapitalsDenAcademyPopup;
      const viaAcademy = !!(academy && academy.takesPageForm && academy.send);
      const viaSubmissions = !!(window.CapitalsDenSubmissions && window.CapitalsDenSubmissions.send);
      if (!viaAcademy && !viaSubmissions) {
        const subject = `Free session request: ${v.name}`;
        const body = `I'd like to book my free session.\n\nFirst name: ${v.name}\nEmail: ${v.email}\n${v.phone ? `Phone: ${v.phone}\n` : ''}`;
        location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        say(`Opening your email app to send this to ${to}.`, 'ok');
        return;
      }
      button.disabled = true;
      say('Sending…');
      const sent = viaAcademy
        ? academy.send(v.email, { name: v.name, phone: v.phone })
        : window.CapitalsDenSubmissions.send('academy', form, v);
      sent.then(() => {
        form.reset();
        say('Got it. We will be in touch to lock in your free session.', 'ok');
      }, err => {
        // the field it is about: the Academy plugin names one, Submissions a
        // list; an older Academy plugin only ever turned down the email
        const at = (err && err.field) || (err && err.fields && err.fields.find(k => fields[k])) || (err && err.status === 400 ? 'email' : '');
        if (at && fields[at]) wrong(fields[at], true);
        const why = err && err.message ? err.message : 'It didn’t go through.';
        say(at || why.includes(to) ? why : `${why} You can also write to ${to} and we will book you in.`, 'error');
      }).finally(() => { button.disabled = false; });
    });
  }
})();
