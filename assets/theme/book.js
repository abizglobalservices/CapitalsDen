/* ======================================================================
   Booking a session and applying for the competition, on top of site.js,
   services.js and company.js:
     the request      what it is for (?for= chooses it), when suits you,
                      how to reach you; sending it turns the card into
                      what was sent, to copy
     the application  four steps down a rail, each checked before the
                      next; the date of birth checked against the terms'
                      16 to 24; sent the same way
     sending          in Capital's Den, to the Submissions plugin, which keeps
                      it and emails the desk; without the plugin, and on the
                      static site, written out in the reader's own email
                      app, addressed to the desk
     the program      its gold runs along the three stages as they arrive
   ====================================================================== */
(() => {
  'use strict';
  const { $, $$, part, pageTop, reduced, glide } = B3;

  // once the page moves, the header carries the frosted bar, so the logo
  // never sits on the words going under it
  const hdEl = $('.hd');
  if (hdEl) part({
    solid: null,
    frame(y) {
      const solid = y > 40 && !hdEl.classList.contains('is-light');
      if (solid !== this.solid) { this.solid = solid; hdEl.classList.toggle('is-solid', solid); }
    },
  });

  // the program: the line draws, and each stage lights in turn
  const prog = $('[data-prog]');
  if (prog) new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); o.unobserve(e.target); }
  }), { rootMargin: '0px 0px -18% 0px', threshold: .2 }).observe(prog);

  // the time at the desk, in Pakistan
  const deskTime = $$('[data-desk-time]');
  if (deskTime.length) {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', weekday: 'long', hour: 'numeric', minute: '2-digit' });
    const tick = () => { const t = fmt.format(new Date()).replace(' AM', ' am').replace(' PM', ' pm'); deskTime.forEach(el => { el.textContent = t; }); };
    tick();
    setInterval(tick, 15000);
  }

  const forms = $$('form[data-request]');
  if (!forms.length) return;

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const bad = el => { el.classList.remove('is-bad'); void el.offsetWidth; el.classList.add('is-bad'); };
  const val = (f, n) => ((f.elements[n] && f.elements[n].value) || '').trim();
  const picked = (f, n) => $$(`input[name="${n}"]:checked`, f).map(i => i.value);
  const age = iso => {
    const d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return NaN;
    const now = new Date();
    let a = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
    return a;
  };
  const words = s => (s.match(/\S+/g) || []).length;
  const longDate = iso => { const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };

  forms.forEach(form => {
    const kind = form.dataset.request, mail = form.dataset.mail || 'info@abizglobalservices.github.io/CapitalsDen';
    const state = $('[data-state]', form), body = $('.bk__form', form), done = $('[data-done]', form);
    const sum = $('[data-summary]', done), copyBtn = $('[data-copy-request]', done);
    let written = '';
    const say = (t, ok) => { state.textContent = t; state.classList.toggle('is-ok', !!ok); };
    // keep the card in view while it answers
    const show = el => {
      const r = (el || form).getBoundingClientRect(), top = B3.mobile ? 56 : B3.u;
      if (r.top < top || r.top > B3.vh * .6) glide.to(pageTop(el || form) - top - 24);
    };

    // a field's small label shows once it holds something; text areas grow with what is written
    form.addEventListener('input', e => {
      const t = e.target;
      t.classList.remove('is-bad');
      const chipsBox = t.closest('.chips');
      if (chipsBox) chipsBox.classList.remove('is-bad');
      const agree = t.closest('.ap__agree');
      if (agree) agree.classList.remove('is-bad');
      const lab = t.closest('.bk__field');
      if (lab) lab.classList.toggle('is-full', !!t.value);
      if (t.matches('input[type="date"]')) t.classList.toggle('is-full', !!t.value);
      if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, 84) + 'px'; }
    });

    // ?for=… chooses what the request is for
    if (kind === 'book') {
      const want = new URLSearchParams(location.search).get('for');
      const r = want && $(`input[name="for"][data-key="${CSS.escape(want)}"]`, form);
      if (r) r.checked = true;
    }

    /* ------------------------------------------------ the application's steps */
    const steps = $$('.ap__step', form), rail = $$('[data-step-to]', form), bar = $('.ap__bar', form);
    let at = 0;
    const go = (k, back) => {
      at = k;
      steps.forEach((s, i) => { s.hidden = i !== k; s.classList.toggle('is-back', !!back); });
      rail.forEach((li, i) => {
        li.classList.toggle('is-done', i < k);
        if (i === k) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      if (bar) bar.style.setProperty('--p', (k / Math.max(1, steps.length - 1)).toFixed(3));
      say('');
      show(form);
      const first = $('input:not([type="checkbox"]), textarea', steps[k]);
      if (first && !B3.mobile) setTimeout(() => first.focus({ preventScroll: true }), reduced ? 0 : 420);
    };
    // what each step needs before the next
    const check = k => {
      const wrong = [];
      const need = n => { if (!val(form, n)) wrong.push(form.elements[n]); };
      let msg = 'Every field is needed.';
      if (kind === 'book') {
        need('name');
        const phone = val(form, 'phone');
        if ((phone.match(/\d/g) || []).length < 7) wrong.push(form.elements.phone);
        const email = val(form, 'email');
        if (email && !EMAIL.test(email)) { wrong.push(form.elements.email); msg = 'That email doesn’t look right.'; }
        else if (wrong.length) msg = 'Name and phone are needed.';
        return [wrong, msg];
      }
      if (k === 0) {
        ['name', 'dob', 'phone', 'email', 'address'].forEach(need);
        const email = val(form, 'email');
        if (email && !EMAIL.test(email)) { wrong.push(form.elements.email); if (wrong.length === 1) msg = 'That email doesn’t look right.'; }
        const a = age(val(form, 'dob'));
        if (val(form, 'dob') && (isNaN(a) || a < 16 || a > 24)) { wrong.push(form.elements.dob); if (wrong.length === 1) msg = 'The competition is open to students aged 16 to 24.'; }
      } else if (k === 1) {
        ['school', 'grade'].forEach(need);
      } else if (k === 2) {
        for (let i = 1; i <= 6; i++) need('q' + i);
        msg = 'Each of the six questions needs an answer.';
      } else if (k === 3) {
        if (!form.elements.terms.checked) { wrong.push(form.elements.terms.closest('.ap__agree')); msg = 'Please agree to the terms and conditions.'; }
      }
      return [wrong, msg];
    };
    const refuse = ([wrong, msg]) => {
      wrong.forEach(bad);
      const first = wrong[0];
      if (first) { const f = first.matches('input, textarea') ? first : $('input', first); if (f) f.focus({ preventScroll: true }); show(first); }
      say(msg);
    };
    form.addEventListener('click', e => {
      if (e.target.closest('[data-next]')) {
        const c = check(at);
        if (c[0].length) refuse(c); else go(at + 1);
      } else if (e.target.closest('[data-back]')) go(at - 1, true);
      const li = e.target.closest('[data-step-to]');
      if (li && li.classList.contains('is-done')) go(+li.dataset.stepTo, true);
    });
    // Enter in a step's field moves on, as Continue does
    form.addEventListener('keydown', e => {
      if (kind !== 'apply' || e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.closest('button')) return;
      if (at < steps.length - 1) { e.preventDefault(); $('[data-next]', steps[at]).click(); }
    });

    /* ---------------------------------------------------- writing it out */
    const compose = () => {
      const name = val(form, 'name');
      if (kind === 'book') {
        const r = $('input[name="for"]:checked', form);
        const what = r ? r.value : 'A session';
        const label = r ? $('span', r.closest('label')).textContent : 'A session';
        const when = [picked(form, 'days').join(' or '), picked(form, 'times').join(', ').toLowerCase()].filter(Boolean).join(', ') || 'Any time';
        const lines = [
          `I would like to book: ${what}.`,
          `When suits me: ${when} (Pakistan Time (PKT)).`,
          '',
          `Name: ${name}`, `Phone: ${val(form, 'phone')}`
        ];
        if (val(form, 'email')) lines.push(`Email: ${val(form, 'email')}`);
        if (val(form, 'message')) lines.push('', 'Where my trading is now:', val(form, 'message'));
        lines.push('', '(Written on the Capital\'s Den booking page.)');
        return {
          subject: `Session request: ${label}, from ${name}`,
          text: lines.join('\n'),
          rows: [['For', what], ['When', when + ', Pakistan Time (PKT)'], ['Name', name], ['Phone', val(form, 'phone')]]
            .concat(val(form, 'email') ? [['Email', val(form, 'email')]] : [])
            .concat(val(form, 'message') ? [['Your note', val(form, 'message')]] : []),
        };
      }
      const qs = $$('.ap__essay', form).map((l, i) => [$('.ap__q', l).lastChild.textContent.trim(), val(form, 'q' + (i + 1))]);
      const a = age(val(form, 'dob'));
      const lines = [
        'Young Traders Competition: my application.', '',
        `Name: ${name}`, `Date of birth: ${longDate(val(form, 'dob'))} (age ${a})`, `Phone: ${val(form, 'phone')}`, `Email: ${val(form, 'email')}`, `Address: ${val(form, 'address')}`,
        `School currently attending: ${val(form, 'school')}`, `Grade level: ${val(form, 'grade')}`, '',
      ];
      qs.forEach(([q, ans], i) => lines.push(`${i + 1}. ${q}`, ans, ''));
      if (val(form, 'message')) lines.push('Message:', val(form, 'message'), '');
      lines.push('I have read the terms and conditions and agree to abide by them.');
      const n = qs.reduce((t, [, ans]) => t + words(ans), 0);
      return {
        subject: `Young Traders Competition application: ${name}`,
        text: lines.join('\n'),
        rows: [['Name', name], ['Born', `${longDate(val(form, 'dob'))}, age ${a}`], ['School', `${val(form, 'school')}, ${val(form, 'grade')}`],
          ['Reach you', `${val(form, 'phone')}\n${val(form, 'email')}`], ['Answers', `Six, ${n} words in all`]],
      };
    };

    form.addEventListener('submit', e => {
      e.preventDefault();
      const c = check(kind === 'book' ? 0 : at);
      if (c[0].length) { refuse(c); return; }
      const w = compose();
      written = `${w.subject}\n\n${w.text}`;
      const href = `mailto:${mail}?subject=${encodeURIComponent(w.subject)}&body=${encodeURIComponent(w.text)}`;
      const box = window.CapitalsDenSubmissions;
      if (!box) {
        finish(w);
        setTimeout(() => { location.href = href; }, reduced ? 0 : 700);
        return;
      }
      const btn = $('button[type="submit"]', form);
      if (btn.disabled) return;
      btn.disabled = true;
      say('Sending…');
      box.send(kind, form, entry()).then(() => {
        finish(w);
        form.reset();                                 // sent: what starts again starts empty
        $$('.is-full', form).forEach(el => el.classList.remove('is-full'));
        $$('textarea', form).forEach(t => { t.style.height = ''; });
      }, err => {
        // back to the step the answer is in, when it is one the desk cannot take
        const els = err.fields.map(n => form.elements[n]).filter(el => el && el.matches);
        const k = els.length ? steps.findIndex(s => s.contains(els[0])) : -1;
        if (k > -1 && k !== at) go(k, true);
        els.forEach(bad);
        say(err.message + ' ');
        if (els.length) { show(els[0]); return; }
        const a = document.createElement('a');
        a.href = href;
        a.textContent = 'Send it by email instead.';
        state.appendChild(a);
      }).then(() => { btn.disabled = false; });
    });

    // what the form holds, as the Submissions plugin asks for it
    const entry = () => {
      const names = kind === 'book' ? ['name', 'phone', 'email', 'message']
        : ['name', 'dob', 'phone', 'email', 'address', 'school', 'grade', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'message'];
      const out = Object.fromEntries(names.map(n => [n, val(form, n)]));
      if (kind === 'book') return Object.assign({ for: picked(form, 'for')[0] || 'A session', days: picked(form, 'days'), times: picked(form, 'times') }, out);
      return Object.assign(out, { terms: form.elements.terms.checked ? 'yes' : '' });
    };

    // the card turns into what was sent
    const finish = w => {
      sum.innerHTML = '';
      w.rows.forEach(([k, v]) => {
        const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v;
        d.append(dt, dd); sum.appendChild(d);
      });
      $$(':scope > *', done).forEach((n, k) => n.style.setProperty('--k', k));
      body.hidden = true;
      if ($('.ap__rail', form)) $('.ap__rail', form).hidden = true;
      done.hidden = false;
      form.classList.remove('is-sent'); void form.offsetWidth; form.classList.add('is-sent');
      show(form);
      done.focus({ preventScroll: true });
      const emb = $('.emb', done);
      if (emb && !emb.classList.contains('is-in')) B3.emblems(done);
    };

    copyBtn.addEventListener('click', () => {
      const t = $('.pc__send > span:first-child', copyBtn), was = t.textContent;
      const ok = () => { t.textContent = 'Copied'; setTimeout(() => { t.textContent = was; }, 1800); };
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = written; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) { /* nothing more to try */ }
        ta.remove(); ok();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(written).then(ok, fallback);
      else fallback();
    });
    const again = $('[data-again]', done);
    if (again) again.addEventListener('click', () => {
      done.hidden = true;
      body.hidden = false;
      if ($('.ap__rail', form)) $('.ap__rail', form).hidden = false;
      form.classList.remove('is-sent');
      if (steps.length) go(0, true); else { say(''); show(form); }
    });
  });
})();
