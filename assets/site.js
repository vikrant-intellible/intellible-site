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

  // Home setup timeline ([data-stl]): steps advance on their own every 4.8s while the list is on screen.
  // Hover, keyboard focus or a click/tap pauses it; it resumes 1.2s after the pointer and focus leave.
  // A click also selects that step and restarts its interval. No auto-advance with reduced motion.
  document.querySelectorAll('[data-stl]').forEach(list => {
    const btns = [...list.querySelectorAll('.stl-b')];
    if (!btns.length) return;
    const DUR = 4800, RESUME = 1200;
    let cur = Math.max(0, btns.findIndex(b => b.getAttribute('aria-current') === 'step'));
    let elapsed = 0, last = 0, raf = 0, inView = false, hover = false, focus = false, holdUntil = 0;
    const select = i => {
      cur = (i + btns.length) % btns.length;
      btns.forEach((b, j) => {
        if (j === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        b.style.setProperty('--p', 0);
      });
      elapsed = 0;
    };
    const paused = now => hover || focus || now < holdUntil;
    const frame = now => {
      raf = 0;
      if (!inView) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (!paused(now)) {
        elapsed += dt;
        if (elapsed >= DUR) select(cur + 1);
        btns[cur].style.setProperty('--p', Math.min(elapsed / DUR, 1).toFixed(4));
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && inView) { last = 0; raf = requestAnimationFrame(frame); } };
    const hold = () => { holdUntil = performance.now() + RESUME; };
    btns.forEach((b, i) => b.addEventListener('click', () => { select(i); hold(); }));
    list.addEventListener('keydown', e => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      let n = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = i + 1;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = i - 1;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = btns.length - 1;
      if (n < 0 && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      n = (n + btns.length) % btns.length;
      btns[n].focus(); select(n);
    });
    if (reduce || !('IntersectionObserver' in window)) return;
    list.classList.add('is-auto');
    list.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    list.addEventListener('pointerleave', () => { if (hover) { hover = false; hold(); } });
    list.addEventListener('focusin', e => { let kb = true; try { kb = e.target.matches(':focus-visible'); } catch (x) {} if (kb) focus = true; });
    list.addEventListener('focusout', e => { if (!list.contains(e.relatedTarget)) { focus = false; hold(); } });
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) start(); }, { threshold: .35 }).observe(list);
  });

  // Home (Setup, Pricing, closing CTA): copy the email address and the pilot inquiry template ([data-copy-mail]).
  // Each button reads the mailto link ([data-mail]) in its own .mail-alt group and reports in that group's .copy-ok.
  document.querySelectorAll('[data-copy-mail]').forEach(copyBtn => {
    const group = copyBtn.closest('.mail-alt') || copyBtn.parentElement;
    const mail = group.querySelector('[data-mail]') || document.querySelector('[data-mail]'), ok = group.querySelector('.copy-ok');
    let t = 0;
    const say = msg => { if (!ok) return; ok.textContent = msg; clearTimeout(t); t = setTimeout(() => { ok.textContent = ''; }, 2200); };
    const text = () => {
      try {
        const u = new URL(mail.getAttribute('href'));
        const to = decodeURIComponent(u.pathname), q = u.searchParams;
        return 'To: ' + to + '\nSubject: ' + (q.get('subject') || '') + '\n\n' + (q.get('body') || '');
      } catch (e) { return 'vikrant@intellible.io'; }
    };
    const fallback = s => {
      const ta = document.createElement('textarea');
      ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.appendChild(ta); ta.select();
      let done = false;
      try { done = document.execCommand('copy'); } catch (e) { done = false; }
      ta.remove(); copyBtn.focus();
      return done;
    };
    copyBtn.addEventListener('click', () => {
      const s = text();
      const fail = () => say(fallback(s) ? 'Copied' : 'Copy failed: email vikrant@intellible.io');
      try {
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(() => say('Copied'), fail);
        else fail();
      } catch (e) { fail(); }
    });
  });

  // Home hero: a static ranked call list (HTML). The full demo opens in the dialog below.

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
