// ===== vx_engine.js — VEXORA short-video engine (720×1280, 30 fps, deterministic) =====
// Classic script. Every frame is a pure function of global time T: window.seek(t). No clocks, no Math.random at render.
//   Timeline: NARR (array of sentences) + VX_TIMING (from `vx.py align`) → SENT[i] = {s, e, words:[{w,t,e}]}
//   Cues:     S(i) sentence start · SE(i) end · Wd(i,'word') start of a word in sentence i · beat(i,label,t) registers a visual event
//   Layers (bottom→top): #gl (3D world + animated background) · #lbl (diegetic keywords) · #fx (2D flashes) · #cover (cover title,
//             vx_cover.js) · #outro (dim, burst,
//             CTA texts) · #hud (logo + name — the logo flies OVER the outro) · #subs (subtitles + progress, always readable)
//   Hooks:    VX.on(prio, fn(t)) — called by seek in ascending prio (story 10, render 20, labels 30, hud 40, subs 50, outro 60)
(function () {
  const M = window.META = window.META || {};
  const W = 720, H = 1280, FPS = 30;
  // Instagram Reels UI covers ≈ top 165 px and bottom 225 px (scaled to 720×1280) and a button column on the right (x > 640, y > 640)
  const SAFE = { top: 165, bottom: 1280 - 225, left: 28, right: 692, rightCol: 636, rightColTop: 640 };
  Object.assign(window, { W, H, FPS, SAFE });
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const eo = p => 1 - Math.pow(1 - cl(p), 3), eio = p => { p = cl(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  const lerp = (a, b, k) => a + (b - a) * k;
  Object.assign(window, { cl, sm, eo, eio, lerp });

  // ---------- seeded rng (build time only) ----------
  window.rng = function (seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  // smooth deterministic 1D value noise in [-1,1]
  window.noise1 = function (x, seed = 1) {
    const h = n => { let v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u);
  };

  // ---------- narration timeline ----------
  const N = (window.NARR || []).map(s => String(s).trim()).filter(Boolean);
  const norm = s => s.replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[\u064B-\u065F\u0670\u200c\u200d«»!?؟،,.:;؛"'()\-–—…]/g, '').replace(/آ/g, 'ا').toLowerCase();
  // ---------- COVER (SKILL §10.0): frames 0–14 (0.0–0.5 s) are the thumbnail; the story + voice start at COVER ----------
  //   META.cover = cover length in s (MUST be 0.5 = 15 frames) · META.lead = voice delay AFTER the cover (default .03 → 1st word ≈ .55 s)
  //   Timing written by `vx.py align` v1.3 already contains the cover (VX_TIMING.cover). Older timing.js (no .cover field) is
  //   shifted here at load time, so S()/SE()/Wd()/TOTAL and the mix (VOICE_AT) all move together — no new TTS / align needed.
  const COVER = M.cover == null ? 0.5 : +M.cover, LEAD = M.lead == null ? .03 : +M.lead;
  const TM = window.VX_TIMING;
  let SENT, TSHIFT = 0, VOICE_AT = COVER + LEAD;
  if (TM && TM.sents && TM.sents.length === N.length) {
    TSHIFT = TM.cover != null ? 0 : +(COVER + LEAD - (TM.lead || 0)).toFixed(3);
    SENT = TM.sents.map(s => ({ s: s.s + TSHIFT, e: s.e + TSHIFT, words: s.words.map(w => ({ w: w.w, t: +(w.t + TSHIFT).toFixed(3), e: +((w.e == null ? w.t + .3 : w.e) + TSHIFT).toFixed(3) })) }));
    VOICE_AT = +((TM.lead || 0) + TSHIFT).toFixed(3);
  }
  else {   // estimate before TTS: ~2.9 words/s, words spaced by characters
    let t = COVER + LEAD; SENT = [];
    N.forEach(s => {
      const ws = s.split(/\s+/).filter(Boolean), chars = ws.reduce((a, w) => a + w.length + 1, 0), d = ws.length / 2.9 + .2; let acc = 0;
      const words = ws.map(w => { const r = { w, t: t + d * acc / chars }; acc += w.length + 1; r.e = t + d * acc / chars; return r; });
      SENT.push({ s: t, e: t + d, words }); t += d + .25;
    });
    window.VX_ESTIMATED = true;
  }
  SENT.forEach((s, i) => s.text = N[i]);
  const ctaIdx = M.ctaIndex != null ? M.ctaIndex : N.length - 1;
  const OUTRO0 = Math.max(0, SENT[ctaIdx].s - .3);
  const OUTRO_DUR = Math.max(M.outroMin || 3.6, SENT[ctaIdx].e - OUTRO0 + 1.1);
  let TOTAL = Math.max(OUTRO0 + OUTRO_DUR, (TM && TM.total) ? TM.total + TSHIFT : 0);
  Object.assign(window, { SENT, NSENT: N.length, CTA: ctaIdx, OUTRO0, OUTRO_DUR, TOTAL, CONTENT_END: OUTRO0, COVER, TSHIFT, VOICE_AT });
  window.S = i => SENT[i].s; window.SE = i => SENT[i].e;
  window.Wd = function (i, frag, occ = 0) {   // start time of the word (in sentence i) that contains frag
    const f = norm(frag); let k = 0;
    for (const w of SENT[i].words) if (norm(w.w).includes(f)) { if (k++ === occ) return w.t; }
    console.warn('CUE MISSING', i, frag); return SENT[i].s;
  };
  window.WdE = function (i, frag, occ = 0) { const f = norm(frag); let k = 0; for (const w of SENT[i].words) if (norm(w.w).includes(f)) { if (k++ === occ) return w.e || w.t + .3; } console.warn('CUE MISSING', i, frag); return SENT[i].e; };
  window.BEATS = [];
  window.beat = function (i, label, t) { t = t == null ? SENT[i].s : t; BEATS.push({ i, label, t: +t.toFixed(3) }); return t; };

  // ---------- stage + layers ----------
  const VX = window.VX = { hooks: [], el: {} };
  VX.on = (prio, fn) => { VX.hooks.push({ prio, fn }); VX.hooks.sort((a, b) => a.prio - b.prio); };
  window.E = function (tag, parent, css, html) { const e = document.createElement(tag); if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  VX.layout = function () {
    const st = document.getElementById('stage'); st.style.cssText += `;width:${W}px;height:${H}px;background:#000`;
    ['gl', 'lbl', 'fx', 'cover', 'outro', 'hud', 'subs'].forEach((id, k) => { VX.el[id] = E('div', st, `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;z-index:${k + 1};pointer-events:none`); VX.el[id].id = id; });
    const fx = E('canvas', VX.el.fx, `position:absolute;left:0;top:0;width:${W}px;height:${H}px`); fx.width = W; fx.height = H; VX.fx = fx.getContext('2d');
  };
  window.T = 0;
  window.seek = function (t) {
    window.T = t = cl(t, 0, TOTAL);
    VX.fx.clearRect(0, 0, W, H);
    for (const h of VX.hooks) h.fn(t);
    return true;
  };
  // full-frame light burst / flash on the 2D fx layer (used for motivated scene transitions)
  VX.flash = function (t, t0, dur = .5, color = '255,255,255', peak = .95) {
    const p = (t - t0) / dur; if (p < 0 || p > 1) return 0;
    const a = peak * Math.sin(Math.PI * p) ** 1.6, g = VX.fx;
    const r = g.createRadialGradient(W / 2, H * .45, 10, W / 2, H * .45, H * .8);
    r.addColorStop(0, `rgba(${color},${a})`); r.addColorStop(.55, `rgba(${color},${a * .75})`); r.addColorStop(1, `rgba(${color},${a * .35})`);
    g.fillStyle = r; g.fillRect(0, 0, W, H); return a;
  };
  // engine self-check for `vx.py check`
  window.VX_REPORT = () => ({ total: TOTAL, nsent: N.length, cta: ctaIdx, outro0: OUTRO0, estimated: !!window.VX_ESTIMATED,
    cover: COVER, tshift: TSHIFT, voiceAt: VOICE_AT, firstWord: SENT[0] && SENT[0].words[0] ? SENT[0].words[0].t : null,
    coverInfo: window.VXC ? VXC.report() : { active: false },
    sents: SENT.map(s => ({ s: s.s, e: s.e, n: s.words.length })), beats: BEATS, labels: (window.VXL ? VXL.report() : []) });
})();
