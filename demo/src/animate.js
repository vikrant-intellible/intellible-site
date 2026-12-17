/* Intellible demo v3: deterministic animation layer for scenes.html.
   Injected by render.py. window.setTime(T) poses every element for global time T (seconds).
   No CSS transitions or real-time animation: every frame is a pure function of T.
   Local scene time t = seconds since scene start; VO starts at t = vo_offset (0.25). */
(function () {
  const TM = window.TIMING;
  const XF = 0.3; // scene join window (outgoing fades out, then incoming fades in: text never overlaps)

  const css = document.createElement("style");
  css.textContent = ".scene{display:block !important;visibility:hidden}.scene.vis{visibility:visible}table.ledger{border-collapse:separate;border-spacing:0}";
  document.head.appendChild(css);
  const SC = [...document.querySelectorAll(".scene")];
  SC.forEach((s) => s.classList.remove("on"));
  const sc = (i) => SC[i - 1];
  const $ = (root, sel) => [...root.querySelectorAll(sel)];
  const $1 = (root, sel) => root.querySelector(sel);

  // ---------- helpers ----------
  const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const eo = (x) => 1 - Math.pow(1 - cl(x), 3); // ease out cubic
  const eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  function rv(el, t, t0, dur = 0.5, dy = 10, dx = 0, base = 1) {
    if (!el) return 0;
    const p = eo((t - t0) / dur);
    el.style.opacity = (base * p).toFixed(4);
    el.style.transform = p >= 1 ? "" : `translate(${(dx * (1 - p)).toFixed(2)}px,${(dy * (1 - p)).toFixed(2)}px)`;
    return p;
  }
  const finals = new Map();
  const fin = (el) => { if (!finals.has(el)) finals.set(el, el.textContent); return finals.get(el); };
  function fmtLike(str, v) {
    const m = str.match(/[\d,]+/);
    const hasComma = m[0].includes(",");
    let s = Math.round(v).toString();
    if (hasComma) s = Math.round(v).toLocaleString("en-US");
    return str.replace(m[0], s);
  }
  function count(el, t, t0, dur, from) {
    const f = fin(el);
    const to = parseFloat(f.match(/[\d,]+/)[0].replace(/,/g, ""));
    const p = eio((t - t0) / dur);
    el.textContent = p >= 1 ? f : fmtLike(f, from + (to - from) * p);
  }
  function pulse(dot, t) {
    const ph = (t % 1.6) / 1.6;
    const r = (9 * eo(ph)).toFixed(2), a = (0.32 * (1 - ph)).toFixed(3);
    dot.style.boxShadow = `0 0 0 ${r}px rgba(227,70,8,${a})`;
  }

  const S = {};

  // 1 Funnel: rows appear, numbers count, bars narrow; then winnable, value and piles
  (() => {
    const s = sc(1), fs = $(s, ".fstep"), fills = fs.map((f) => $1(f, ".fill")), ns = fs.map((f) => $1(f, ".n"));
    const W = [840, 715, 692, 60], T0 = [0.35, 1.45, 2.25, 4.45], F = [0, 181, 154, 149];
    const tot = $1(s, ".total"), v = $1(s, ".total .v"), lab = $1(s, ".piles .lab"), piles = $(s, ".piles .pile");
    S[1] = (t) => {
      fs.forEach((f, k) => {
        rv(f, t, T0[k], 0.45, 8);
        const from = k ? W[k - 1] : 0;
        fills[k].style.width = (from + (W[k] - from) * eio((t - T0[k] - 0.05) / 0.9)).toFixed(1) + "px";
        count(ns[k], t, T0[k], k ? 0.8 : 1.0, F[k]);
      });
      rv(tot, t, 5.0, 0.5, 8); count(v, t, 5.0, 1.2, 0);
      rv(lab, t, 5.4, 0.45, 6);
      piles.forEach((p, k) => rv(p, t, 5.55 + 0.17 * k, 0.45, 8));
    };
  })();

  // 2 Connect: options, upload progress, then mapped columns
  (() => {
    const s = sc(2), opts = $(s, ".opt"), or = $1(s, ".or"), upl = $1(s, ".upl"), bar = $1(s, ".upl .p"), rec = $1(s, ".upl .muted");
    const mh = $1(s, ".mapped-h"), rows = $(s, ".map tr");
    S[2] = (t) => {
      rv(opts[0], t, 0.3, 0.5, 8);
      rv(or, t, 0.95, 0.4, 6); rv(opts[1], t, 1.05, 0.5, 8);
      rv(upl, t, 1.9, 0.45, 8);
      bar.style.width = (100 * eio((t - 2.0) / 1.0)).toFixed(2) + "%";
      rv(rec, t, 3.0, 0.35, 0, -6);
      rv(mh, t, 3.15, 0.5, 8);
      rows.forEach((r, k) => rv(r, t, 3.35 + 0.12 * k, 0.4, 6));
    };
  })();

  // 3 Clean: checks land one by one, deals come out of the total
  (() => {
    const s = sc(3), rows = $(s, ".clean tr"), side = $(s, ".side-sum .row"), big = $1(s, ".side-sum .big"), gof = $1(s, ".side-sum .muted"), note = $1(s, ".note");
    const takenEl = side[1].lastElementChild;
    const T0 = [2.35, 3.1, 4.75, 5.45], N = [16, 6, 4, 1];
    S[3] = (t) => {
      rv(rows[0], t, 0.9, 0.45, 6);
      rv(side[0], t, 0.9, 0.45, 6); rv(big, t, 1.0, 0.5, 8); rv(gof, t, 1.0, 0.5, 8);
      let taken = 0;
      rows.slice(1).forEach((r, k) => {
        rv(r, t, T0[k], 0.5, 8);
        rv($1(r, ".act"), t, T0[k] + 0.3, 0.4, 0, 10);
        const c = $1(r, ".cnt"), p = eio((t - T0[k] - 0.3) / 0.6);
        c.textContent = Math.round(N[k] * p).toString();
        taken += N[k] * p;
      });
      rv(side[1], t, 2.35, 0.45, 6);
      takenEl.textContent = Math.round(taken).toString();
      big.textContent = Math.round(181 - taken).toString();
      rv(note, t, 7.25, 0.55, 8);
    };
  })();

  // 4 Identity: company names, then renamed / acquired / closed land as they are said
  (() => {
    const s = sc(4), cards = $(s, ".idc"), sums = $(s, ".idsum > div");
    const TL = [3.7, 4.45, 5.05];
    S[4] = (t) => {
      cards.forEach((c, k) => {
        const was = $1(c, ".was");
        rv(was, t, 0.45 + 0.25 * k, 0.5, 8);
        rv($1(c, ".tag"), t, TL[k], 0.4, 6);
        rv($1(c, ".now"), t, TL[k] + 0.05, 0.5, 8);
        rv($1(c, ".parent"), t, TL[k] + 0.25, 0.45, 6);
        $(c, ".kv > div").forEach((d, j) => rv(d, t, TL[k] + 0.25 + 0.08 * j, 0.4, 6));
        if (k !== 1) { const p = eo((t - TL[k]) / 0.4); was.style.textDecorationColor = `rgba(163,162,157,${p.toFixed(3)})`; }
      });
      sums.forEach((d, k) => { rv(d, t, 5.55 + 0.12 * k, 0.45, 6); count($1(d, "b"), t, 5.55 + 0.12 * k, 0.7, 0); });
    };
  })();

  // 5 Two witnesses: CRM reason, the notes, the deal path, then the Confirmed badge lands
  (() => {
    const s = sc(5), cols = $(s, ".wit > div"), steps = $(s, ".path .stp"), field = $1(s, ".wit .field");
    const ver = $1(s, ".verdict"), badge = $1(s, ".badge");
    S[5] = (t) => {
      [...cols[0].children].forEach((e, j) => rv(e, t, 0.4 + 0.12 * j, 0.45, 6));
      rv($1(cols[1], ".lab"), t, 2.9, 0.45, 6); rv($1(cols[1], ".quote"), t, 3.1, 0.6, 10); rv($1(cols[1], ".cite"), t, 3.6, 0.45, 6);
      rv($1(cols[2], ".lab"), t, 4.55, 0.45, 6);
      steps.forEach((e, k) => rv(e, t, 4.7 + 0.3 * k, 0.45, 6));
      field.style.textDecorationColor = `rgba(163,162,157,${eo((t - 8.3) / 0.4).toFixed(3)})`;
      rv(ver, t, 8.05, 0.5, 8);
      const p = eo((t - 9.5) / 0.35);
      badge.style.opacity = p.toFixed(4);
      badge.style.transform = p >= 1 ? "" : `translateY(${(-6 * (1 - p)).toFixed(2)}px) scale(${(1.06 - 0.06 * p).toFixed(4)})`;
      badge.style.display = "inline-block";
    };
  })();

  // 6 Live signals: new items arrive at the top of the feed, Tracking dot pulses, rules tick
  (() => {
    const s = sc(6), sigs = $(s, ".sig"), dot = $1(s, ".live i");
    const H = sigs.map((e) => e.getBoundingClientRect().height);
    const PT = sigs.map((e) => parseFloat(getComputedStyle(e).paddingTop));
    // order in DOM: 2 Dec, 27 Nov, 18 Nov, 6 Nov, 21 Oct, 2 Sep, 9 Feb (not counted)
    const ARR = [6.3, 5.7, 5.1, 4.45, -1, -1, 10.45];
    const trkLab = $1(s, ".trk .lab"), trk = $(s, ".trk .row"), TT = [4.45, 5.0, 5.75, 6.9, 7.4];
    const rulesLab = $1(s, ".wrap > div:last-child > .lab"), rules = $(s, ".rules .rw"), TR = [10.1, 11.4, 12.7];
    S[6] = (t) => {
      pulse(dot, t);
      sigs.forEach((e, k) => {
        const base = e.classList.contains("out") ? 0.55 : 1;
        const tag = $1(e, ".tag");
        if (ARR[k] < 0) { e.style.opacity = base; if (tag) tag.style.opacity = 1; return; }
        const hp = eio((t - ARR[k]) / 0.55), op = eo((t - ARR[k] - 0.15) / 0.45);
        if (hp >= 1) { e.style.height = ""; e.style.paddingTop = ""; e.style.paddingBottom = ""; e.style.overflow = ""; e.style.borderBottomWidth = ""; }
        else {
          e.style.overflow = "hidden";
          e.style.height = (H[k] * hp).toFixed(2) + "px";
          e.style.paddingTop = e.style.paddingBottom = (PT[k] * hp).toFixed(2) + "px";
          e.style.borderBottomWidth = hp > 0.02 ? "1px" : "0px";
        }
        e.style.opacity = (base * op).toFixed(4);
        if (tag) rv(tag, t, ARR[k] + 0.4, 0.4, 0, 8);
      });
      rv(trkLab, t, 2.55, 0.45, 6);
      trk.forEach((r, k) => { rv(r, t, TT[k], 0.45, 6); count(r.lastElementChild, t, TT[k], 0.6, 0); });
      rv(rulesLab, t, 8.75, 0.45, 6);
      rules.forEach((r, k) => { rv(r, t, TR[k], 0.45, 6); rv(r.lastElementChild, t, TR[k] + 0.35, 0.35, 0, 8); });
    };
  })();

  // 7 Ranked list: rows arrive unsorted, get their pile, sort into rank order, then owners and next checks
  (() => {
    const s = sc(7), all = $(s, ".rank tr"), head = all[0], gap = $1(s, ".rank tr.gap");
    const rows = all.filter((r, i) => i > 0 && r !== gap);
    const tops = rows.map((r) => r.getBoundingClientRect().top);
    const PERM = [5, 2, 7, 0, 6, 3, 1, 4]; // row k starts in slot PERM[k]
    const side = $(s, ".pl-side .pile"), sideLab = $1(s, ".pl-side .lab"), back = $1(s, ".pl-side .back");
    rows.forEach((r) => { r.style.position = "relative"; $(r, "td").forEach((td) => (td.style.background = "var(--paper)")); });
    S[7] = (t) => {
      rv(head, t, 0.15, 0.4, 0);
      rows.forEach((r, k) => {
        const td = $(r, "td");
        const p = eo((t - (0.25 + 0.07 * PERM[k])) / 0.45);
        r.style.opacity = p.toFixed(4);
        const m = eio((t - (1.3 + 0.03 * k)) / 0.9);
        const y = (tops[PERM[k]] - tops[k]) * (1 - m) + 8 * (1 - p);
        r.style.transform = Math.abs(y) < 0.01 ? "" : `translateY(${y.toFixed(2)}px)`;
        r.style.zIndex = String(10 - k);
        rv(td[2], t, 0.85 + 0.06 * PERM[k], 0.4, 0, 8);
        rv(td[5], t, 2.3 + 0.05 * k, 0.4, 0, 8);
        rv(td[6], t, 3.9 + 0.08 * k, 0.4, 0, 8);
      });
      rv(gap, t, 2.25, 0.45, 0);
      rv(sideLab, t, 0.4, 0.45, 6);
      side.forEach((p, k) => { rv(p, t, 0.9 + 0.12 * k, 0.45, 6); count(p.lastElementChild, t, 0.9 + 0.12 * k, 0.7, 0); });
      rv(back, t, 4.0, 0.55, 8);
    };
  })();

  // 8 Account brief: sections reveal in the order the VO names them
  (() => {
    const s = sc(8), blks = $(s, ".blk"); // 0 lost, 1 why now, 2 contact, 3 angle, 4 ask
    S[8] = (t) => {
      const b0 = blks[0];
      rv($1(b0, ".lab"), t, 1.1, 0.45, 6); rv($1(b0, "p"), t, 1.2, 0.5, 8); rv($1(b0, ".q"), t, 1.9, 0.6, 10); rv($1(b0, ".src"), t, 2.25, 0.45, 6);
      rv($1(blks[1], ".lab"), t, 3.3, 0.45, 6); $(blks[1], "li").forEach((li, k) => rv(li, t, 3.45 + 0.2 * k, 0.45, 6));
      rv(blks[3], t, 4.15, 0.6, 10);
      rv($1(blks[4], ".lab"), t, 5.4, 0.45, 6); $(blks[4], "li").forEach((li, k) => rv(li, t, 5.55 + 0.2 * k, 0.45, 6));
      rv($1(blks[2], ".lab"), t, 6.2, 0.45, 6); rv($1(blks[2], "p"), t, 6.3, 0.5, 8);
    };
  })();

  // 9 Rehearsal: seats, then objections, then starting answers, then decide
  (() => {
    const s = sc(9), seats = $(s, ".seat"), rows = $(s, ".obj tr"), dec = $1(s, ".decide");
    const TO = [5.1, 5.55, 6.0], TA = [6.55, 6.9, 7.25];
    S[9] = (t) => {
      seats.forEach((e, k) => rv(e, t, 0.45 + 0.15 * k, 0.5, 8));
      rv(rows[0], t, 4.9, 0.4, 0);
      rows.slice(1).forEach((r, k) => {
        const td = $(r, "td");
        rv(td[0], t, TO[k], 0.45, 8); rv(td[1], t, TO[k], 0.45, 8);
        rv(td[2], t, TA[k], 0.45, 0, -8);
        r.style.opacity = t >= TO[k] ? "1" : "0";
      });
      rv(dec, t, 8.2, 0.55, 8);
    };
  })();

  // 10 Bonus insights: one panel per sentence
  (() => {
    const s = sc(10), ps = $(s, ".ip");
    const cs = $(ps[0], ".hb .row"), pr = $(ps[1], ".hb .row"), segs = $(ps[2], ".seg");
    const csW = cs.slice(0, 4).map((r) => parseFloat($1(r, ".b").style.width));
    S[10] = (t) => {
      ps.forEach((p, k) => { rv($1(p, ".for"), t, 1.0 + 0.2 * k, 0.45, 6); rv($1(p, ".what"), t, 1.1 + 0.2 * k, 0.45, 6); });
      cs.forEach((r, k) => {
        if (k < 4) {
          const t0 = 2.9 + 0.25 * k;
          rv(r, t, t0, 0.45, 6);
          $1(r, ".b").style.width = (csW[k] * eio((t - t0 - 0.1) / 0.8)).toFixed(2) + "%";
          count($1(r, ".top span:last-child"), t, t0 + 0.1, 0.8, 0);
        } else rv(r, t, 5.0, 0.5, 6);
      });
      pr.forEach((r, k) => {
        const t0 = 7.6 + 0.25 * k;
        rv(r, t, t0, 0.45, 6);
        const amt = $1(r, ".top span:last-child");
        rv(amt, t, 8.9 + 0.12 * k, 0.3, 0);
        count(amt, t, 8.9 + 0.12 * k, 1.1, 0);
      });
      segs.forEach((g, k) => rv(g, t, 11.3 + 0.45 * k, 0.5, 8));
    };
  })();

  // 11 CRM rows tick Added; calls go from Dialling to their outcome; meetings drop onto the calendar
  (() => {
    const s = sc(11), sent = $1(s, ".sent"), srows = $(sent, ".row"), calls = $1(s, ".calls"), crows = $(calls, ".row");
    const calCol = $1(s, ".wrap > div:last-child"), evs = $(s, ".ev:not(.old)"), asDot = $1(s, ".calls .as i");
    const TS = [4.3, 4.75, 5.1, 5.45, 5.8, -1];
    const TE = [4.5, 4.95, 5.65, 6.0]; // Mon Tamrah, Wed Falconridge, Thu Orvex, Fri Corlune
    const st = crows.map((r) => $1(r, ".s")), stF = st.map((e) => e.textContent), stB = st.map((e) => e.classList.contains("b"));
    S[11] = (t) => {
      rv($1(sent, ".lab"), t, 0.2, 0.4, 6); rv($1(sent, ".hd"), t, 0.25, 0.45, 6);
      srows.forEach((r, k) => { rv(r, t, 0.4 + 0.13 * k, 0.4, 6); rv($1(r, ".ok"), t, 0.75 + 0.13 * k, 0.3, 0, 8); });
      rv($1(calls, ".lab"), t, 2.85, 0.4, 6); rv($1(calls, ".as"), t, 2.95, 0.45, 6); pulse(asDot, t);
      crows.forEach((r, k) => {
        rv(r, t, 3.1 + 0.12 * k, 0.4, 6);
        const e = st[k];
        if (TS[k] < 0 || t < TS[k]) {
          e.textContent = "Dialling"; e.classList.remove("b");
          e.style.opacity = TS[k] < 0 ? "1" : (1 - cl((t - (TS[k] - 0.15)) / 0.15)).toFixed(4);
        } else {
          e.textContent = stF[k]; e.classList.toggle("b", stB[k]);
          e.style.opacity = eo((t - TS[k]) / 0.3).toFixed(4);
        }
      });
      rv(calCol, t, 0.3, 0.5, 0);
      evs.forEach((e, k) => rv(e, t, TE[k], 0.45, -14));
    };
  })();

  // 12 End card
  (() => {
    const s = sc(12), wm = $1(s, ".wordmark"), ln = $1(s, ".line"), cta = $1(s, ".cta"), url = $1(s, ".url");
    S[12] = (t) => { rv(wm, t, 0.1, 0.9, 0); rv(ln, t, 1.15, 0.7, 8); rv(cta, t, 1.7, 0.6, 8); rv(url, t, 1.95, 0.6, 6); };
  })();

  // ---------- scene joins ----------
  function setDip(i, a, barMode) {
    // a = content opacity (0..1); barMode: "full" fades bar with content, "keep" holds bar, "hide" hides bar
    const s = sc(i);
    [...s.children].forEach((ch) => {
      if (ch.classList.contains("bar")) {
        ch.style.opacity = barMode === "full" ? a : barMode === "keep" ? 1 : 0;
        $(ch, ".ctx, .step").forEach((e) => (e.style.opacity = barMode === "full" ? 1 : a));
      } else ch.style.opacity = a;
    });
  }
  const hasBar = (i) => !!$1(sc(i), ".bar");
  window.setTime = function (T) {
    const L = TM.scenes;
    let i = L.findIndex((x) => T >= x.start && T < x.end);
    if (i < 0) i = T < 0 ? 0 : L.length - 1;
    const vis = new Map(); // scene -> [contentOpacity, barMode]
    vis.set(i + 1, [1, "keep"]);
    const join = (j) => { // join between scene j and j+1 (1-based) at L[j].start
      const B = L[j].start, p = (T - B + XF / 2) / XF;
      if (p <= 0 || p >= 1) return;
      const bothBar = hasBar(j) && hasBar(j + 1);
      const out = p < 0.5 ? 1 - eio(p / 0.5) : 0, inn = p < 0.5 ? 0 : eio((p - 0.5) / 0.5);
      vis.set(j, [out, bothBar ? (p < 0.5 ? "keep" : "hide") : "full"]);
      vis.set(j + 1, [inn, bothBar ? (p < 0.5 ? "hide" : "keep") : "full"]);
    };
    if (i > 0) join(i);
    if (i < L.length - 1) join(i + 1);
    SC.forEach((s, k) => {
      const n = k + 1;
      if (!vis.has(n)) { s.classList.remove("vis"); return; }
      s.classList.add("vis");
      S[n](T - L[k].start);
      const [a, m] = vis.get(n);
      setDip(n, a, m);
    });
    return [...vis.entries()].map(([n, [a]]) => [n, a]);
  };
  window.ANIM_READY = true;
})();
