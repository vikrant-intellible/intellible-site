// /loss-intelligence: CRM-vs-notes compare slider, findings timeline and the sticky team index. Content is complete without this file.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Compare: CRM picklist vs. the notes. Without JS both sides sit side by side.
  // With JS it becomes a before/after slider: --p is the divider position (100 = all CRM, 0 = all notes).
  const cmp = document.querySelector('[data-compare]');
  if (cmp) {
    const stage = cmp.querySelector('.cmp-stage');
    const handle = cmp.querySelector('[data-compare-handle]');
    const bar = cmp.querySelector('.cmp-bar');
    const btns = [...cmp.querySelectorAll('[data-compare-show]')];
    let p = 46, raf = 0;
    const text = v => v >= 99 ? 'Showing what your CRM says: Price'
      : v <= 1 ? 'Showing what actually happened: Missing integration'
      : `${Math.round(v)}% what your CRM says, ${100 - Math.round(v)}% what actually happened`;
    const set = (v, animate) => {
      p = Math.max(0, Math.min(100, v));
      cmp.classList.toggle('anim', !!animate);
      cmp.style.setProperty('--p', p + '%');
      handle.setAttribute('aria-valuenow', String(Math.round(p)));
      handle.setAttribute('aria-valuetext', text(p));
      const state = p >= 99 ? 'crm' : p <= 1 ? 'actual' : 'split';
      cmp.dataset.state = state;
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.compareShow === state)));
    };
    handle.setAttribute('aria-valuemin', '0');
    handle.setAttribute('aria-valuemax', '100');
    handle.hidden = false;
    bar.hidden = false;
    cmp.classList.add('is-live');
    set(p);

    btns.forEach(b => b.addEventListener('click', () => set(b.dataset.compareShow === 'crm' ? 100 : 0, true)));
    handle.addEventListener('keydown', e => {
      const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -25, PageUp: 25 }[e.key];
      if (step !== undefined) { e.preventDefault(); set(p + step, true); }
      else if (e.key === 'Home') { e.preventDefault(); set(0, true); }
      else if (e.key === 'End') { e.preventDefault(); set(100, true); }
    });

    // Drag anywhere on the stage (mouse, pen, touch). touch-action: pan-y keeps vertical scrolling.
    let drag = null;
    const at = x => { const r = stage.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, moved: false };
      stage.setPointerCapture(e.pointerId);
      cmp.classList.add('dragging');
      if (e.target.closest('[data-compare-handle]')) e.preventDefault(), handle.focus({ preventScroll: true });
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.abs(e.clientX - drag.x0) > 3) drag.moved = true;
      if (!drag.moved) return;
      const x = e.clientX;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => set(at(x)));
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      // A tap (no drag) jumps the divider to that spot.
      if (!drag.moved && e.type === 'pointerup') set(at(e.clientX), true);
      drag = null;
      cmp.classList.remove('dragging');
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  }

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

  // Team index: highlight the card in view; clicking scrolls to it (plain anchors without JS).
  const links = [...document.querySelectorAll('.tidx a')];
  if (links.length && 'IntersectionObserver' in window) {
    const set = id => links.forEach(l => {
      const on = l.getAttribute('href') === '#' + id;
      l.classList.toggle('on', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(e.target.id); }),
      { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(l => {
      const card = document.querySelector(l.getAttribute('href'));
      if (!card) return;
      io.observe(card);
      l.addEventListener('click', e => {
        e.preventDefault();
        card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', l.getAttribute('href'));
        set(card.id);
      });
    });
  }
}
