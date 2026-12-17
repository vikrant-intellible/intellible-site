// /loss-intelligence: picklist flip and team tabs. Content is complete without this file.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Picklist flip: hover and focus are CSS. Tap toggles; it turns over once when it scrolls into view.
  const flip = document.querySelector('[data-flip]');
  if (flip && !reduce) {
    flip.tabIndex = 0;
    flip.setAttribute('role', 'button');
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

  // Tabs: without JS every panel shows, stacked, with its team name.
  document.querySelectorAll('[data-tabs]').forEach(box => {
    const list = box.querySelector('.tablist');
    const tabs = [...list.querySelectorAll('button')];
    const panels = tabs.map(t => document.getElementById(t.id.replace('tab-', 'panel-')));
    list.setAttribute('role', 'tablist');
    tabs.forEach((t, i) => {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', t.id);
      panels[i].tabIndex = 0;
    });
    const select = (i, focus) => {
      tabs.forEach((t, j) => {
        t.setAttribute('aria-selected', j === i);
        t.tabIndex = j === i ? 0 : -1;
        panels[j].classList.toggle('on', j === i);
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', e => {
        const n = tabs.length;
        const k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1 + n, ArrowUp: i - 1 + n, Home: 0, End: n - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        select(k % n, true);
      });
    });
    select(0);
  });
}
