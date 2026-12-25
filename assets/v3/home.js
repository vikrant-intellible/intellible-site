/* Homepage: one nudge of the wheel, trackpad or arrow key moves one full section. Touch keeps the browser's own snapping. */
(() => {
  'use strict';
  const fits = matchMedia('(min-width:1000px) and (min-height:600px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pages = [...document.querySelectorAll('#top,.p2,.p3,.p4,.p5')];
  let lock = 0, seen = 0, last = 0, sum = 0, used = false, at = 0;
  const top = (p) => Math.round(p.getBoundingClientRect().top + scrollY);
  const here = () => pages.reduce((b, p, i) => Math.abs(top(p) - scrollY) < Math.abs(top(pages[b]) - scrollY) ? i : b, 0);
  const go = (d) => {
    const now = performance.now(), i = Math.max(0, Math.min(pages.length - 1, (now < lock + 250 ? at : here()) + d));
    at = i; lock = now + 750; scrollTo({ top: top(pages[i]), behavior: calm.matches ? 'instant' : 'smooth' });
  };
  const off = () => !fits.matches || document.fullscreenElement || document.querySelector('dialog[open]');
  addEventListener('wheel', (e) => {
    if (off() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now(), y = e.deltaY * (e.deltaMode ? 33 : 1), d = Math.abs(y);
    // A trackpad keeps coasting after the fingers lift; only a new push counts as a new move
    if (now - seen > 160 || (now > lock && (d > last * 1.5 + 10 || (d >= last && d >= 50)))) { sum = 0; used = false; }
    seen = now; last = d; sum += y;
    if (!used && now > lock && Math.abs(sum) > 16) { used = true; go(sum > 0 ? 1 : -1); }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!d || off() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('video')) return;
    e.preventDefault(); if (!e.repeat) go(d);
  });
})();
