/* Intellible site: moving gradients, click-to-reveal panels, typed question, header menu. */
(() => {
  'use strict';
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  // Old links to sections that now have their own page
  if (location.pathname === '/') {
    const to = { '#faq': '/pricing#faq', '#winnable-list': '/winnable-list', '#pricing': '/pricing' }[location.hash];
    if (to) { location.replace(to); return; }
  }
  // Pickers: data-pick="n" shows data-on="n"; data-team="n" shows data-tm="n"
  const picker = (btn, panel) => $$('[data-' + btn + ']').forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset[btn];
    $$('[data-' + btn + ']').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-' + panel + ']').forEach((p) => { p.hidden = p.dataset[panel] !== n; });
  }));
  picker('pick', 'on'); picker('team', 'tm');
  // Header menu closes on outside click and Escape
  const menu = document.querySelector('details.menu');
  if (menu) {
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const ASKS = ['Why do we lose to cheaper rivals?', 'Who should we call first?', 'Which feature costs us the most?'];
  const FLOWS = {"hero":{"p":[5.219,2.267,4.413,5.402,4.027,3.444,4.787,4.498,2.934,3.595,4.687,0.399,4.062,4.622,2.504,3.185,1.436,4.083,6.1,1.876],"s":2.5,"c":0.42,"g":-0.1},"t1":{"p":[5.055,5.074,3.236,1.795,0.339,2.408,2.565,0.284,0.306,6.275,4.097,1.473,2.731,6.118,5.637,5.302,2.464,3.096,4.25,0.382],"s":2.1,"c":0.45,"g":0},"t2":{"p":[4.358,4.028,0.808,0.714,4.103,5.36,1.267,1.369,4.5,2.956,2.608,2.193,0.401,2.855,1.893,2.443,3.393,4.293,3.923,4.664],"s":2.2,"c":0.35,"g":-0.1},"t3":{"p":[0.025,5.477,1.524,4.089,3.04,4.952,5.531,5.65,3.272,6.055,5.723,4.256,4.779,1.122,5.454,6.277,5.721,0.732,2.434,5.81],"s":2.2,"c":0.3,"g":-0.05},"m1":{"p":[4.86,2.756,5.392,4.379,0.591,6.127,4.78,4.936,0.805,2.828,2.329,5.82,4.043,5.167,2.785,1.427,3.483,0.401,5.198,3.967],"s":2.9,"c":0.45,"g":-0.1},"m2":{"p":[1.941,5.525,1.527,1.309,5.312,0.883,1.917,0.87,3.307,5.809,3.355,1.696,5.969,2.65,1.638,3.516,5.918,5.555,2.826,1.297],"s":2.9,"c":0.5,"g":-0.1},"m3":{"p":[5.801,4.351,0.458,3.92,2.967,5.332,0.646,2.748,2.889,5.707,4.972,3.327,0.867,4.595,1.442,2.097,0.897,1.593,2.947,1.653],"s":2.9,"c":0.35,"g":-0.1},"m4":{"p":[2.63,5.747,3.254,5.257,2.338,3.577,2.385,2.036,3.648,4.228,5.339,1.559,4.484,4.459,5.456,1.468,5.816,0.716,2.717,5.866],"s":2.9,"c":0.45,"g":-0.1},"price":{"p":[1.778,5.716,5.145,1.837,5.243,5.681,1.785,5.608,2.502,3.603,1.203,5.251,5.559,2.994,3.444,1.312,4.999,0.421,5.85,2.423],"s":2.3,"c":0.45,"g":-0.05},"video":{"p":[5.672,0.425,4.225,2.968,4.254,0.249,0.322,1.109,6.146,1.898,3.707,6.178,4.428,1.319,2.665,0.652,1.789,1.898,0.121,5.291],"s":2.6,"c":0.45,"g":-0.1}};
  const FRAG = `precision highp float;
uniform vec2 r; uniform float t,sc,ca,ga; uniform vec4 p[4]; uniform vec4 q;
float h(vec2 v){ vec3 a=fract(vec3(v.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float n(float o){ vec2 v=gl_FragCoord.xy+o*61.7; return (h(v)+h(v+19.3)+h(v+47.1)-1.5)*2.; }
void main(){
  float s=max(r.x,r.y); float x=gl_FragCoord.x/s*sc, y=(r.y-gl_FragCoord.y)/s*sc;
  for(int i=0;i<4;i++){ float f=float(i), a=.42/(1.+f*.35), k=1.5+f*.9, w=t*(.10+.03*f); vec4 P=p[i];
    float X=x+a*sin(k*y+P.x+w)+.18*sin(k*1.3*x+P.y-w*.7);
    float Y=y+a*sin(k*x+P.z-w*.8)+.18*cos(k*1.1*y+P.w+w*.6); x=X; y=Y; }
  float f1=sin(2.1*x+1.2*y+q.x), f2=sin(2.*y-1.5*x+q.y), f3=sin(1.3*x+2.2*y+q.z);
  vec3 c=vec3(.984,.98,.965);
  c=mix(c,vec3(.937,.914,.839),smoothstep(-.4,.8,f3+n(1.)*.12)*.9);
  float g=n(2.)*.27, o=n(3.)*.27;
  c=mix(c,vec3(.965,.776,.404),smoothstep(-ga-.1,.95-ga,f1+g)*.95);
  c=mix(c,vec3(.933,.604,.271),smoothstep(.45-ga,1.25-ga,f1+g)*.8);
  c=mix(c,vec3(.886,.443,.298),smoothstep(ca,ca+.75,f2+o)*.97);
  gl_FragColor=vec4(c+n(4.)*.027,1.);
}`;
  let timer = 0, raf = 0, io = null, ctx = null;
  const type = () => {
    const el = document.querySelector('[data-typed]'); if (!el) return;
    let i = 0, n = ASKS[0].length, dir = -1, hold = 40;
    timer = setInterval(() => {
      if (hold > 0) { hold--; return; }
      n += dir;
      if (n <= 0) { dir = 1; i = (i + 1) % ASKS.length; n = 1; }
      if (n >= ASKS[i].length && dir === 1) { dir = -1; hold = 40; }
      el.textContent = ASKS[i].slice(0, n);
    }, 55);
  };
  const flow = () => {
    const src = document.createElement('canvas');
    const gl = src.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    if (!gl) return;
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = (k) => gl.getUniformLocation(pr, k);
    const U = { r: u('r'), t: u('t'), sc: u('sc'), ca: u('ca'), ga: u('ga'), p: u('p'), q: u('q') };
    ctx = gl;
    const seen = new Set();
    io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    document.querySelectorAll('canvas[data-flow]').forEach((c) => io.observe(c));
    const t0 = performance.now(); let last = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 40 || document.hidden) return; last = now;
      seen.forEach((c) => {
        const w = c.clientWidth, h = c.clientHeight, f = FLOWS[c.dataset.flow]; if (!w || !h || !f) return;
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        if (src.width !== w || src.height !== h) { src.width = w; src.height = h; }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(U.r, w, h); gl.uniform1f(U.t, (now - t0) / 1000 * 1.6);
        gl.uniform1f(U.sc, f.s); gl.uniform1f(U.ca, f.c); gl.uniform1f(U.ga, f.g);
        gl.uniform4fv(U.p, f.p.slice(0, 16)); gl.uniform4fv(U.q, f.p.slice(16, 20));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        c.getContext('2d').drawImage(src, 0, 0);
      });
    };
    raf = requestAnimationFrame(draw);
  };
  const stop = () => {
    clearInterval(timer); cancelAnimationFrame(raf); if (io) io.disconnect();
    if (ctx) { const x = ctx.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); ctx = null; }
  };
  const run = () => { stop(); if (!mq.matches) { type(); flow(); } };
  mq.addEventListener('change', run);
  // Start after load so the page paints first
  const go = () => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 200));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();

