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

  // Hide the pinned bar on the closing screen so it never covers the footer.
  const bar = document.querySelector('.askbar'), closeSec = document.querySelector('.close');
  if (bar && closeSec) {
    bar.style.transition = 'opacity .3s, transform .3s';
    new IntersectionObserver(([e]) => {
      bar.style.opacity = e.isIntersecting ? 0 : 1;
      bar.style.pointerEvents = e.isIntersecting ? 'none' : '';
    }, { threshold: .25 }).observe(closeSec);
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
