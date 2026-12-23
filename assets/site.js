{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Accordions: one open per group. Groups with data-auto advance on their own.
  document.querySelectorAll('[data-acc]').forEach(group => {
    const items = [...group.querySelectorAll(':scope > .acc')];
    let timer = null;
    const open = i => {
      items.forEach((it, j) => {
        it.classList.toggle('open', j === i);
        it.querySelector('button').setAttribute('aria-expanded', j === i);
      });
      group.dataset.i = i;
    };
    const tick = () => {
      clearTimeout(timer);
      if (group.hasAttribute('data-auto') && !reduce) {
        timer = setTimeout(() => { open(((+group.dataset.i || 0) + 1) % items.length); tick(); }, 4500);
      }
    };
    items.forEach((it, i) => it.querySelector('button').addEventListener('click', () => {
      const isOpen = it.classList.contains('open');
      if (isOpen && !group.hasAttribute('data-auto')) { it.classList.remove('open'); it.querySelector('button').setAttribute('aria-expanded', false); return; }
      open(i);
      if (group.hasAttribute('data-auto')) { group.removeAttribute('data-auto'); clearTimeout(timer); }
    }));
    if (group.hasAttribute('data-auto')) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tick(); else clearTimeout(timer); }), { threshold: .4 });
      io.observe(group);
    }
  });

  // Pinned bar: rotating questions that open the matching FAQ answer.
  const ask = document.querySelector('[data-ask]');
  if (ask) {
    const qs = [...document.querySelectorAll('#faq .acc > button')];
    const label = ask.querySelector('span');
    let k = 0;
    const show = () => { if (qs.length) label.textContent = qs[k % qs.length].firstChild.textContent.trim(); };
    show();
    if (!reduce) setInterval(() => { k++; label.style.opacity = 0; setTimeout(() => { show(); label.style.opacity = 1; }, 250); }, 3500);
    ask.addEventListener('click', e => {
      e.preventDefault();
      const b = qs[k % qs.length];
      document.getElementById('faq').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      if (b && !b.parentElement.classList.contains('open')) b.click();
    });
  }

  // Pinned bar visibility. It stays hidden (not focusable, not clickable) until the visitor has made a
  // cookie choice or has scrolled past the hero, so it never stacks with the cookie banner over the hero
  // frame. It also hides on the closing screen so it never covers the footer.
  const bar = document.querySelector('.askbar');
  if (bar) {
    const hero = document.querySelector('.hero');
    const closeSec = document.querySelector('.close');
    let overClose = false;
    const consented = () => { try { return !!localStorage.getItem('intellible-consent'); } catch (e) { return true; } };
    const pastHero = () => !hero || hero.getBoundingClientRect().bottom <= 64;
    const update = () => {
      const hide = overClose || !(consented() || pastHero());
      bar.classList.toggle('is-hidden', hide);
      bar.inert = hide;
      if (hide && bar.contains(document.activeElement)) document.activeElement.blur();
    };
    // Synchronous on scroll, so the cookie banner's own placement (next frame) sees the bar's new state.
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    // A cookie choice is stored before the click bubbles up to the document.
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button[data-ck]')) update(); });
    if (closeSec) new IntersectionObserver(([e]) => { overClose = e.isIntersecting; update(); }, { threshold: .25 }).observe(closeSec);
    update();
  }

  // Mobile header menu: a disclosure button that opens a panel with the main links (CSS shows it at <=720px).
  const head = document.querySelector('.site-head'), nav = head && head.querySelector('.nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a:not(.btn)')];
    if (links.length) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'site-menu');
      btn.setAttribute('aria-label', 'Menu');
      btn.innerHTML = '<i aria-hidden="true"></i><span>Menu</span>';
      const panel = document.createElement('nav');
      panel.id = 'site-menu';
      panel.className = 'nav-panel';
      panel.setAttribute('aria-label', 'Menu');
      panel.hidden = true;
      links.forEach(a => panel.appendChild(a.cloneNode(true)));
      nav.appendChild(btn);
      head.appendChild(panel);
      const setOpen = (open, focusBtn) => {
        panel.hidden = !open;
        btn.setAttribute('aria-expanded', open);
        if (!open && focusBtn) btn.focus();
      };
      btn.addEventListener('click', () => setOpen(panel.hidden));
      panel.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); setOpen(false, true); }
      });
      document.addEventListener('pointerdown', e => {
        if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) setOpen(false);
      });
      // Keyboard: tabbing out of the open menu closes it.
      panel.addEventListener('focusout', e => {
        if (!panel.hidden && e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== btn) setOpen(false);
      });
      matchMedia('(min-width: 721px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
    }
  }

  // Motion on scroll: [data-motion] is in its final state by default. Only when motion is allowed,
  // and the element is still below the fold, it gets a start state, then plays once in view.
  if (!reduce && 'IntersectionObserver' in window) {
    const io3 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove('pre'); io3.unobserve(e.target); }
    }), { threshold: .3 });
    document.querySelectorAll('[data-motion]').forEach(m => {
      if (m.getBoundingClientRect().top < innerHeight) return;
      m.classList.add('mo', 'pre');
      io3.observe(m);
    });
  }

  // Hero video: set up inline in index.html, right after the element, so the poster (LCP) loads early.

  // Full demo in a dialog, with sound and controls.
  const dlg = document.querySelector('.vd');
  if (dlg) {
    const v = dlg.querySelector('video');
    document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => {
      if (!v.src) v.src = '/assets/video/demo.mp4';
      dlg.showModal(); v.currentTime = 0; v.play().catch(() => {});
    }));
    const close = () => { v.pause(); dlg.close(); };
    dlg.querySelector('.x').addEventListener('click', close);
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
    dlg.addEventListener('close', () => v.pause());
  }

  // How it works: highlight the stage on screen.
  const links = [...document.querySelectorAll('[data-stage-link]')];
  if (links.length) {
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id));
      const on = links.find(l => l.classList.contains('on') && l.closest('.tabs'));
      if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    }), { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('[data-stage]').forEach(s => io2.observe(s));
  }
}
