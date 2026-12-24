/* ======================================================================
   Sends a form's entry to the Submissions plugin. The theme's own scripts
   check the form and say how it went; this carries it:

     CapitalsDenSubmissions.send('contact', form, { name, email, … })
       resolves once it is kept; rejects with an Error in words to show, and
       .fields, the names of the fields it is about, when it is about some.

   It also puts a field nobody can see in each form, for robots to fill.
   ====================================================================== */
(() => {
  'use strict';
  const C = window.CAPITALS_DEN_SUBMISSIONS;
  if (!C || !C.url || !window.fetch) return;
  const began = Date.now();
  const traps = new WeakMap(), sent = new WeakMap();

  const trap = form => {
    if (traps.has(form)) return traps.get(form);
    const box = document.createElement('div'), input = document.createElement('input');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden';
    input.type = 'text';
    input.name = 'bsub_more';
    input.tabIndex = -1;
    input.autocomplete = 'off';
    box.appendChild(input);
    form.appendChild(box);
    traps.set(form, input);
    return input;
  };
  document.querySelectorAll('form[data-postcard], form[data-request]').forEach(trap);

  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

  // the same words sent again keep their key, so they are kept once
  const keyFor = (form, words) => {
    const was = sent.get(form);
    if (was && was.words === words) return was.key;
    const key = newKey();
    sent.set(form, { words, key });
    return key;
  };

  const send = (name, form, fields) => {
    const fail = (message, at) => { const e = new Error(message || C.sorry); e.fields = at || []; return e; };
    const stop = window.AbortController ? new AbortController() : null;
    const timer = stop && setTimeout(() => stop.abort(), 30000);
    return fetch(C.url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CapitalsDen-Submissions': '1' },
      body: JSON.stringify({
        form: name,
        fields,
        website: trap(form).value,
        ms: Date.now() - began,
        key: keyFor(form, JSON.stringify([name, fields])),
        page: location.pathname,
      }),
      signal: stop ? stop.signal : undefined,
    }).then(
      r => r.json().catch(() => ({})).then(j => {
        if (r.ok && j.ok) return j;
        throw fail(j.message && j.data ? j.message : '', j.data && j.data.fields);
      }),
      () => { throw fail(); }
    ).finally(() => clearTimeout(timer));
  };

  window.CapitalsDenSubmissions = { send };
})();
