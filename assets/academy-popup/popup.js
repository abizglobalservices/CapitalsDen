/* ==========================================================================
   Capital's Den Academy Popup, on the Academy page only.
   --------------------------------------------------------------------------
   Opens on whichever comes first (time on the page, scroll depth, the cursor
   leaving the top of the window) or on the page's Book buttons, and asks once:
   a dismissal is remembered for the set number of days, a request for good.
   It never opens while the booking form is on screen.

   It also takes the page's own booking form, when the theme hands it over:

     window.CapitalsDenAcademyPopup.send(email, { name, phone })
                                                 resolves once the request is
                                                 kept; rejects with an Error in
                                                 words to show, and .field, the
                                                 field it is about (name, email
                                                 or phone) when it is about one
     window.CapitalsDenAcademyPopup.takesPageForm whether it does
     window.CapitalsDenAcademyPopup.fields        what it takes (since 1.1.0)

   Both forms ask for a first name (needed), an email, and a phone number if
   they like. A page from before that sends no name, and is taken as it was.

   Events on document, for GA4 or the Meta pixel:
     capitalsden:academy-popup:open     it opened
     capitalsden:academy-popup:submit   a request went through ({ detail: { source } })
   ========================================================================== */

(function () {
  "use strict";

  var CFG = {};
  var KEY = "capitalsden:academy-popup";
  var SKEY = KEY + ":sid";
  var began = Date.now();

  function merge(raw) {
    if (!raw) return;
    for (var k in raw) if (Object.prototype.hasOwnProperty.call(raw, k)) CFG[k] = raw[k];
  }
  merge(window.CapitalsDenAcademyPopupConfig);

  /* The config also rides on the markup. Prefer it: an optimiser that combines
     or defers scripts can separate an inline block from this file. */
  function readConfig(el) {
    var raw = el && el.getAttribute("data-config");
    if (!raw) return;
    try { merge(JSON.parse(raw)); } catch (e) { /* keep the inline one */ }
  }

  var preview = /[?&]bacad_preview=1\b/.test(window.location.search);

  /* --- who, and from what ------------------------------------------------- */

  function sessionId() {
    try {
      var id = sessionStorage.getItem(SKEY);
      if (!id) {
        id = (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 24);
        sessionStorage.setItem(SKEY, id);
      }
      return id;
    } catch (e) {
      return "";
    }
  }

  function device() {
    return (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ? "mobile" : "desktop";
  }

  var lastTrigger = "unknown";

  /* Every open, dismissal and view of the page's form, for the Entries screen.
     sendBeacon survives the page closing, which is when a dismissal happens. */
  function track(event, source, trigger) {
    if (!CFG.track) return;
    var body = new URLSearchParams({
      action: "bacad_track",
      event: event,
      source: source || "popup",
      session: sessionId(),
      trigger: trigger || lastTrigger,
      device: device(),
      page: window.location.href
    });
    try {
      if (navigator.sendBeacon) { navigator.sendBeacon(CFG.track, body); return; }
    } catch (e) { /* fall through */ }
    try {
      fetch(CFG.track, { method: "POST", body: body, keepalive: true, credentials: "same-origin" });
    } catch (e) { /* counting must never break the page */ }
  }

  /* --- memory --------------------------------------------------------------
     localStorage can throw in private modes; failing to read means it shows. */

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  function write(patch) {
    try {
      var next = read();
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) next[k] = patch[k];
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch (e) { /* nothing worth breaking over */ }
  }

  function suppressed() {
    if (preview) return false;
    var s = read();
    if (s.converted) return true;
    var days = typeof CFG.days === "number" ? CFG.days : 14;
    if (!s.dismissedAt) return false;
    if (days <= 0) return true;
    return (Date.now() - s.dismissedAt) < days * 86400000;
  }

  /* --- sending a request ---------------------------------------------------- */

  function words(key, fallback) {
    return (CFG.words && CFG.words[key]) || fallback;
  }

  function sorry() {
    return words("sorry", "It didn’t go through. Please try again, or write to %s and we will book you in.").replace("%s", CFG.mail || "info@abizglobalservices.github.io/CapitalsDen");
  }

  function send(email, source, extra) {
    extra = extra || {};
    if (!CFG.lead || !window.fetch) return Promise.reject(new Error(sorry()));
    var body = {
      email: email,
      source: source,
      session: sessionId(),
      trigger: extra.trigger || "unknown",
      device: device(),
      page: window.location.href,
      website: extra.website || "",
      ms: Date.now() - began
    };
    // Only when the form asked: the server then needs the name.
    if (typeof extra.name === "string") body.name = extra.name;
    if (typeof extra.phone === "string") body.phone = extra.phone;
    return fetch(CFG.lead, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CapitalsDen-Academy": "1" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j && j.ok) {
          write({ converted: true });
          document.dispatchEvent(new CustomEvent("capitalsden:academy-popup:submit", { detail: { source: source } }));
          return j;
        }
        var e = new Error(j && j.message ? j.message : sorry());
        e.status = r.status;
        e.field = j && j.data && typeof j.data.field === "string" ? j.data.field : "";
        throw e;
      });
    }, function () {
      throw new Error(sorry());
    });
  }

  /* The page's own form, handed over by the theme. */
  window.CapitalsDenAcademyPopup = {
    send: function (email, more) {
      more = more || {};
      return send(email, "page", { name: more.name, phone: more.phone });
    },
    fields: ["name", "email", "phone"],
    get takesPageForm() { return !!CFG.pageForm; },
    open: function () { if (api.open) api.open("click"); }
  };

  var api = {};

  /* --- the page's booking form, counted ---------------------------------------
     A view is logged once a visit, when the form first comes into sight, so
     it has a funnel of its own: reached the form, then asked or not. */

  function watchPageForm() {
    if (!CFG.pageForm) return;
    var form;
    try { form = document.querySelector(CFG.pageForm); } catch (e) { return; }
    if (!form) return;

    var seen = false;
    try { seen = sessionStorage.getItem(KEY + ":form-seen") === "1"; } catch (e) { /* ignore */ }
    if (seen || !("IntersectionObserver" in window)) return;

    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (!entries[i].isIntersecting) continue;
        io.disconnect();
        try { sessionStorage.setItem(KEY + ":form-seen", "1"); } catch (e) { /* ignore */ }
        track("shown", "page", "scroll");
        return;
      }
    }, { threshold: 0.25 });
    io.observe(form);
  }

  /* --- the popup -------------------------------------------------------------- */

  var root = null, panel = null, form = null, field = null, state = null, done = null, go = null;
  var fields = {};   // name, email, phone: the inputs
  var opened = false, lastFocus = null, scrollY = 0;

  function busy() {
    if (!CFG.busy) return false;
    var nodes;
    try { nodes = document.querySelectorAll(CFG.busy); } catch (e) { return false; }
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.bottom > 0 && r.top < (window.innerHeight || 0)) return true;
    }
    return false;
  }

  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]),' +
                  'select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function focusable() {
    return Array.prototype.filter.call(panel.querySelectorAll(FOCUSABLE), function (el) {
      return el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement;
    });
  }

  function onKeydown(e) {
    if (e.key === "Escape") { e.preventDefault(); close("escape"); return; }
    if (e.key !== "Tab") return;
    var items = focusable();
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* The page holds still behind it. The site's weighted scroll is told to let
     go, or a wheel turned over the dialog would move the page under it. */
  function glide(on) {
    try { if (window.B3 && window.B3.glide && window.B3.glide.lock) window.B3.glide.lock(on); } catch (e) { /* ignore */ }
  }

  function lock() {
    scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    glide(true);
    document.documentElement.classList.add("bacad-locked");
    document.body.style.position = "fixed";
    document.body.style.top = -scrollY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  }

  function unlock() {
    document.documentElement.classList.remove("bacad-locked");
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    window.scrollTo(0, scrollY);
    glide(false);
  }

  function say(text, how) {
    state.textContent = text || "";
    if (how) state.setAttribute("data-state", how); else state.removeAttribute("data-state");
  }

  /* A field marked wrong, and its pill, or put right. */
  function wrong(el, on) {
    if (!el) return;
    var pill = el.closest ? el.closest(".bacad__pill") : null;
    if (pill) pill.classList.toggle("is-wrong", !!on);
    if (on) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  }

  function allRight() {
    for (var k in fields) if (Object.prototype.hasOwnProperty.call(fields, k)) wrong(fields[k], false);
  }

  /* The first thing wrong, as [field, words], or null. The server's rules. */
  function check(v) {
    if (!v.name || /https?:|www\.|[<>@]/i.test(v.name)) return ["name", words("name", "Please enter your first name.")];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) return ["email", words("invalid", "Please enter a valid email address.")];
    if (v.phone) {
      var digits = v.phone.replace(/\D/g, "").length;
      if (!/^\+?[\d\s().\-\/]+(?:(?:x|ext\.?)\s*\d+)?$/i.test(v.phone) || digits < 7 || digits > 20) {
        return ["phone", words("phone", "Please check your phone number, or leave it empty.")];
      }
    }
    return null;
  }

  /* Each opening starts at the form: someone who asked before and clicks Book
     again may want to ask with another address. */
  function reset() {
    root.classList.remove("is-done");
    allRight();
    done.hidden = true;
    say("");
  }

  function open(why) {
    if (opened) return;
    opened = true;
    lastTrigger = why || "unknown";
    reset();
    track("shown");

    lastFocus = document.activeElement;
    root.hidden = false;
    lock();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.add("is-open"); });
    });
    document.addEventListener("keydown", onKeydown, true);

    /* The field takes focus where there is a pointer; on a phone the panel
       does, so the keyboard does not cover the sheet before it is read. */
    var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (!coarse && field && !root.classList.contains("is-done")) field.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });

    document.dispatchEvent(new CustomEvent("capitalsden:academy-popup:open"));
  }
  api.open = open;

  function close(reason) {
    if (!opened) return;
    opened = false;
    root.classList.remove("is-open");
    document.removeEventListener("keydown", onKeydown, true);

    if (reason !== "converted") {
      write({ dismissedAt: Date.now() });
      track("dismissed");
    }

    var finish = function () {
      root.hidden = true;
      unlock();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { finish(); return; }
    var fired = false;
    var once = function () { if (!fired) { fired = true; finish(); } };
    setTimeout(once, 650);
  }

  function answered() {
    root.classList.add("is-done");
    done.hidden = false;
    done.focus({ preventScroll: true });
    setTimeout(function () { close("converted"); }, 3600);
  }

  function onSubmit(e) {
    var v = {
      name: fields.name ? (fields.name.value || "").trim().replace(/\s+/g, " ") : "",
      email: (fields.email.value || "").trim(),
      phone: fields.phone ? (fields.phone.value || "").trim() : ""
    };
    allRight();
    var bad = check(v);
    if (bad) {
      e.preventDefault();
      wrong(fields[bad[0]], true);
      say(bad[1], "error");
      fields[bad[0]].focus();
      return;
    }
    if (!window.fetch || !CFG.lead) return;   // the plain way: admin-post.php, and back
    e.preventDefault();

    var trap = form.querySelector('input[name="website"]');
    go.disabled = true;
    say(words("sending", "Sending…"));
    send(v.email, "popup", { trigger: lastTrigger, website: trap ? trap.value : "", name: v.name, phone: v.phone }).then(function () {
      say("");
      form.reset();
      answered();
    }, function (err) {
      var at = err && err.field ? err.field : (err && err.status === 400 ? "email" : "");
      if (fields[at]) wrong(fields[at], true);
      say(err && err.message ? err.message : sorry(), "error");
    }).then(function () { go.disabled = false; });
  }

  /* --- when it opens by itself --------------------------------------------------
     A moment that comes while the booking form is on screen is not spent: it
     waits, and is taken at the first chance after the visitor scrolls away. */

  var parked = false, retryTimer = null, pendingWhy = "unknown";

  function onRetryScroll() {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(function () {
      if (opened || suppressed()) { unpark(); return; }
      if (busy()) return;
      unpark();
      open(pendingWhy);
    }, 250);
  }
  function unpark() { parked = false; clearTimeout(retryTimer); window.removeEventListener("scroll", onRetryScroll); }
  function park() { if (parked) return; parked = true; window.addEventListener("scroll", onRetryScroll, { passive: true }); }

  function maybeOpen(why) {
    if (opened || suppressed()) return;
    pendingWhy = why || "unknown";
    if (busy()) { park(); return; }
    open(pendingWhy);
  }

  function arm() {
    if (preview) { open("preview"); return; }
    if (suppressed()) return;

    if (CFG.delay > 0) setTimeout(function () { maybeOpen("delay"); }, CFG.delay);

    if (CFG.scroll > 0) {
      var onScroll = function () {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var pct = max > 0 ? ((window.pageYOffset || doc.scrollTop) / max) * 100 : 0;
        if (pct >= CFG.scroll) { window.removeEventListener("scroll", onScroll); maybeOpen("scroll"); }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (CFG.exitIntent && fine) {
      document.addEventListener("mouseout", function (e) {
        if (e.relatedTarget || e.clientY > 8) return;
        maybeOpen("exit");
      });
    }
  }

  /* --- the buttons that open it ----------------------------------------------
     data-bacad-open, or the set selector (the page's Book buttons). A click is
     a deliberate ask, so it opens even after a dismissal. Caught on the way
     down, before the site glides the page to the form, and never inside the
     form's own band, whose button submits its form. */

  function opener(target) {
    if (!target || !target.closest) return null;
    var manual = target.closest("[data-bacad-open]");
    if (manual) return manual;
    if (!CFG.openOn) return null;
    var el;
    try { el = target.closest(CFG.openOn); } catch (err) { return null; }
    if (!el || root.contains(el)) return null;
    if (CFG.busy) { try { if (el.closest(CFG.busy)) return null; } catch (err) { /* ignore */ } }
    return el;
  }

  function boot() {
    root = document.getElementById("bacad");

    if (!root) {
      readConfig(document.getElementById("bacad-config"));
      watchPageForm();
      return;
    }

    readConfig(root);
    panel = root.querySelector(".bacad__panel");
    form = root.querySelector(".bacad__form");
    fields = {
      name: root.querySelector('input[name="name"]'),
      email: root.querySelector('input[name="email"]'),
      phone: root.querySelector('input[name="phone"]')
    };
    field = fields.name || fields.email;   // the first, which takes focus
    state = root.querySelector(".bacad__state");
    done = root.querySelector(".bacad__done");
    go = root.querySelector(".bacad__go");
    if (!panel || !form || !fields.email || !state || !done || !go) return;

    watchPageForm();

    var ms = form.querySelector('input[name="ms"]');
    form.addEventListener("submit", function (e) {
      form.querySelector('input[name="session"]').value = sessionId();
      form.querySelector('input[name="trigger"]').value = lastTrigger;
      form.querySelector('input[name="device"]').value = device();
      if (ms) ms.value = String(Date.now() - began);
      onSubmit(e);
    });
    Object.keys(fields).forEach(function (k) {
      var el = fields[k];
      if (!el) return;
      el.addEventListener("input", function () {
        if (!el.hasAttribute("aria-invalid")) return;
        wrong(el, false);
        if (!form.querySelector("[aria-invalid]")) say("");
      });
    });

    Array.prototype.forEach.call(root.querySelectorAll("[data-bacad-close]"), function (el) {
      el.addEventListener("click", function () { close("dismiss"); });
    });

    document.addEventListener("click", function (e) {
      if (e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var el = opener(e.target);
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      open("click");
    }, true);

    if (CFG.openOn) {
      try {
        Array.prototype.forEach.call(document.querySelectorAll(CFG.openOn), function (el) {
          if (!root.contains(el) && !(CFG.busy && el.closest(CFG.busy))) el.setAttribute("aria-haspopup", "dialog");
        });
      } catch (err) { /* a malformed selector leaves the page alone */ }
    }

    /* Back from the plain way (no JavaScript at the time, or no fetch). */
    var back = root.getAttribute("data-state");
    if (back === "ok") {
      write({ converted: true });
      open("unknown");
      answered();
      return;
    }
    var backs = { name: "name", invalid: "email", phone: "phone" };
    if (backs[back]) {
      open("unknown");
      wrong(fields[backs[back]], true);
      say(words(back, back === "invalid" ? "Please enter a valid email address." : back === "name" ? "Please enter your first name." : "Please check your phone number, or leave it empty."), "error");
      return;
    }

    arm();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
