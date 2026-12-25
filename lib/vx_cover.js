// ===== vx_cover.js — the 15-frame COVER (SKILL §10.0, §7.5, §10.1) =====
//   Frames 0–14 (0.0–0.5 s at 30 fps) are the Reel's cover / thumbnail: the story's HERO object, large, dramatic light, a short
//   Persian title (Vazirmatn 900, ≥ 56 px, ≤ 2 lines, high contrast) inside the centre 720×960 (IG grid crop) and the safe zones,
//   the living logo at the top as usual, NO subtitles and NO progress bar. At COVER (0.5 s) the title flies/fades out in 0.3 s
//   while the camera moves CONTINUOUSLY from the cover framing into the story's own camera track (no cut, no fade to black).
//
//   Call it at the END of STORY.build(), after VX3._cam is set (it wraps VX3._cam):
//     VXC.cover({
//       title: 'داخل دوربین گوشی چه خبره؟',          // 2–6 words, MUST
//       sub: 'از نور تا عکس در یک لحظه',              // optional one line
//       shot: { p: [x,y,z], l: [x,y,z], fov: 30 },     // the hero framing (camera key at frame 0), MUST
//       push: .05,     // dolly-in toward l during the cover (fraction of the distance per COVER) — the cover is never frozen
//       move: 1.0,     // seconds after COVER to blend from the cover framing into VX3._cam(t)
//       hero: obj | [obj…],   // optional: forced visible during the cover (if a station switch would hide it)
//       light: { key: 1.35, rim: 1.9, env: .75, bg: .45 },   // multipliers during the cover (eased back to 1 over `move`)
//       y: 770, size: 64,     // title top (px) and font size (px); keep the defaults unless the hero needs the space
//       sfx: true,            // short riser that ENDS at COVER (mix plays only its tail); false = silence
//     });
//   The story's camera placement MUST read VX3._cam(t) (the wrapper); as a safety net VXC re-places the camera during the cover
//   and the blend (prio 19), so a story that kept a local `cam` reference still gets the cover framing.
//   VXC.report() → geometry for `vx.py check` (COVER GATE).
(function () {
  const VXC = window.VXC = { active: false };
  // centre 3:4 crop of 720×1280 = 720×960 → y 160–1120; content box under the brand zone and above the bottom IG UI
  VXC.ZONE = { x0: 34, x1: 686, y0: 250, y1: 1055, gridY0: 160, gridY1: 1120, rightCol: 636, rightColTop: 640 };
  const v3l = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  VXC.cover = function (o) {
    if (!o || !o.title || !o.shot) throw new Error('VXC.cover: title and shot {p,l,fov} are required');
    const X = VX3.X, C = VXC.o = Object.assign({ push: .05, move: 1.0, size: 64, y: 770, sfx: true }, o);
    C.light = Object.assign({ key: 1.35, rim: 1.9, env: .75, bg: .45 }, o.light || {});
    C.hero = o.hero ? [].concat(o.hero) : [];
    VXC.active = COVER > 0;
    const ACC = (META.accent || ['#38d8ff', '#8b5cff']), lay = VX.el.cover;
    // ---- title (DOM, Vazirmatn 900, white + 8 px dark stroke + accent glow over a dark band) ----
    C.scrim = E('div', lay, `position:absolute;left:0;top:${C.y - 150}px;width:${W}px;height:${C.size * 2.44 + 330}px;
      background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.6) 32%,rgba(0,0,0,.66) 68%,rgba(0,0,0,0))`);
    C.box = E('div', lay, `position:absolute;left:${(W - 540) / 2}px;width:540px;top:${C.y}px;text-align:center;direction:rtl`);
    C.tEl = E('div', C.box, `font-family:Vaz;font-weight:900;font-size:${C.size}px;line-height:1.22;color:#fff;
      -webkit-text-stroke:8px rgba(0,0,0,.88);paint-order:stroke fill;text-shadow:0 0 28px ${ACC[0]}88,0 4px 14px rgba(0,0,0,.9)`, C.title);
    C.bar = E('div', C.box, `width:180px;height:4px;margin:12px auto 0;border-radius:2px;background:linear-gradient(90deg,transparent,${ACC[0]},${ACC[1]},transparent);box-shadow:0 0 12px ${ACC[0]}`);
    if (C.sub) C.sEl = E('div', C.box, `margin-top:10px;font-family:Vaz;font-weight:800;font-size:27px;line-height:1.3;color:#dff7ff;
      -webkit-text-stroke:6px rgba(0,0,0,.85);paint-order:stroke fill`, C.sub);
    // ---- camera: cover framing (slow push-in) → continuous blend into the story track ----
    const story = VX3._cam || (t => ({ p: C.shot.p, l: C.shot.l, fov: C.shot.fov || 35 }));
    const shot = t => { const k = C.push * t / Math.max(.01, COVER); return { p: v3l(C.shot.p, C.shot.l, k), l: C.shot.l, fov: C.shot.fov || 35, roll: 0 }; };
    const cam = t => {
      if (!VXC.active || t >= COVER + C.move) return story(t);
      const a = shot(t); if (t <= COVER) return a;
      const b = story(t), k = eio((t - COVER) / C.move);   // eio: zero slope at both ends → no jolt at COVER, no jolt at the hand-over
      return { p: v3l(a.p, b.p, k), l: v3l(a.l, b.l, k), fov: lerp(a.fov, b.fov || 35, k), roll: lerp(0, b.roll || 0, k) };
    };
    VX3._cam = cam;
    // ---- dramatic light during the cover (applied after the story hook, restored after render) ----
    let saved = null;
    VX.on(18, t => {
      if (!VXC.active || t >= COVER + C.move) { saved = null; return; }
      const f = 1 - eio(cl((t - COVER) / C.move)), m = k => lerp(1, k, f), sc = X.scene;
      saved = { key: X.key.intensity, a: X.rimA.intensity, b: X.rimB.intensity, env: sc.environmentIntensity, bg: X.bg.mat.uniforms.uDim.value, vis: C.hero.map(h => h.visible) };
      X.key.intensity *= m(C.light.key); X.rimA.intensity *= m(C.light.rim); X.rimB.intensity *= m(C.light.rim);
      sc.environmentIntensity *= m(C.light.env); X.bg.mat.uniforms.uDim.value *= m(C.light.bg);
      if (t < COVER) C.hero.forEach(h => h.visible = true);
    });
    VX.on(19, t => { if (VXC.active && t < COVER + C.move) VX3.place(X.camera, cam(t)); });
    VX.on(21, t => {
      if (!saved) return; const sc = X.scene;
      X.key.intensity = saved.key; X.rimA.intensity = saved.a; X.rimB.intensity = saved.b; sc.environmentIntensity = saved.env; X.bg.mat.uniforms.uDim.value = saved.bg;
      C.hero.forEach((h, i) => h.visible = saved.vis[i]); saved = null;
    });
    // ---- title exit (≈ 0.3 s after COVER) + no labels during the cover (prio 65: after the outro hook resets the label layer) ----
    VX.on(65, t => {
      const q = cl((t - COVER) / .3), e = eo(q);
      lay.style.display = !VXC.active || q >= 1 ? 'none' : 'block';
      C.box.style.opacity = (1 - e).toFixed(3); C.box.style.transform = `translateY(${(-46 * e).toFixed(1)}px) scale(${(1 + .08 * e).toFixed(3)})`;
      C.scrim.style.opacity = (1 - e).toFixed(3);
      if (VXC.active && t < COVER + .2) VX.el.lbl.style.opacity = (+(VX.el.lbl.style.opacity || 1) * cl((t - COVER) / .2)).toFixed(3);
    });
    // ---- cover sound: a riser whose END lands on COVER (the mix plays only the part after 0 s) ----
    if (C.sfx && window.SFX) SFX.push({ t: +(COVER - 1.8).toFixed(3), kind: 'riser', gain: .55, cover: true });
    return cam;
  };
  // geometry of the cover title in stage px at frame 0 (for `vx.py check` COVER GATE)
  VXC.report = function () {
    if (!VXC.o) return { active: false };
    const C = VXC.o, S = window.VX_SCALE || 1, st = document.getElementById('stage').getBoundingClientRect();
    seek(0);
    const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x0: Math.round((r.left - st.left) / S), y0: Math.round((r.top - st.top) / S), x1: Math.round((r.right - st.left) / S), y1: Math.round((r.bottom - st.top) / S) }; };
    const fs = parseFloat(getComputedStyle(C.tEl).fontSize), lh = parseFloat(getComputedStyle(C.tEl).lineHeight) || fs * 1.22, tr = R(C.tEl);
    const words = String(C.title).trim().split(/\s+/).filter(Boolean).length;
    const r = { active: VXC.active, cover: COVER, title: C.title, words, size: fs, weight: getComputedStyle(C.tEl).fontWeight, lines: Math.round((tr.y1 - tr.y0) / lh),
      title_box: tr, sub_box: R(C.sEl), sub_lines: C.sEl ? Math.round(C.sEl.getBoundingClientRect().height / S / (parseFloat(getComputedStyle(C.sEl).lineHeight) || 35)) : 0,
      shot: C.shot, move: C.move, push: C.push };
    return r;
  };
})();
