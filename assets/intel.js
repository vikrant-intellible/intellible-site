// /loss-intelligence: findings timeline, the seven-questions cover-flow, the four team tabs and link previews. The CRM-vs-notes comparison is a static table and needs no JS. Content is complete without this file.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Timeline: five findings. Without JS they are a stacked list. With JS: a step rail that
  // auto-advances while in view (not with reduced motion), pausing on hover, focus and manual picks.
  const fx = document.querySelector('[data-findings]');
  if (fx) {
    const top = fx.querySelector('.fx-top');
    const tabs = [...fx.querySelectorAll('.fx-tab')];
    const items = [...fx.querySelectorAll('.fx-item')];
    const play = fx.querySelector('[data-findings-toggle]');
    const DUR = 4800, RESUME = 9000;
    let cur = 0, t = 0, last = 0, inView = false, hover = false, focusIn = false, userPaused = false, manualAt = 0;

    items.forEach((it, i) => { it.setAttribute('role', 'tabpanel'); it.setAttribute('aria-labelledby', tabs[i].id); });
    const fill = f => { const bar = tabs[cur].querySelector('.fx-trk i'); bar.style.setProperty('--f', f); };
    const show = (i, focus) => {
      cur = (i + items.length) % items.length;
      t = 0;
      tabs.forEach((b, k) => {
        const on = k === cur;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        b.classList.toggle('done', k < cur);
        b.querySelector('.fx-trk i').style.removeProperty('--f');
      });
      items.forEach((it, k) => { it.classList.toggle('on', k === cur); it.toggleAttribute('inert', k !== cur); });
      fx.dataset.active = String(cur + 1);
      fill(reduce ? 1 : 0);
      if (focus) tabs[cur].focus();
    };
    const manual = i => { manualAt = performance.now(); show(i, false); };

    top.hidden = false;
    fx.classList.add('is-live');
    show(0);

    tabs.forEach((b, i) => {
      b.addEventListener('click', () => manual(i));
      b.addEventListener('keydown', e => {
        const k = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: items.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        manualAt = performance.now();
        show(k, true);
      });
    });

    if (reduce) {
      play.hidden = true;
      fx.dataset.auto = 'off';
    } else {
      const setPlay = () => {
        play.textContent = userPaused ? 'Play' : 'Pause';
        play.setAttribute('aria-label', userPaused ? 'Play the findings automatically' : 'Pause the findings');
      };
      play.removeAttribute('aria-pressed');
      setPlay();
      play.addEventListener('click', () => { userPaused = !userPaused; manualAt = 0; setPlay(); });
      fx.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
      fx.addEventListener('pointerleave', () => { hover = false; });
      fx.addEventListener('focusin', () => { focusIn = true; });
      fx.addEventListener('focusout', e => { if (!fx.contains(e.relatedTarget)) focusIn = false; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: .35 }).observe(fx);
      } else inView = true;

      const tick = now => {
        const dt = last ? Math.min(now - last, 100) : 0;
        last = now;
        const paused = !inView || hover || focusIn || userPaused || document.hidden || (manualAt && now - manualAt < RESUME);
        fx.dataset.auto = paused ? 'paused' : 'running';
        if (!paused) {
          t += dt;
          if (t >= DUR) show(cur + 1);
          else fill((t / DUR).toFixed(4));
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // Seven questions: cover-flow reel. Without JS the cards are a plain grid. With JS one card is active;
  // on wide reels it opens into a landscape hero and the others fold into slat buttons. Manual only.
  const cf = document.querySelector('[data-coverflow]');
  if (cf) {
    const reel = cf.querySelector('.cf-reel');
    const cards = [...cf.querySelectorAll('.cf-card')];
    const slats = cards.map(c => c.querySelector('.cf-slat'));
    const ctl = cf.querySelector('.cf-ctl');
    const curEl = cf.querySelector('[data-cf-cur]');
    const live = cf.querySelector('.cf-live');
    const n = cards.length;
    let cur = 0, wide = false, hover = false, prevD = cards.map((_, i) => i), first = true;
    const off = i => { let d = (i - cur) % n; if (d < 0) d += n; if (d > n / 2) d -= n; return d; };

    const setMode = () => {
      const nowWide = reel.clientWidth >= 860;
      if (nowWide === wide) return;
      wide = nowWide;
      first = true;
      cf.classList.toggle('is-wide', wide);
      if (!wide) cards.forEach(c => { c.style.left = c.style.top = c.style.width = c.style.height = ''; });
    };
    const layout = () => {
      if (!wide) return;
      const W = reel.clientWidth;
      const A = Math.min(600, W - 2 * 190), AH = 400, gap = 22;
      const sw = [0, 150, 124, 104], sh = [AH, 300, 280, 262];
      cf.style.setProperty('--aw', A + 'px');
      cf.style.setProperty('--ah', AH + 'px');
      const cx = W / 2;
      cards.forEach((c, i) => {
        const d = off(i), a = Math.abs(d), s = Math.sign(d);
        let x, w = a ? sw[Math.min(a, 3)] : A;
        if (!a) x = cx - A / 2;
        else {
          let edge = A / 2 + gap;
          for (let k = 1; k < a; k++) edge += sw[k] + gap;
          x = s > 0 ? cx + edge : cx - edge - w;
        }
        const h = sh[Math.min(a, 3)];
        // a card that wraps around the loop jumps without animating across the reel
        c.classList.toggle('nt', first || Math.abs(d - prevD[i]) > 3);
        c.style.left = Math.round(x) + 'px';
        c.style.top = Math.round((AH - h) / 2) + 'px';
        c.style.width = Math.round(w) + 'px';
        c.style.height = Math.round(h) + 'px';
      });
      first = false;
    };

    const show = (i, opts = {}) => {
      const had = cf.contains(document.activeElement) && document.activeElement !== cf;
      prevD = cards.map((_, k) => off(k));
      cur = (i + n) % n;
      setMode();
      cards.forEach((c, k) => {
        const d = off(k), on = d === 0;
        c.classList.toggle('on', on);
        c.dataset.side = d < 0 ? 'l' : 'r';
        c.querySelector('.cf-body').toggleAttribute('inert', !on);
        if (!on && !wide) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
        const sl = slats[k];
        sl.tabIndex = !on && wide && Math.abs(d) <= 2 ? 0 : -1;
        sl.toggleAttribute('inert', on || !wide);
      });
      curEl.textContent = String(cur + 1);
      if (opts.announce) live.textContent = 'Question ' + (cur + 1) + ' of ' + n + ': ' + cards[cur].querySelector('h3').textContent;
      layout();
      requestAnimationFrame(() => cards.forEach(c => c.classList.remove('nt')));
      // keep focus inside the carousel if the focused slat just became the active card
      if (had && (!document.activeElement || document.activeElement === document.body || !cf.contains(document.activeElement))) cards[cur].focus({ preventScroll: true });
    };
    const go = (i, focusCard) => { show(i, { announce: true }); if (focusCard) cards[cur].focus({ preventScroll: true }); };

    cards.forEach((c, i) => {
      c.tabIndex = -1;
      c.setAttribute('role', 'group');
      c.setAttribute('aria-roledescription', 'slide');
      c.setAttribute('aria-label', (i + 1) + ' of ' + n);
      slats[i].addEventListener('click', () => go(i, true));
    });
    cf.setAttribute('role', 'region');
    cf.setAttribute('aria-roledescription', 'carousel');
    cf.setAttribute('aria-label', 'Seven questions');
    cf.querySelector('[data-cf-prev]').addEventListener('click', () => go(cur - 1));
    cf.querySelector('[data-cf-next]').addEventListener('click', () => go(cur + 1));
    const key = e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = { ArrowLeft: cur - 1, ArrowRight: cur + 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault();
      go(k, false);
    };
    cf.addEventListener('keydown', key);
    cf.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    cf.addEventListener('pointerleave', () => { hover = false; });
    document.addEventListener('keydown', e => {
      // hovered but not focused: only when nothing else on the page holds focus
      const a = document.activeElement;
      if (!hover || (a && a !== document.body && a.id !== 'main')) return;
      key(e);
    });
    // swipe (touch): horizontal flick of 40px or more
    let sx = 0, sy = 0, tracking = false;
    reel.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = e.touches.length === 1; }, { passive: true });
    reel.addEventListener('touchend', e => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });

    ctl.hidden = false;
    cf.classList.add('is-live');
    show(0);
    if ('ResizeObserver' in window) new ResizeObserver(() => { first = true; show(cur); }).observe(reel);
    else addEventListener('resize', () => { first = true; show(cur); });
  }

  // Teams: settings-style tabs (Sales, Customer success, Product, Leadership). Without JS the four
  // panels stack; #team-* anchors land on the matching panel. With JS the tabs auto-advance every
  // 4.8s while in view, pausing on hover, keyboard focus and for a while after a manual pick.
  // No auto-advance with reduced motion.
  const vt = document.querySelector('[data-vtabs]');
  if (vt) {
    const rail = vt.querySelector('.vt-rail');
    const tabs = [...vt.querySelectorAll('.vt-tab')];
    const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const mq = matchMedia('(max-width: 720px)');
    const DUR = 4800, RESUME = 12000;
    let cur = 0, t = 0, last = 0, inView = false, hover = false, focusIn = false, manualAt = 0;
    rail.setAttribute('role', 'tablist');
    const orient = () => rail.setAttribute('aria-orientation', mq.matches ? 'horizontal' : 'vertical');
    orient();
    mq.addEventListener ? mq.addEventListener('change', orient) : mq.addListener(orient);
    tabs.forEach((t, i) => { t.setAttribute('role', 'tab'); panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', t.id); panels[i].tabIndex = 0; });
    const fill = f => tabs.forEach((b, k) => { if (k === cur) b.style.setProperty('--f', f); else b.style.removeProperty('--f'); });
    const show = (i, focus) => {
      cur = (i + tabs.length) % tabs.length;
      t = 0;
      tabs.forEach((t, k) => { const on = k === cur; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, k) => { p.classList.toggle('on', k === cur); p.toggleAttribute('inert', k !== cur); });
      fill(1);
      if (focus) tabs[cur].focus();
    };
    const manual = () => { manualAt = performance.now(); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { manual(); show(i); });
      t.addEventListener('keydown', e => {
        const v = !mq.matches;
        const map = v ? { ArrowDown: cur + 1, ArrowUp: cur - 1 } : { ArrowRight: cur + 1, ArrowLeft: cur - 1 };
        map.Home = 0; map.End = tabs.length - 1;
        const k = map[e.key];
        if (k === undefined) return;
        e.preventDefault();
        manual();
        show(k, true);
      });
    });
    const fromHash = () => { const i = panels.findIndex(p => '#' + p.id === location.hash); if (i > -1) { manual(); show(i); } return i > -1; };
    rail.hidden = false;
    vt.classList.add('is-live');
    if (!fromHash()) show(0);
    addEventListener('hashchange', fromHash);

    if (reduce) vt.dataset.auto = 'off';
    else {
      vt.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
      vt.addEventListener('pointerleave', () => { hover = false; });
      vt.addEventListener('focusin', () => { focusIn = true; });
      vt.addEventListener('focusout', e => { if (!vt.contains(e.relatedTarget)) focusIn = false; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: .4 }).observe(vt);
      } else inView = true;
      const tick = now => {
        const dt = last ? Math.min(now - last, 100) : 0;
        last = now;
        const paused = !inView || hover || focusIn || document.hidden || (manualAt && now - manualAt < RESUME);
        vt.dataset.auto = paused ? 'paused' : 'running';
        if (!paused) {
          t += dt;
          if (t >= DUR) show(cur + 1);
          else fill((t / DUR).toFixed(3));
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  // Link index: a preview card docked in the left column under "Read more" shows the hovered or
  // keyboard-focused link (fine pointers, wider than 900px). It sits beside the links, never over
  // them, and its height is reserved for the tallest preview so the page never shifts.
  // It is aria-hidden; the links work without JS.
  const lp = document.querySelector('.lx .lp');
  const lxs = [...document.querySelectorAll('.lx-a[data-pv-desc]')];
  if (lp && lxs.length) {
    const lx = lp.closest('.lx');
    const can = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    const t = lp.querySelector('.lp-t'), d = lp.querySelector('.lp-d'), u = lp.querySelector('.lp-url');
    const body = lp.querySelector('.lp-body');
    let hov = null, foc = null, cur = null, hideT = 0;
    const fill = a => { t.textContent = a.textContent.trim(); d.textContent = a.dataset.pvDesc; u.textContent = 'intellible.io' + a.getAttribute('href'); };
    // reserve the height of the tallest preview at the current column width
    const reserve = () => {
      if (!can.matches) return;
      lp.style.minHeight = '';
      let h = 0;
      lxs.forEach(a => { fill(a); h = Math.max(h, lp.getBoundingClientRect().height); });
      lp.style.minHeight = Math.ceil(h) + 'px';
      if (cur) fill(cur);
    };
    const render = () => {
      const a = hov || foc;
      if (!a || !can.matches) {
        clearTimeout(hideT);
        // a short grace period lets the pointer cross the border between rows without a blink
        hideT = setTimeout(() => { if (!(hov || foc)) { lp.classList.remove('show'); cur = null; } }, a ? 0 : 90);
        return;
      }
      clearTimeout(hideT);
      if (a !== cur) {
        const swap = cur && lp.classList.contains('show');
        cur = a; fill(a);
        if (swap && !reduce && body.animate) body.animate([{ opacity: .35, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
      lp.classList.add('show');
    };
    lxs.forEach(a => {
      a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hov = a; render(); } });
      a.addEventListener('pointerleave', e => { if (hov === a) { hov = null; render(); } });
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { foc = a; render(); } });
      a.addEventListener('blur', () => { if (foc === a) { foc = null; render(); } });
    });
    const live = () => {
      lx.classList.toggle('is-live', can.matches);
      if (can.matches) reserve(); else { hov = foc = cur = null; lp.classList.remove('show'); }
    };
    live();
    can.addEventListener && can.addEventListener('change', live);
    let rz = 0;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(reserve, 120); });
    document.fonts && document.fonts.ready.then(reserve);
  }
}
