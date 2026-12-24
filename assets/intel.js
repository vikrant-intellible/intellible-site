// /loss-intelligence: findings timeline and the sticky team index. The CRM-vs-notes comparison is a static table and needs no JS. Content is complete without this file.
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
