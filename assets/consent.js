/* Intellible cookie choice and banner.
   Choice is kept in localStorage under "intellible-consent" ("granted" or "denied"); no cookie stores the choice.
   Before a choice: GA4 consent defaults stay denied, Clarity loads in no-cookie mode, Apollo loads (company-level).
   Accept: GA4 analytics_storage granted (ad_* stay denied), Clarity analytics consent granted.
   Decline: GA4 stays denied; Clarity and Apollo do not load on this or later visits.
   The banner is position:fixed, so it never shifts layout. */
(function () {
  "use strict";
  var KEY = "intellible-consent";
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  var CSS = [
    ".ck{position:fixed;left:16px;bottom:16px;z-index:40;display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 32px);padding:7px 7px 7px 14px;border-radius:16px;background:#fbfaf6;border:1px solid #e0dbc9;box-shadow:0 10px 30px rgba(49,44,33,.14);color:#161210;font:13px/1.4 \"Inter Tight\",\"Helvetica Neue\",Arial,sans-serif}",
    ".ck[hidden]{display:none}",
    ".ck p{margin:0;white-space:nowrap}",
    ".ck a{text-decoration:underline;text-underline-offset:2px}",
    ".ck-btns{display:flex;gap:6px;flex:none}",
    ".ck-btns button{min-width:76px;height:32px;padding:0 12px;border-radius:999px;border:1px solid #010001;background:#010001;color:#eeeadc;font:500 13px \"Inter Tight\",\"Helvetica Neue\",Arial,sans-serif;cursor:pointer}",
    ".ck-btns button:hover{opacity:.88}",
    ".ck :focus-visible,.ck-set:focus-visible{outline:2px solid #ff9d00;outline-offset:3px}",
    ".ck-set{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left}",
    ".ck-set:hover,.foot nav a:hover{text-decoration:underline}",
    "body:has(.askbar) .ck{bottom:72px}",
    "@media (max-width:640px){.ck{left:12px;right:12px;bottom:12px;width:auto;max-width:none;flex-direction:column;align-items:stretch;gap:8px;padding:10px 12px;font-size:14px}.ck p{white-space:normal}.ck-btns{gap:8px}.ck-btns button{flex:1 1 0;font-size:14px}body:has(.askbar) .ck{bottom:70px}}",    "@media (prefers-reduced-motion:no-preference){.ck{transition:opacity .2s ease}}"
  ].join("");

  var box = null, lastFocus = null;

  function build() {
    if (box) return box;
    var st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    box = document.createElement("div");
    box.className = "ck";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Cookies");
    box.hidden = true;
    box.innerHTML = '<p>We use cookies to see how the site is used. <a href="/privacy">Privacy</a></p>' +
      '<div class="ck-btns"><button type="button" data-ck="granted">Accept</button><button type="button" data-ck="denied">Decline</button></div>';
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-ck]");
      if (b) choose(b.getAttribute("data-ck"));
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && get()) hide();
    });
    document.body.appendChild(box);
    return box;
  }

  // Keep the banner clear of call-to-action buttons (.btn, the demo play button, the bottom ask bar).
  // The banner is position:fixed, so moving it never shifts page layout. scroll-padding-bottom lets
  // keyboard focus and in-page jumps land above the banner instead of behind it.
  var CTA = ".btn, .play, .askbar";
  var GAP = 8;
  function visible(e) {
    var q = e.getBoundingClientRect();
    if (!q.width || !q.height || q.bottom <= 0 || q.top >= window.innerHeight) return null;
    var cs = getComputedStyle(e);
    if (cs.visibility === "hidden" || cs.display === "none") return null;
    return q;
  }
  function hits(b, q) { return q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top; }
  function place() {
    if (!box || box.hidden) return;
    box.style.bottom = "";
    var base = parseFloat(getComputedStyle(box).bottom) || 0;
    var h = box.getBoundingClientRect().height;
    var vh = window.innerHeight;
    var ctas = [];
    Array.prototype.forEach.call(document.querySelectorAll(CTA), function (e) {
      if (box.contains(e) || e.closest("header")) return;
      var q = visible(e);
      if (q) ctas.push(q);
    });
    function conflicts(bottom) {
      var b = box.getBoundingClientRect();
      var top = vh - bottom - h, bot = vh - bottom;
      for (var i = 0; i < ctas.length; i++) {
        var q = ctas[i];
        if (q.left < b.right + GAP && q.right > b.left - GAP && q.top < bot + GAP && q.bottom > top - GAP) return true;
      }
      return false;
    }
    var chosen = base;
    if (conflicts(base)) {
      chosen = null;
      for (var d = base + 2; d + h + GAP <= vh - 72; d += 2) {
        if (!conflicts(d)) { chosen = d; break; }
      }
      if (chosen === null) {
        for (var u = base - 2; u >= 4; u -= 2) {
          if (!conflicts(u)) { chosen = u; break; }
        }
      }
      if (chosen === null) chosen = base;
      if (chosen !== base) box.style.bottom = chosen + "px";
    }
    document.documentElement.style.scrollPaddingBottom = Math.ceil(chosen + h + GAP) + "px";
  }
  var placeQueued = false;
  function queuePlace() {
    if (placeQueued) return;
    placeQueued = true;
    requestAnimationFrame(function () { placeQueued = false; place(); });
  }

  function show(focus) {
    build();
    box.hidden = false;
    place();
    if (focus) box.querySelector("button").focus();
  }
  function hide() {
    if (!box) return;
    box.hidden = true;
    box.style.bottom = "";
    document.documentElement.style.scrollPaddingBottom = "";
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function clarityConsent(granted) {
    if (typeof window.clarity !== "function") return;
    window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: granted ? "granted" : "denied" });
  }

  function choose(v) {
    var prev = get();
    set(v);
    if (v === "granted") {
      if (window.gtag) window.gtag("consent", "update", { analytics_storage: "granted" });
      if (prev === "denied") { location.reload(); return; }
      clarityConsent(true);
    } else {
      clarityConsent(false);
    }
    hide();
  }

  function init() {
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest("[data-cookie-settings]");
      if (!t) return;
      e.preventDefault();
      lastFocus = t;
      show(true);
    });
    window.addEventListener("scroll", queuePlace, { passive: true });
    window.addEventListener("resize", queuePlace);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queuePlace);
    window.addEventListener("load", queuePlace);
    if (!get()) show(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
