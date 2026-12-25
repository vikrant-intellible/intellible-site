/* Self-running demos: "ask" (Slack window) and "who" (team questions). One clock each; they run only while on screen. */
(() => {
  'use strict';
  const $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = (box, len, draw) => {
    const tog = box.querySelector('.atog'); let t = 0, prev = 0, seen = false, on = !calm.matches, stopAt = null, raf = 0;
    const icon = () => { tog.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation'); tog.firstElementChild.firstElementChild.setAttribute('d', on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5l11 7-11 7z'); };
    const loop = (n) => {
      raf = 0; if (!on || !seen || document.hidden) { prev = 0; return; }
      t += prev ? Math.min(.1, (n - prev) / 1000) : 0; prev = n;
      if (stopAt !== null && t >= stopAt) { t = stopAt; stopAt = null; on = false; prev = 0; icon(); draw(t); return; }
      if (t >= len) t -= len; draw(t); raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && on && seen) raf = requestAnimationFrame(loop); };
    tog.addEventListener('click', () => { on = !on; stopAt = null; box.classList.remove('still'); icon(); if (on && box._edge && t >= box._edge(t) - .02) t = (t + .05) % len; kick(); });
    document.addEventListener('visibilitychange', kick);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; kick(); }, { threshold: .3 }).observe(box);
    icon();
    return { go(a, end) { t = a; if (calm.matches) { box.classList.add('still'); t = end; on = false; icon(); draw(t); return; } stopAt = end; on = true; prev = 0; icon(); draw(t); kick(); }, draw() { draw(t); } };
  };
  const cls = (e, c, v) => { if (e.classList.contains(c) !== v) e.classList.toggle(c, v); };
  $$('[data-anim="ask"]').forEach((box) => {
    const S = 8.6, qs = $$('.aq', box), as = $$('.ans>.an', box), cmp = box.querySelector('.cmp'), ty = box.querySelector('.ty0'); let shown = '', last = -1; // the last answer stays up while the next question is typed
    const draw = (t) => {
      const i = Math.min(qs.length - 1, Math.floor(t / S)), u = t - i * S;
      qs.forEach((q, j) => { const p = String(j === i); if (q.getAttribute('aria-pressed') !== p) q.setAttribute('aria-pressed', p); q.lastElementChild.style.transform = `scaleX(${j === i ? u / S : 0})`; });
      as.forEach((a, j) => { const now = u >= 1.95, me = now ? j === i : j === last; cls(a, 'on', me); [['m', 1.95], ['d', 2.4], ['f', 3.35], ['p', 4.1], ['c', 4.8]].forEach(([c, at]) => cls(a, c, me && (!now || u >= at))); });
      if (u >= 5) last = i;
      const text = as[i].querySelector('.qt').textContent, full = 12 + text.length, n = Math.floor((u - .2) / 1.3 * full), go = n > 0 && u < 1.85;
      cls(cmp, 'go', go); cls(cmp, 'hit', u > 1.68 && u < 1.85);
      const key = go ? i + ':' + Math.min(n, full) : ''; if (key !== shown || !ty.childNodes.length) {
        shown = key; ty.textContent = ''; if (!go) { ty.textContent = 'Message #revenue'; return; }
        const h = document.createElement('span'); h.className = 'at'; h.textContent = '@intellible'.slice(0, n); ty.append(h, ' ' + text.slice(0, Math.max(0, n - 12))); const c = document.createElement('span'); c.className = 'car'; ty.append(c);
        ty.scrollLeft = 9999;
      }
    };
    box._edge = (t) => (Math.floor(t / S) + 1) * S;
    const c = clock(box, S * qs.length, draw);
    qs.forEach((q, i) => q.addEventListener('click', () => c.go(i * S, (i + 1) * S - .01)));
    if (calm.matches) { box.classList.add('still'); draw(S - .01); }
  });
  $$('[data-anim="who"]').forEach((box) => {
    const S = 4.8, ts = $$('.wt', box), cs = $$('.wc', box), ws = box.querySelector('.ws'), wd = box.querySelector('.wd'), N = ts.length, L = S * N; let keep = 0;
    const draw = (t) => {
      const i = Math.min(N - 1, Math.floor(t / S)), u = t - i * S, tail = t - L;
      ts.forEach((w, j) => { cls(w, 'on', j === i); const b = w.firstElementChild, e = String(j === i); if (b.getAttribute('aria-expanded') !== e) b.setAttribute('aria-expanded', e); w.lastElementChild.style.transform = `scaleX(${j === i ? Math.min(1, u / S) : 0})`; });
      cs.forEach((c, j) => { cls(c, 'on', j <= i || j < keep); cls(c, 'an', j < i || (j < keep && j !== i) || (j === i && u >= 1.15)); cls(c, 'now', j === i && tail < 0); });
      cls(wd, 'in', tail >= .2 && tail < 1.75); cls(wd, 'out', tail >= 1.75 && tail < 2.4); cls(ws, 'bye', tail >= 2.7); if (tail >= 2.7) keep = 0;
      if (tail >= 3.15) cs.forEach((c) => { cls(c, 'on', false); cls(c, 'an', false); });
    };
    const c = clock(box, L + 3.4, draw);
    box._edge = (t) => t < L ? (Math.floor(t / S) + 1) * S : 1e9;
    ts.forEach((w, i) => w.firstElementChild.addEventListener('click', () => { keep = Math.max(keep, i + 1, cs.filter((x) => x.classList.contains('on')).length); c.go(i * S, (i + 1) * S - .01); }));
    if (calm.matches) { box.classList.add('still'); keep = N; draw(S - .01); }
  });
  // Homepage scene: four windows, one lost customer; one window at a time comes to the front
  $$('[data-anim="win"]').forEach((box) => {
    const D = [4.7, 6.8, 5.4, 6.8], T0 = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0)), L = D.reduce((a, b) => a + b, 0);
    const w = [0, 1, 2, 3].map((i) => box.querySelector('.w' + i)), hp = $$('.hp', box), stage = box.querySelector('.stage'), cur = box.querySelector('.mcur');
    // [centre x, centre y, scale] of every window for each step, on a 1232 x 650 stage
    const P = [[[616, 322, 1.08], [222, 474, .58], [1022, 178, .58], [1068, 478, .55]], [[222, 178, .62], [616, 325, 1.08], [1024, 178, .58], [1070, 478, .55]], [[204, 176, .6], [214, 476, .56], [628, 325, 1.12], [1066, 440, .56]], [[212, 180, .6], [214, 478, .57], [1022, 330, .58], [616, 325, 1.12]]];
    const lrs = $$('.lr', box), an = w[1].querySelector('.an'), cmp = w[1].querySelector('.cmp'), ty = w[1].querySelector('.ty0'), text = w[1].querySelector('.qt').textContent, vt = w[3].querySelector('.vt'); let step = -1, mob = null, typed = '', K = 1, VW = 1232, VH = 650;
    // On a wide, short stage the windows spread sideways and the front one keeps nearly the full height, so it stays readable
    const HT = [436, 470, 440, 486], pos = (i, j) => { const [x, y, s] = P[i][j]; return [VW / 2 + (x - 616) * VW / 1232, VH / 2 + (y - 325) * VH / 650, i === j ? Math.min(s, (VH - 26) / HT[j]) : s]; };
    const place = (i) => {
      w.forEach((e, j) => {
        cls(e, 'top', j === i); e.style.zIndex = j === i ? 8 : [3, 2, 4, 5][j] - (mob ? Math.abs(j - i) : 0);
        if (mob) e.style.transform = `translateX(${(j - i) * 104}%) scale(${j === i ? 1 : .92})`;
        else { const [x, y, s] = pos(i, j); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s})`; }
      });
    };
    const size = () => { const m = innerWidth <= 900; const b = stage.parentElement, w0 = b.clientWidth, h0 = b.clientHeight || w0 * 650 / 1232, a = w0 / h0, was = VW + VH;
      VH = Math.max(520, Math.min(650, 650 - (a - 1232 / 650) * 200)); K = Math.min(h0 / VH, w0 / 1232); VH = h0 / K; VW = w0 / K;
      stage.style.width = m ? '' : VW + 'px'; stage.style.height = m ? '' : VH + 'px'; stage.style.transform = m ? '' : `scale(${K})`;
      if (m !== mob || Math.abs(was - VW - VH) > 1) { mob = m; if (step >= 0) place(step); } };
    const at = (x, y, o, j = 0) => { const [cx, cy, cs] = pos(j, j), [ox, oy, os] = P[j][j]; cur.style.transform = `translate(${cx + (x - ox) * cs / os}px,${cy + (y - oy) * cs / os}px)`; cur.style.opacity = o; };
    const draw = (t) => {
      let i = 3; while (i && t < T0[i]) i--; const u = t - T0[i];
      if (i !== step) { step = i; place(i); hp.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); }
      hp.forEach((b, j) => { b.firstElementChild.style.transform = `scaleX(${j === i ? Math.min(1, u / D[i]) : 0})`; });
      // done: later steps keep what earlier ones showed, so the windows at the edges stay filled in
      const v = (j) => i > j ? 99 : i === j ? u : -1;
      const a = v(0), b = v(1), c = v(2), d = v(3);
      cls(w[0], 's1', a >= 1.0 && a < 2.0); cls(w[0], 's1h', a >= 1.55 && a < 2.0); cls(w[0], 's2', a >= 2.0); cls(w[0], 's3', a >= 2.75 && a < 50);
      [['m', 1.95], ['d', 2.35], ['f', 3.2], ['p', 3.9], ['c', 4.6]].forEach(([k, z]) => cls(an, k, b >= z));
      const full = 12 + text.length, n = Math.floor((b - .55) / 1.05 * full), go = n > 0 && b < 1.85; cls(cmp, 'go', go); cls(cmp, 'hit', b > 1.68 && b < 1.85);
      const key = go ? Math.min(n, full) : 'x'; if (key !== typed) { typed = key; ty.textContent = go ? '' : 'Message #revenue'; if (go) { const h = document.createElement('span'), k = document.createElement('span'); h.className = 'at'; h.textContent = '@intellible'.slice(0, n); k.className = 'car'; ty.append(h, ' ' + text.slice(0, Math.max(0, n - 12)), k); } }
      const H = mob ? 94 : 84;
      lrs.forEach((r, j) => { const o = +r.dataset.o, ok = r.dataset.ok === '1', q = Math.max(0, Math.min(1, (c - .55) / .9)); r.style.transform = `translateY(${(c >= 1.7 ? o : j) * H}px)`; const e = r.querySelector('em'), s = c < 0 ? '–' : String(Math.round(+r.dataset.s * (1 - (1 - q) ** 3))); if (e.textContent !== s) e.textContent = s; cls(r, 'lit', ok && c >= 2.4 + o * .22); cls(r, 'first', o === 0); cls(r, 'hit', o === 0 && c > 4.35 && c < 4.55); });
      cls(w[3], 'live', d >= .5 && d < 4.3); [['b0', .7], ['b1', 1.9], ['b2', 3.2], ['b3', 4.4]].forEach(([k, z]) => cls(w[3], k, d >= z));
      const vs = d < 0 ? 'Ready when you are' : d < .7 ? 'Ringing…' : d < 4.3 ? 'On the call; 0:0' + (1 + Math.floor(d)) : 'Call ended'; if (vt.textContent !== vs) vt.textContent = vs;
      if (i === 0 && u > .35 && u < 2.5) u < 1.2 ? at(560, 438, 1) : at(470, 374, 1); else if (i === 2 && u > 3.4 && u < 4.9) at(898, 226, 1, 2); else at(i === 0 ? 900 : 1010, i === 0 ? 660 : 420, 0);
    };
    size(); new ResizeObserver(size).observe(stage.parentElement); draw(0);
    const c = clock(box, L, draw); box._edge = (t) => { let i = 3; while (i && t < T0[i]) i--; return T0[i] + D[i]; };
    hp.forEach((b, i) => b.addEventListener('click', () => c.go(T0[i], T0[i] + D[i] - .01)));
    if (calm.matches) { box.classList.add('still'); draw(T0[1] + D[1] - .01); }
  });
  // "Watch the full demo" opens the film in a large player over the page
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.open, d = document.createElement('dialog'); d.className = 'vdlg'; d.setAttribute('aria-label', b.querySelector('b').textContent);
    d.innerHTML = '<button type="button" class="vx" aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"></path></svg></button><div class="vid" data-vid="' + name + '"' + (name === 'how-intellible-works' ? ' data-cta' : '') + '><a class="vplay" href="#"><b>' + (name === 'how-intellible-works' ? 'How Intellible works' : 'Ask Intellible in Slack') + '</b></a></div>';
    document.body.append(d); const run = window.setupVideo(d.querySelector('.vid')); d.querySelector('.vx').onclick = () => d.close();
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => { const v = d.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); } d.remove(); b.focus(); });
    d.showModal(); run();
  }));
})();