/* Demo videos: covers load first; a video file is only fetched when someone presses play (or, for the silent loop, scrolls to it). */
(() => {
  'use strict';
  const base = '/assets/v3/video/', small = () => Math.min(innerWidth, screen.width) < 700 ? '-sm' : '';
  const ga = (n, v, p) => { if (window.gtag) gtag('event', n, { video_title: v, video_url: location.pathname, video_percent: p }); };
  window.setupVideo = (box) => {
    const name = box.dataset.vid, link = box.querySelector('.vplay'); let v, end, marks = {};
    const play = () => {
      if (!v) {
        v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'auto'; v.src = base + name + small() + '.mp4';
        v.setAttribute('aria-label', link.querySelector('b').textContent);
        v.addEventListener('timeupdate', () => [25, 50, 75].forEach((m) => { if (v.duration && v.currentTime / v.duration * 100 >= m && !marks[m]) { marks[m] = 1; ga('video_progress', name, m); } }));
        v.addEventListener('ended', () => {
          if (!marks.end) { marks.end = 1; ga('video_complete', name, 100); }
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          end = document.createElement('div'); end.className = 'vend';
          // The main film closes on its own drawn button, so that one is made clickable instead of adding a second
          const own = box.hasAttribute('data-cta');
          end.innerHTML = '<a' + (own ? ' class="hot" aria-label="Book a call"' : '') + ' href="https://calendly.com/vikrant-intellible/30min">' + (own ? '' : 'Book a call') + '</a><button type="button">Watch again</button>';
          end.querySelector('button').addEventListener('click', () => { v.currentTime = 0; play(); });
          v.controls = false; box.append(end); end.querySelector('a').focus({ preventScroll: true });
        });
        v.addEventListener('play', () => { document.querySelectorAll('[data-vid] video').forEach((o) => { if (o !== v) o.pause(); }); });
        box.classList.add('on'); box.classList.add('on'); box.append(v); link.hidden = true; link.style.display = 'none'; ga('video_start', name, 0);
      }
      if (end) { end.remove(); end = null; }
      v.controls = true; v.play().catch(() => {}); v.focus({ preventScroll: true });
    };
    link.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); play(); });
    return play;
  };
  document.querySelectorAll('[data-vid]').forEach(window.setupVideo);
  document.querySelectorAll('[data-loop]').forEach((box) => {
    const v = document.createElement('video'), b = document.createElement('button'); let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.setAttribute('aria-hidden', 'true'); v.style.opacity = 0; v.style.background = 'none';
    v.addEventListener('playing', () => { v.style.opacity = 1; });
    b.type = 'button'; b.className = 'vtog';
    const icon = () => { b.setAttribute('aria-label', stopped ? 'Play animation' : 'Pause animation'); b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#000" d="' + (stopped ? 'M8 5l11 7-11 7z' : 'M7 5h4v14H7zM13 5h4v14h-4z') + '"></path></svg>'; };
    const sync = () => { if (seen && !stopped) { if (!v.src) v.src = base + box.dataset.loop + small() + '.mp4'; v.play().catch(() => {}); } else v.pause(); };
    b.addEventListener('click', () => { stopped = !stopped; icon(); sync(); });
    icon(); box.append(v, b);
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(box);
  });
})();
