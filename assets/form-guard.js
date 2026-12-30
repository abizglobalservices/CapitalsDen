/* Capital's Den community link: paste the real WhatsApp community invite
   URL between the quotes below and every Join WhatsApp Community button
   on the whole site will point to it. Leave empty until the real link
   arrives; buttons then go to the contact page join section. */
window.CD_WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/LNNUajKDKimLR6Cjjtjvij';
(function () {
  var url = window.CD_WHATSAPP_COMMUNITY_URL;
  if (!url) return;
  function apply() {
    document.querySelectorAll('a[href*="#join-community"], #join-community a[href^="mailto:"]').forEach(function (a) {
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
/* Static copy guard: forms are visual placeholders until connected to a backend. */
(function () {
  if (window.fetch) {
    var realFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = (typeof input === 'string') ? input : (input && input.url) || '';
      if (url.indexOf('api-mock.json') !== -1) {
        return Promise.resolve(new Response('{}', {status: 200, headers: {'Content-Type': 'application/json'}}));
      }
      return realFetch(input, init);
    };
  }
  if (navigator.sendBeacon) {
    var realBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      if (typeof url === 'string' && url.indexOf('api-mock.json') !== -1) return true;
      return realBeacon(url, data);
    };
  }
  if (window.XMLHttpRequest) {
    var realOpen = XMLHttpRequest.prototype.open;
    var realSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      this.__staticMock = (typeof url === 'string' && url.indexOf('api-mock.json') !== -1);
      return realOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__staticMock) {
        var xhr = this;
        setTimeout(function () {
          Object.defineProperty(xhr, 'readyState', {value: 4});
          Object.defineProperty(xhr, 'status', {value: 200});
          Object.defineProperty(xhr, 'responseText', {value: '{}'});
          Object.defineProperty(xhr, 'response', {value: '{}'});
          if (xhr.onreadystatechange) xhr.onreadystatechange();
          if (xhr.onload) xhr.onload();
          xhr.dispatchEvent(new Event('load'));
          xhr.dispatchEvent(new Event('loadend'));
        }, 0);
        return;
      }
      return realSend.apply(this, arguments);
    };
  }
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    e.stopPropagation();
    var form = e.target;
    var note = form.querySelector('[data-static-form-note]');
    if (!note) {
      note = document.createElement('p');
      note.setAttribute('data-static-form-note', '1');
      note.setAttribute('role', 'status');
      note.textContent = 'This form is not connected yet. Please use the contact details on this page.';
      form.appendChild(note);
    }
  }, true);
})();
/* Capital's Den social links: paste each real profile URL between its
   quotes below and that name becomes a link everywhere it appears.
   Leave empty until the real link arrives; the name then shows as
   plain text, no fake link. */
window.CD_SOCIAL_LINKS = { linkedin: '', instagram: '', youtube: '', facebook: '', twitter: '' };
(function () {
  var links = window.CD_SOCIAL_LINKS || {};
  document.querySelectorAll('[data-cd-social]').forEach(function (el) {
    var url = links[el.getAttribute('data-cd-social')];
    if (!url) return;
    var a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = el.textContent;
    el.replaceWith(a);
  });
})();
/* Simple tabs for workspace/onboarding sections. TradingView widgets in a
   hidden panel load at zero width and show "Something went wrong", so lazy
   placeholders (data-cd-tv-lazy) only become real scripts once their panel
   is visible. One automatic retry if no iframe appears. */
(function () {
  function loadLazy(panel) {
    panel.querySelectorAll('iframe[data-cd-tv-frame]').forEach(function (f) {
      if (!f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-cd-tv-frame'));
    });
    panel.querySelectorAll('script[data-cd-tv-lazy]').forEach(function (ph) {
      var s = document.createElement('script');
      s.type = 'text/javascript'; s.async = true;
      s.src = ph.getAttribute('data-cd-tv-lazy');
      s.textContent = ph.textContent;
      ph.replaceWith(s);
      setTimeout(function () {
        var box = s.parentNode;
        if (box && !box.querySelector('iframe') && !s.getAttribute('data-cd-tv-retried')) {
          var s2 = document.createElement('script');
          s2.type = 'text/javascript'; s2.async = true; s2.src = s.src;
          s2.textContent = s.textContent; s2.setAttribute('data-cd-tv-retried', '1');
          s.replaceWith(s2);
        }
      }, 8000);
    });
  }
  document.querySelectorAll('[data-cd-tabs]').forEach(function (box) {
    var tabs = box.querySelectorAll('[data-cd-tab]');
    var panels = box.querySelectorAll('[data-cd-panel]');
    panels.forEach(function (p) { if (!p.hidden) loadLazy(p); });
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
        panels.forEach(function (p) {
          p.hidden = p.getAttribute('data-cd-panel') !== tab.getAttribute('data-cd-tab');
          if (!p.hidden) loadLazy(p);
        });
      });
    });
  });
})();
