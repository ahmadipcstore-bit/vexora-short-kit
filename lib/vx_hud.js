// ===== vx_hud.js — VEXORA brand HUD, subtitles, progress bar and the end sequence =====
//   top    : emblem + «VEXORA», just below the IG top UI (y ≈ 172–228). Alive: orbit ring rotation, glow pulse, shine sweep.
//   bottom : full Persian subtitles (word-synced, active word highlighted) just above the IG bottom UI, + RTL progress bar.
//   outro  : from OUTRO0 the emblem flies from the top to the centre and grows; ring burst + particles + light sweep; then
//            «VEXORA», @handle and like / comment / follow chips popping on the narrator's words.
(function () {
  const HUD = window.HUD = {};
  const M = window.META, ACC = M.accent || ['#38d8ff', '#8b5cff', '#ff4fa3'];
  const MARK = 'lib/brand/vexora_mark_240.png', MARK_AR = 1000 / 710;
  const TOPY = SAFE.top + 10, MARKH = 50;
  let top, markWrap, mark, ring, ringE, name, shine, mshine, subs, bar, barFill, barHead, scrim, out = {};

  HUD.init = function () {
    const hud = VX.el.hud;
    // ---- top brand ----
    top = E('div', hud, `position:absolute;left:0;top:${TOPY}px;width:${W}px;height:${MARKH + 10}px;display:flex;align-items:center;justify-content:center;gap:12px;direction:ltr`);
    markWrap = E('div', hud, `position:absolute;left:0;top:0;width:${MARKH * MARK_AR}px;height:${MARKH}px;transform-origin:50% 50%`);
    ring = E('div', markWrap, `position:absolute;left:-25%;top:-30%;width:150%;height:160%`,
      `<svg viewBox="-100 -60 200 120" width="100%" height="100%" style="overflow:visible"><defs><linearGradient id="vxg" x1="0" x2="1"><stop offset="0" stop-color="${ACC[0]}"/><stop offset="1" stop-color="${ACC[1]}"/></linearGradient></defs>
       <ellipse id="vxr" cx="0" cy="6" rx="92" ry="26" fill="none" stroke="url(#vxg)" stroke-width="2.2" stroke-dasharray="70 40 18 40" stroke-linecap="round" transform="rotate(-14)"/></svg>`);
    ringE = ring.querySelector('#vxr');
    mark = E('img', markWrap, `position:absolute;left:0;top:0;width:100%;height:100%`); mark.src = MARK;
    mshine = E('div', markWrap, `position:absolute;inset:0;-webkit-mask-image:url(${MARK});-webkit-mask-size:100% 100%;mask-image:url(${MARK});mask-size:100% 100%;mix-blend-mode:screen`);
    name = E('div', hud, `position:absolute;left:0;top:0;font-family:Vaz;font-weight:900;font-size:25px;letter-spacing:5px;direction:ltr;white-space:nowrap;
      background:linear-gradient(100deg,${ACC[0]} 0%,#ffffff 45%,${ACC[1]} 100%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent`, 'VEXORA');
    // ---- subtitles + progress ----
    scrim = E('div', VX.el.subs, `position:absolute;left:0;top:${SAFE.bottom - 260}px;width:${W}px;height:${H - SAFE.bottom + 260}px;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.55) 45%,rgba(0,0,0,.7))`);
    subs = E('div', VX.el.subs, `position:absolute;left:${(W - 560) / 2}px;width:560px;bottom:${H - SAFE.bottom + 26}px;text-align:center;direction:rtl;font-family:Vaz;font-weight:800;
      font-size:31px;line-height:1.55;color:#fff;-webkit-text-stroke:7px rgba(0,0,0,.78);paint-order:stroke fill;text-shadow:0 3px 10px rgba(0,0,0,.6)`);
    bar = E('div', VX.el.subs, `position:absolute;left:${(W - 540) / 2}px;width:540px;top:${SAFE.bottom - 14}px;height:5px;border-radius:3px;background:rgba(255,255,255,.16);overflow:visible`);
    barFill = E('div', bar, `position:absolute;right:0;top:0;height:100%;border-radius:3px;background:linear-gradient(270deg,${ACC[0]},${ACC[1]});box-shadow:0 0 10px ${ACC[0]}`);
    barHead = E('div', bar, `position:absolute;top:-4px;width:13px;height:13px;border-radius:50%;background:#fff;box-shadow:0 0 12px ${ACC[0]},0 0 4px #fff`);
    buildChunks();
    // ---- outro ----
    const o = VX.el.outro;
    out.dim = E('div', o, `position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(0,0,0,.35),rgba(0,0,0,.85))`);
    out.word = E('div', o, `position:absolute;left:0;width:${W}px;top:700px;text-align:center;font-family:Vaz;font-weight:900;font-size:52px;letter-spacing:12px;direction:ltr;
      background:linear-gradient(100deg,${ACC[0]},#fff 50%,${ACC[1]});background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent`, 'VEXORA');
    out.tag = E('div', o, `position:absolute;left:0;width:${W}px;top:776px;text-align:center;font-family:Vaz;font-weight:600;font-size:22px;color:#cfd8ff;direction:rtl`, M.tagline || 'فراتر از دنیای امروز');
    out.handle = E('div', o, `position:absolute;left:${W / 2 - 150}px;width:300px;top:826px;height:52px;border-radius:26px;text-align:center;line-height:52px;font-family:Vaz;font-weight:800;font-size:27px;color:#fff;direction:ltr;
      background:linear-gradient(90deg,${ACC[0]}33,${ACC[1]}44);border:1.5px solid ${ACC[0]}aa;box-shadow:0 0 22px ${ACC[0]}55`, M.handle || '@vexora_ir_');
    const ic = {
      like: '<path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4C11.8 6.1 13.2 5 15.2 5c3.5 0 5.6 3.6 4.3 6.8C17.5 16.4 12 21 12 21z" fill="#ff4f7a"/>',
      comment: '<path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17H9l-4.5 3.5V17H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 5z" fill="none" stroke="#fff" stroke-width="2"/>',
      follow: '<circle cx="9" cy="8" r="3.6" fill="none" stroke="#fff" stroke-width="2"/><path d="M2.5 20c.6-3.6 3.2-5.6 6.5-5.6s5.9 2 6.5 5.6" fill="none" stroke="#fff" stroke-width="2"/><path d="M19 7v6M16 10h6" stroke="' + ACC[0] + '" stroke-width="2.4" stroke-linecap="round"/>',
    };
    const ct = M.cta || [['like', 'لایک'], ['comment', 'کامنت'], ['follow', 'فالو']];
    out.chips = ct.map(([k, txt], i) => {
      const cx = (SAFE.left + SAFE.rightCol) / 2;   // chips stay left of the Instagram button column
      const c = E('div', o, `position:absolute;top:905px;left:${cx + (1 - i) * 164 - 75}px;width:150px;height:56px;border-radius:28px;display:flex;align-items:center;justify-content:center;gap:10px;
        background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.28);font-family:Vaz;font-weight:800;font-size:24px;color:#fff;direction:rtl`,
        `<svg width="28" height="28" viewBox="0 0 24 24">${ic[k]}</svg><span>${txt}</span>`);
      c.k = k; c.word = txt; return c;
    });
    out.cv = E('canvas', o, `position:absolute;left:0;top:0;width:${W}px;height:${H}px`); out.cv.width = W; out.cv.height = H; out.g = out.cv.getContext('2d');
    const R = rng(4242); out.parts = Array.from({ length: 90 }, () => ({ a: R() * Math.PI * 2, v: 160 + R() * 420, s: 1 + R() * 3.2, c: R() < .5 ? ACC[0] : (R() < .5 ? ACC[1] : '#ffffff'), d: R() * .25 }));
    VX.on(40, updTop); VX.on(50, updSubs); VX.on(60, updOutro);
  };

  // ---------- subtitles: chunks of ≤ maxChars, each visible from its first word to the next chunk ----------
  let CH = [];
  function buildChunks() {
    const max = M.subMax || 38;
    SENT.forEach((s, si) => {
      let cur = [];
      const flush = () => { if (cur.length) CH.push({ si, words: cur }); cur = []; };
      s.words.forEach((w, k) => {
        const len = cur.reduce((a, x) => a + x.w.length + 1, 0) + w.w.length;
        if (cur.length && len > max) flush();
        cur.push(w);
        if (/[،,؛:]$/.test(w.w) && cur.reduce((a, x) => a + x.w.length + 1, 0) > max * .55) flush();
      });
      flush();
    });
    CH.forEach((c, i) => { c.t0 = c.words[0].t - .08; const nx = CH[i + 1]; c.t1 = nx && nx.si === c.si ? nx.words[0].t - .08 : SENT[c.si].e + .25; });
    CH.forEach((c, i) => { const nx = CH[i + 1]; if (nx && c.t1 > nx.t0) c.t1 = nx.t0; });
    HUD.chunks = CH;
  }
  let lastKey = '';
  function updSubs(t) {
    // progress runs over the story (cover → outro); no subtitles bar / progress bar on the cover (§10.0), they fade in at COVER
    const p = cl((t - COVER) / Math.max(.1, CONTENT_END - COVER)), outro = cl((t - OUTRO0) / .5), cin = COVER > 0 ? sm(COVER, COVER + .3, t) : 1;
    barFill.style.width = (p * 100) + '%'; barHead.style.right = `calc(${p * 100}% - 6px)`;
    bar.style.opacity = (1 - outro) * cin; scrim.style.opacity = cin;
    const c = CH.find(c => t >= c.t0 && t < c.t1);
    if (!c) { if (lastKey) { subs.innerHTML = ''; lastKey = ''; } return; }
    let k = -1; c.words.forEach((w, i) => { if (t >= w.t - .05) k = i; });
    const key = CH.indexOf(c) + ':' + k;
    const fin = cl((t - c.t0) / .14);
    subs.style.opacity = fin; subs.style.transform = `translateY(${(1 - eo(fin)) * 10}px)`;
    if (key === lastKey) return; lastKey = key;
    subs.innerHTML = c.words.map((w, i) => `<span style="color:${i === k ? (M.subHi || '#7fe9ff') : i < k ? '#ffffff' : 'rgba(255,255,255,.82)'}">${w.w}</span>`).join(' ');
  }

  // ---------- top brand (alive) ----------
  function brandPos(t) {   // top position: emblem left, name right, centred as a group
    const nw = name.offsetWidth || 120, mw = MARKH * MARK_AR, gap = 12, x0 = (W - (mw + gap + nw)) / 2;
    return { mx: x0, my: TOPY + 4, nx: x0 + mw + gap, ny: TOPY + 4 + (MARKH - 34) / 2 };
  }
  function updTop(t) {
    const b = brandPos(t), po = cl((t - OUTRO0) / .95), fly = eio(po);
    // fly: top → centre (arc), scale 1 → 3.7
    const cx0 = b.mx + MARKH * MARK_AR / 2, cy0 = b.my + MARKH / 2, cx1 = W / 2, cy1 = 520;
    const cx = lerp(cx0, cx1, fly), cy = lerp(cy0, cy1, fly) - Math.sin(Math.PI * fly) * 40, s = lerp(1, 3.7, fly);
    const intro = COVER > 0 ? 1 : eo(cl(t / .5));   // with a cover the logo is fully visible from frame 0 (it is part of the cover)
    markWrap.style.transform = `translate(${cx - MARKH * MARK_AR / 2}px,${cy - MARKH / 2}px) scale(${s * (0.85 + .15 * intro)}) rotate(${Math.sin(Math.PI * fly) * -8}deg)`;
    markWrap.style.opacity = intro;
    const pulse = .5 + .5 * Math.sin(t * 2.2);
    mark.style.filter = `drop-shadow(0 0 ${4 + 6 * pulse}px ${ACC[0]}${po > 0 ? 'ff' : 'aa'})`;
    ringE.setAttribute('stroke-dashoffset', (-t * 70).toFixed(1));
    ringE.setAttribute('transform', `rotate(${-14 + 6 * Math.sin(t * .7)})`);
    ring.style.opacity = .85;
    // shine sweep every ~3.2 s across emblem and name
    const sp = ((t + .6) % 3.2) / 1.1, sx = -60 + sp * 220;
    mshine.style.background = sp <= 1 ? `linear-gradient(115deg,transparent ${sx - 18}%,rgba(255,255,255,.85) ${sx}%,transparent ${sx + 18}%)` : 'none';
    name.style.backgroundPosition = `${100 - cl(sp) * 100}% 0`;
    name.style.transform = `translate(${b.nx}px,${b.ny}px)`; name.style.opacity = intro * (1 - cl(po * 3));
    name.style.filter = `drop-shadow(0 0 ${3 + 4 * pulse}px ${ACC[1]}88)`;
  }

  // ---------- outro ----------
  function updOutro(t) {
    const o = VX.el.outro, lt = t - OUTRO0;
    o.style.display = lt < 0 ? 'none' : 'block'; if (lt < 0) { VX.el.gl.style.filter = 'none'; VX.el.lbl.style.opacity = 1; return; }
    const dim = eo(cl(lt / .8));
    out.dim.style.opacity = dim; VX.el.gl.style.filter = `blur(${dim * 5}px) brightness(${1 - dim * .35})`; VX.el.lbl.style.opacity = 1 - dim;
    const hit = .9, g = out.g; g.clearRect(0, 0, W, H);
    const bt = lt - hit;
    if (bt > 0) {   // ring burst + particles + light streak
      for (let k = 0; k < 3; k++) {
        const q = cl((bt - k * .12) / 1.1); if (q <= 0 || q >= 1) continue;
        const r = 60 + eo(q) * (300 + k * 60);
        g.beginPath(); g.ellipse(W / 2, 520, r, r * .92, 0, 0, Math.PI * 2);
        g.strokeStyle = k === 1 ? ACC[1] : ACC[0]; g.globalAlpha = (1 - q) * .9; g.lineWidth = 6 * (1 - q) + 1; g.shadowColor = ACC[0]; g.shadowBlur = 24; g.stroke();
      }
      for (const p of out.parts) {
        const q = cl((bt - p.d) / 1.4); if (q <= 0 || q >= 1) continue;
        const d = eo(q) * p.v, x = W / 2 + Math.cos(p.a) * d, y = 520 + Math.sin(p.a) * d * .9;
        g.globalAlpha = (1 - q) ** 1.3; g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, p.s * (1 - q * .5), 0, Math.PI * 2); g.fill();
      }
      const sq = cl(bt / .7); if (sq < 1) { const a = Math.sin(Math.PI * sq); const lg = g.createLinearGradient(0, 520, W, 520); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, `rgba(255,255,255,${.55 * a})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = lg; g.fillRect(0, 516, W, 8); }
      g.globalAlpha = 1; g.shadowBlur = 0;
    }
    // light sweep across the big emblem after the hit
    const sw = cl((lt - hit - .2) / .9);
    if (lt > hit + .2 && sw < 1) mshine.style.background = `linear-gradient(115deg,transparent ${-30 + sw * 160 - 15}%,rgba(255,255,255,.9) ${-30 + sw * 160}%,transparent ${-30 + sw * 160 + 15}%)`;
    const w = eo(cl((lt - 1.05) / .5)); out.word.style.opacity = w; out.word.style.letterSpacing = `${12 + (1 - w) * 20}px`; out.word.style.backgroundPosition = `${100 - cl((lt - 1.1) / 1.2) * 100}% 0`;
    const tg = eo(cl((lt - 1.3) / .45)); out.tag.style.opacity = tg; out.tag.style.transform = `translateY(${(1 - tg) * 12}px)`;
    const h = eo(cl((lt - 1.5) / .45)); out.handle.style.opacity = h; out.handle.style.transform = `translateY(${(1 - h) * 16}px) scale(${.9 + .1 * h})`;
    out.chips.forEach((c, i) => {
      let tw = OUTRO0 + 1.8 + i * .45;
      try { tw = Math.max(OUTRO0 + 1.2 + i * .2, Wd(CTA, c.word) - .05); } catch (e) { }
      const q = cl((t - tw) / .35), pop = q < 1 ? eo(q) * (1 + .18 * Math.sin(Math.PI * q)) : 1;
      c.style.opacity = cl(q * 2); c.style.transform = `scale(${pop})`;
      const lit = cl((t - tw) / .25) * (1 - cl((t - tw - .9) / .5));
      c.style.boxShadow = `0 0 ${18 * lit + 4}px ${ACC[i % 2]}${lit > .1 ? 'cc' : '44'}`; c.style.borderColor = lit > .1 ? ACC[i % 2] : 'rgba(255,255,255,.28)';
    });
  }
})();
