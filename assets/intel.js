// /loss-intelligence: picklist flip and the sticky team index. Content is complete without this file.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Picklist flip: hover and focus are CSS. Tap toggles; it turns over once when it scrolls into view.
  const flip = document.querySelector('[data-flip]');
  if (flip && !reduce) {
    flip.tabIndex = 0;
    flip.setAttribute('role', 'button');
    flip.setAttribute('aria-label', 'Closed lost reason: Price. The notes: Missing integration');
    const toggle = () => flip.classList.toggle('on');
    flip.addEventListener('click', toggle);
    flip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        flip.classList.add('on');
        setTimeout(() => flip.classList.remove('on'), 2600);
      }, { threshold: .6 });
      io.observe(flip);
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
