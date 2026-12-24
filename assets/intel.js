// /loss-intelligence: findings timeline, the seven-questions cover-flow, the team tabs and link previews. The CRM-vs-notes comparison is a static table and needs no JS. Content is complete without this file.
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

  // Decisions by team: settings-style tabs. Manual switching only (no auto-advance).
  // Without JS the six panels stack; old #team-* anchors land on the matching panel.
  const vt = document.querySelector('[data-vtabs]');
  if (vt) {
    const rail = vt.querySelector('.vt-rail');
    const tabs = [...vt.querySelectorAll('.vt-tab')];
    const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const mq = matchMedia('(max-width: 720px)');
    let cur = 0;
    rail.setAttribute('role', 'tablist');
    const orient = () => rail.setAttribute('aria-orientation', mq.matches ? 'horizontal' : 'vertical');
    orient();
    mq.addEventListener ? mq.addEventListener('change', orient) : mq.addListener(orient);
    tabs.forEach((t, i) => { t.setAttribute('role', 'tab'); panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', t.id); panels[i].tabIndex = 0; });
    const show = (i, focus) => {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { const on = k === cur; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, k) => { p.classList.toggle('on', k === cur); p.toggleAttribute('inert', k !== cur); });
      if (focus) tabs[cur].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', e => {
        const v = !mq.matches;
        const map = v ? { ArrowDown: cur + 1, ArrowUp: cur - 1 } : { ArrowRight: cur + 1, ArrowLeft: cur - 1 };
        map.Home = 0; map.End = tabs.length - 1;
        const k = map[e.key];
        if (k === undefined) return;
        e.preventDefault();
        show(k, true);
      });
    });
    const fromHash = () => { const i = panels.findIndex(p => '#' + p.id === location.hash); if (i > -1) show(i); return i > -1; };
    rail.hidden = false;
    vt.classList.add('is-live');
    if (!fromHash()) show(0);
    addEventListener('hashchange', fromHash);
  }

  // Link index: a floating preview card follows the pointer and leans toward its motion
  // (fine pointers on screens wider than 720px). It is aria-hidden; the links work without JS.
  const lp = document.querySelector('.lp');
  const lxs = [...document.querySelectorAll('.lx-a[data-pv-desc]')];
  if (lp && lxs.length) {
    const can = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 721px)');
    const t = lp.querySelector('.lp-t'), d = lp.querySelector('.lp-d'), u = lp.querySelector('.lp-url');
    const W = 300, M = 12;
    // spring state: position (x,y), presence (p: 0 hidden, 1 shown) and lean (r)
    const st = { x: 0, y: 0, vx: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, tx: 0, ty: 0, tp: 0 };
    let raf = 0, last = 0, src = null;
    const fill = a => { t.textContent = a.textContent.trim(); d.textContent = a.dataset.pvDesc; u.textContent = 'intellible.io' + a.getAttribute('href'); };
    // never cover the section's call-to-action button: try above the pointer, then below the
    // hovered link, then (last resort) above but slid sideways clear of the button
    const avoid = lp.closest('section') && lp.closest('section').querySelector('.then .btn');
    const target = (cx, cy) => {
      const h = lp.offsetHeight || 150, G = 10;
      const cx0 = x => Math.max(M, Math.min(innerWidth - W - M, x));
      const cy0 = y => Math.max(64 + M, Math.min(innerHeight - h - M, y));
      const b = avoid && avoid.getBoundingClientRect();
      const hits = (x, y) => b && b.width && x < b.right + G && x + W > b.left - G && y < b.bottom + G && y + h > b.top - G;
      const r = src ? src.getBoundingClientRect() : { top: cy, bottom: cy };
      const x = cx0(cx - W / 2);
      const above = cy - h - 22, below = Math.max(cy + 26, r.bottom + 12);
      let pick = null;
      for (const y of [above, below]) {
        if (y < 64 + M || y + h > innerHeight - M) continue;
        if (!hits(x, y)) { pick = [x, y]; break; }
      }
      if (!pick) {
        let y = cy0(above < 64 + M ? below : above), sx = x;
        if (hits(sx, y)) sx = b.right + G + W + M <= innerWidth ? b.right + G : cx0(b.left - G - W);
        pick = [sx, y];
      }
      st.tx = pick[0]; st.ty = pick[1];
    };
    const paint = () => {
      const s = .94 + .06 * st.p, rise = (1 - st.p) * 10;
      lp.style.opacity = Math.max(0, Math.min(1, st.p)).toFixed(3);
      lp.style.transform = `translate3d(${st.x.toFixed(1)}px,${(st.y + rise).toFixed(1)}px,0) rotate(${st.r.toFixed(2)}deg) scale(${s.toFixed(3)})`;
    };
    const step = now => {
      const dt = Math.min(.032, last ? (now - last) / 1000 : .016);
      last = now;
      const spring = (k, c, x, v, to) => { const a = -k * (x - to) - c * v; v += a * dt; return [x + v * dt, v]; };
      [st.x, st.vx] = spring(170, 22, st.x, st.vx, st.tx);
      [st.y, st.vy] = spring(170, 22, st.y, st.vy, st.ty);
      [st.p, st.vp] = spring(260, 30, st.p, st.vp, st.tp);
      const lean = Math.max(-6, Math.min(6, st.vx / 120));
      [st.r, st.vr] = spring(220, 24, st.r, st.vr, lean);
      paint();
      const settled = Math.abs(st.x - st.tx) < .3 && Math.abs(st.y - st.ty) < .3 && Math.abs(st.p - st.tp) < .005 && Math.abs(st.vx) < 1 && Math.abs(st.r) < .02;
      if (settled) { raf = 0; last = 0; if (!st.tp) { st.p = 0; paint(); lp.classList.remove('show'); } return; }
      raf = requestAnimationFrame(step);
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(step); } };
    const open = (a, cx, cy) => {
      if (!can.matches) return;
      const fresh = src !== a || !st.tp;
      src = a; fill(a); lp.classList.add('show');
      target(cx, cy);
      if (fresh && st.p < .05) { st.x = st.tx; st.y = st.ty; st.vx = st.vy = st.r = st.vr = 0; }
      st.tp = 1;
      if (reduce) { st.x = st.tx; st.y = st.ty; st.p = 1; st.r = 0; paint(); return; }
      kick();
    };
    const close = a => {
      if (a && src !== a) return;
      src = null; st.tp = 0;
      if (reduce) { st.p = 0; paint(); lp.classList.remove('show'); return; }
      kick();
    };
    lxs.forEach(a => {
      a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(a, e.clientX, e.clientY); });
      a.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        if (src !== a) { open(a, e.clientX, e.clientY); return; }
        target(e.clientX, e.clientY);
        if (reduce) { st.x = st.tx; st.y = st.ty; paint(); } else kick();
      });
      a.addEventListener('pointerleave', () => { if (document.activeElement !== a) close(a); });
      a.addEventListener('focus', () => { if (!a.matches(':focus-visible')) return; const r = a.getBoundingClientRect(); open(a, r.left + Math.min(r.width, 260) / 2, r.top); });
      a.addEventListener('blur', () => close(a));
    });
    addEventListener('scroll', () => { if (src && document.activeElement !== src) close(); }, { passive: true });
    can.addEventListener && can.addEventListener('change', () => { if (!can.matches) { src = null; st.tp = st.p = 0; paint(); lp.classList.remove('show'); } });
  }
}
