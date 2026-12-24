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
    ".ck{position:fixed;right:16px;bottom:16px;z-index:40;display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 32px);padding:8px 8px 8px 14px;border-radius:14px;background:#fbfaf6;border:1px solid #e0dbc9;box-shadow:0 10px 30px rgba(49,44,33,.14);color:#161210;font:13px/1.4 \"Inter Tight\",\"Helvetica Neue\",Arial,sans-serif}",
    ".ck[hidden]{display:none}",
    ".ck p{margin:0;max-width:220px}",
    ".ck a{text-decoration:underline;text-underline-offset:2px}",
    ".ck-btns{display:flex;gap:6px;flex:none}",
    ".ck-btns button{min-width:72px;height:32px;padding:0 12px;border-radius:999px;border:1px solid #010001;background:#010001;color:#eeeadc;font:500 13px \"Inter Tight\",\"Helvetica Neue\",Arial,sans-serif;cursor:pointer}",
    ".ck-btns button:hover{opacity:.88}",
    ".ck :focus-visible,.ck-set:focus-visible{outline:2px solid #ff9d00;outline-offset:3px}",
    ".ck-set{background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left}",
    ".ck-set:hover,.foot nav a:hover{text-decoration:underline}",
    /* while the banner is open, the footer gets extra room at the end of the page so its links can scroll clear of it */
    "html.ck-on .foot{padding-bottom:calc(var(--ck-h,64px) + 24px)}",
    /* phones: when no free spot exists, the banner docks under the header and the page makes room for it */
    "html.ck-top main{padding-top:calc(var(--ck-h,96px) + 8px)}",
    "html.ck-top .ck{top:calc(var(--head,64px) + 4px);bottom:auto!important}",
    "@media (max-width:640px){.ck{left:12px;right:12px;bottom:12px;width:auto;max-width:none;flex-direction:column;align-items:stretch;gap:8px;padding:10px 12px;font-size:14px}.ck p{max-width:none}.ck-btns{gap:8px}.ck-btns button{flex:1 1 0;font-size:14px}}",
    "@media (prefers-reduced-motion:no-preference){.ck{transition:opacity .2s ease}}"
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

  // Keep the banner clear of things people need to reach: call-to-action buttons (.btn, demo play
  // buttons, the bottom ask bar), pricing card bullets and footer links. The banner sits bottom-right;
  // if that spot covers one of them, it slides up the right edge, then tries the bottom-left corner.
  // It is position:fixed, so moving it never shifts page layout. scroll-padding-bottom lets keyboard
  // focus and in-page jumps land above the banner instead of behind it.
  var AVOID = ".btn, .play, [data-play], .askbar, .foot a, .foot button, .foot .meta, .plan li, .plan .desc, .plan-price, .plan-lab, .copy-btn, [data-mail], .soon-strip, main h1";
  var GAP = 8, TOPMIN = 72;
  function visible(e) {
    var q = e.getBoundingClientRect();
    if (!q.width || !q.height || q.bottom <= 0 || q.top >= window.innerHeight) return null;
    var cs = getComputedStyle(e);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") return null;
    return q;
  }
  function place() {
    if (!box || box.hidden) return;
    var root = document.documentElement;
    if (root.classList.contains("ck-top")) {
      // stay docked while open on phones; leave if the viewport grows past the phone breakpoint
      if (root.clientWidth <= 640) { root.style.setProperty("--ck-h", Math.ceil(box.getBoundingClientRect().height) + "px"); return; }
      root.classList.remove("ck-top");
    }
    box.style.bottom = box.style.left = box.style.right = "";
    var cs = getComputedStyle(box);
    var base = parseFloat(cs.bottom) || 0;
    var r = box.getBoundingClientRect();
    var h = r.height, w = r.width;
    var vh = window.innerHeight, vw = document.documentElement.clientWidth;
    document.documentElement.style.setProperty("--ck-h", Math.ceil(h) + "px");
    var obs = [];
    Array.prototype.forEach.call(document.querySelectorAll(AVOID), function (e) {
      if (box.contains(e) || e.closest("header")) return;
      var q = visible(e);
      if (q) obs.push(q);
    });
    function conflicts(bottom, left) {
      var top = vh - bottom - h, bot = vh - bottom, right = left + w;
      for (var i = 0; i < obs.length; i++) {
        var q = obs[i];
        if (q.left < right + GAP && q.right > left - GAP && q.top < bot + GAP && q.bottom > top - GAP) return true;
      }
      return false;
    }
    function scan(left) {
      if (!conflicts(base, left)) return base;
      for (var d = base + 2; d + h + TOPMIN <= vh; d += 2) if (!conflicts(d, left)) return d;
      return null;
    }
    var side = r.left, chosen = scan(side);
    if (chosen === null && vw > 640) {
      var alt = base;
      chosen = scan(alt);
      if (chosen !== null) { box.style.right = "auto"; box.style.left = alt + "px"; }
    }
    if (chosen === null && vw <= 640 && window.scrollY < 40) {
      // nothing on screen is safe to cover: dock under the header and push the page down instead
      root.classList.add("ck-top");
      root.style.scrollPaddingBottom = "";
      return;
    }
    if (chosen === null) chosen = base;
    if (chosen !== base) box.style.bottom = chosen + "px";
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
    document.documentElement.classList.add("ck-on");
    place();
    if (focus) box.querySelector("button").focus();
  }
  function hide() {
    if (!box) return;
    box.hidden = true;
    box.style.bottom = box.style.left = box.style.right = "";
    document.documentElement.classList.remove("ck-on", "ck-top");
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
