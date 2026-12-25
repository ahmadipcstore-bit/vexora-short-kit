// VEXORA v2 dry run — executes story.js logic in node with real three.js maths and a mocked DOM. NO WebGL, NO browser.
import fs from 'node:fs'; import vm from 'node:vm'; import { install } from './dom.mjs';
const P = process.env.VX_PROJ, STEP = +(process.env.STEP || (1 / 15)), OUT = process.env.OUT || 'dry_report.json';
const g = globalThis; g.window = g; install(g);
const errs = [], warns = [];
const ow = console.warn; console.warn = (...a) => { warns.push(a.join(' ')); };
const T = await import('three'); g.THREE = T;
const { RoundedBoxGeometry } = await import(`${P}/lib/vendor/three/addons/geometries/RoundedBoxGeometry.js`);
const load = f => vm.runInThisContext(fs.readFileSync(`${P}/${f}`, 'utf8'), { filename: f });
['meta.js', 'narration.js', 'timing.js', 'lib/vx_engine.js', 'lib/cine_kit.js', 'lib/vx_three.js', 'lib/vx_labels.js', 'lib/vx_cover.js', 'story.js'].forEach(load);
VX3.A = { RoundedBoxGeometry };
VX3.world = function (o = {}) {               // GL-free stand-in: same scene graph objects, no renderer / composer
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(o.fov || 35, W / H, .02, 800);
  const key = new T.DirectionalLight(0xfff4e6, o.key == null ? 2.6 : o.key), rimA = new T.DirectionalLight(0xffffff, 2), rimB = new T.DirectionalLight(0xffffff, 1.5);
  scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target);
  const bg = { mat: { uniforms: { uDim: { value: 1 } } }, update() {} };
  const X = { T, scene, camera, key, rimA, rimB, bg, render() {} };
  X.rig = function (c, s = 1, o2 = {}) { const v = new T.Vector3(...c); key.position.copy(v).add(new T.Vector3(...(o2.keyDir || [4, 7, 6])).multiplyScalar(s)); key.target.position.copy(v);
    const b = (o2.shadow || 6) * s; Object.assign(key.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: .05 * s, far: 40 * s }); key.shadow.camera.updateProjectionMatrix();
    rimA.position.copy(v).add(new T.Vector3(...(o2.rimA || [-6, 3, -6])).multiplyScalar(s)); rimB.position.copy(v).add(new T.Vector3(...(o2.rimB || [6, -2, -5])).multiplyScalar(s)); };
  VX3.X = X; return X;
};
VX.layout(); VXL.init();
try { STORY.build(); } catch (e) { errs.push('BUILD: ' + (e.stack || e)); console.log(errs[0]); process.exit(1); }
const X = VX3.X, cam = X.camera, BOX = VXL.BOX, ZONE = [180, 165, 540, 250];
const proj = v => { const q = v.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; };
// ---------- frame loop ----------
const frames = []; let nErr = 0;
const phones = () => STORY._dbg ? STORY._dbg : null;
for (let t = 0; t <= TOTAL + 1e-6; t += STEP) {
  try { seek(t); } catch (e) { if (nErr++ < 5) errs.push(`t=${t.toFixed(2)}: ` + (e.stack || e).split('\n').slice(0, 3).join(' | ')); continue; }
  frames.push(t);
}
// ---------- gates replicated from vx.py check ----------
const rep = { total: TOTAL, outro0: OUTRO0, cover: COVER, errors: errs, cueMissing: warns.filter(w => /CUE MISSING/.test(w)), otherWarn: [...new Set(warns.filter(w => !/CUE MISSING/.test(w)))].slice(0, 10) };
const B = [...BEATS].sort((a, b) => a.t - b.t);
const missing = []; SENT.forEach((s, i) => { if (i === CTA) return; if (!B.some(b => b.i === i && b.t >= s.s - .35 && b.t <= s.s + .6)) missing.push(i); });
const ts = [COVER, ...B.filter(b => b.t >= COVER && b.t <= OUTRO0).map(b => b.t), OUTRO0];
let maxGap = 0, gapAt = null; for (let i = 0; i < ts.length - 1; i++) { const d = ts[i + 1] - ts[i]; if (d > maxGap) { maxGap = d; gapAt = [ts[i], ts[i + 1]]; } }
const gaps19 = []; for (let i = 0; i < ts.length - 1; i++) if (ts[i + 1] - ts[i] > 1.9) gaps19.push([+ts[i].toFixed(2), +(ts[i + 1] - ts[i]).toFixed(2)]);
rep.beats = { n: B.length, maxGap: +maxGap.toFixed(3), gapAt, gapsOver1_9: gaps19, sentencesWithoutStartBeat: missing, first: B[0] && B[0].t, early: B.filter(b => b.t < COVER - .02).length };
const camS = []; for (let t = 0; t <= OUTRO0 + 1e-6; t += .1) camS.push([t, VX3.camState(t)]);
const slow = []; let vmin = 1e9, vminAt = 0;
for (let i = 0; i < camS.length - 1; i++) { const [t0, a] = camS[i], [t1, b] = camS[i + 1], dd = Math.hypot(a.p[0] - a.l[0], a.p[1] - a.l[1], a.p[2] - a.l[2]) || 1;
  const v = (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) + .5 * Math.hypot(a.l[0] - b.l[0], a.l[1] - b.l[1], a.l[2] - b.l[2])) / (t1 - t0) / dd + Math.abs(b.fov - a.fov) / (t1 - t0) / 30;
  if (v < .004) slow.push(+t0.toFixed(1)); if (v < vmin) { vmin = v; vminAt = t0; } }
rep.camera = { samples: camS.length, slow, minSpeed: +vmin.toFixed(4), minAt: +vminAt.toFixed(1) };
// labels at their check time
const labs = [];
for (const L of VXL.list) {
  const t = Math.max(L.t0 + .6, (L.t0 + L.t1) / 2); seek(t);
  const v = typeof L.at === 'function' ? L.at(t) : (L.at.isObject3D ? L.at.getWorldPosition(new T.Vector3()) : new T.Vector3(...L.at)), a = proj(v), w = L.el.offsetWidth, h = L.el.offsetHeight;
  const cx = a.x + L.off[0], cy = a.y + L.off[1], x0 = BOX.x0 + w / 2, x1 = Math.min(BOX.x1, cy > SAFE.rightColTop ? SAFE.rightCol : BOX.x1) - w / 2, y0 = BOX.y0 + h / 2, y1 = BOX.y1 - h / 2;
  const nx = Math.min(x1, Math.max(x0, cx)), ny = Math.min(y1, Math.max(y0, cy)), clamp = Math.hypot(nx - cx, ny - cy);
  const sub = /class=s style="font-size:(\d+)px/.exec(L.el.innerHTML);
  labs.push({ text: L.text.replace(/<svg[\s\S]*?<\/svg>/g, '[icon]').replace(/<[^>]+>/g, ''), t: +t.toFixed(2), t0: +L.t0.toFixed(2), t1: +L.t1.toFixed(2), x: Math.round(nx), y: Math.round(ny), w, h, clamp: Math.round(clamp), ax: Math.round(a.x), ay: Math.round(a.y),
    anchorOnScreen: a.x > 0 && a.x < W && a.y > 0 && a.y < H && a.z < 1, fs: L.size, sfs: sub ? +sub[1] : null,
    inBox: nx - w / 2 >= BOX.x0 - 1 && nx + w / 2 <= BOX.x1 + 1 && ny - h / 2 >= BOX.y0 - 1 && ny + h / 2 <= BOX.y1 + 1, rightCol: (nx + w / 2 > SAFE.rightCol && ny + h / 2 > SAFE.rightColTop) });
}
rep.labels = labs;
rep.labelProblems = labs.filter(l => l.clamp > 40 || l.fs < 22 || (l.sfs && l.sfs < 22) || !l.inBox || l.rightCol).map(l => `${l.text} t=${l.t} clamp ${l.clamp} box ${l.inBox} rc ${l.rightCol}`);
// overlapping labels (pairs on screen together), sampled every 0.2 s
const ov = new Map();
for (let t = COVER; t < OUTRO0; t += .2) { seek(t); const on = VXL.list.filter(L => t >= L.t0 + .3 && t <= L.t1);
  const bx = on.map(L => { const q = STORY.placeOf(L, t); return { L, x0: q.cx - q.w / 2, x1: q.cx + q.w / 2, y0: q.cy - q.h / 2, y1: q.cy + q.h / 2 }; });
  for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], b = bx[j], ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 4 && iy > 4) { const k = a.L.text.slice(-24) + ' ⟷ ' + b.L.text.slice(-24); ov.set(k, (ov.get(k) || 0) + 1); } } }
rep.labelOverlaps = [...ov.entries()].map(([k, n]) => `${k.replace(/<[^>]+>/g, '')} (${(n * .2).toFixed(1)}s)`);
// active leaders whose anchor is off-screen
const offA = new Map();
for (let t = COVER; t < OUTRO0; t += .2) { seek(t); for (const L of STORY.CO) { if (t < L.t0 + .2 || t > Math.min(L.t1, L.leadUntil)) continue; const q = STORY.placeOf(L, t);
  if (q.a.x < 8 || q.a.x > W - 8 || q.a.y < 250 || q.a.y > 1055 || !q.front) { const k = L.text.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').slice(0, 30); offA.set(k, (offA.get(k) || []).concat(+t.toFixed(1))); } } }
rep.leaderAnchorsOffscreen = [...offA.entries()].map(([k, v]) => `${k}: ${v.length * .2}s from ${v[0]}`);
// hero silhouettes vs the brand box, near-plane distance, holo titles size/position
const obbRect = (obj, half, off) => { const pts = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(proj(obj.localToWorld(new T.Vector3(off[0] + sx * half[0], off[1] + sy * half[1], off[2] + sz * half[2]))));
  if (pts.some(p => p.z > 1 || p.z < -1)) return null; return { x0: Math.min(...pts.map(p => p.x)), x1: Math.max(...pts.map(p => p.x)), y0: Math.min(...pts.map(p => p.y)), y1: Math.max(...pts.map(p => p.y)) }; };
const inter = (r, z) => r && r.x1 > z[0] && r.x0 < z[2] && r.y1 > z[1] && r.y0 < z[3];
const zoneHits = [], near = [], titles = [], heroAt = {}; let minNear = 1e9, minNearAt = 0;
const objs = () => { const out = []; X.scene.traverse(o => { if (o.userData && o.userData.parts && o.parent && o.parent.isGroup && o.parent.scale.y > 0) out.push(o); }); return out; };
const PH = objs();
const visibleDeep = o => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
const cuts = [1, 2, 3, 4].map(k => S([3, 7, 11, 15, 19][k]) - .02);
for (let t = 0; t < OUTRO0; t += STEP) {
  seek(t); cam.updateMatrixWorld();
  for (const ph of PH) { if (!visibleDeep(ph) || ph.scale.x < .05) continue; const u = ph.userData, r = obbRect(ph, [u.W2 / 2 + .02, u.H2 / 2 + .02, u.D2 / 2 + .06], [0, 0, .03]);
    let hit = false; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 16; j++) for (const sz of [-1, 1]) { const q = proj(ph.localToWorld(new T.Vector3((i / 8 - .5) * u.W2, (j / 16 - .5) * u.H2, sz * u.D2 / 2)));
      if (q.z < 1 && q.x > 180 && q.x < 540 && q.y < 250 && q.y > -400) hit = true; }
    const lc = ph.worldToLocal(cam.position.clone()); const cx = Math.max(Math.abs(lc.x) - u.W2 / 2, 0), cy = Math.max(Math.abs(lc.y) - u.H2 / 2, 0), cz = Math.max(Math.abs(lc.z) - u.D2 / 2 - .12, 0); const d = Math.hypot(cx, cy, cz) * ph.scale.x;
    const nearCut = cuts.some(c => Math.abs(t - c) < .32);
    if (!nearCut && d < minNear) { minNear = d; minNearAt = t; } if (!nearCut && d < .6) near.push(+t.toFixed(2));
    if (hit) zoneHits.push(+t.toFixed(2));
    if (Math.abs(t - 0) < 1e-6 && ph.scale.x > .9) heroAt.cover = (heroAt.cover || []).concat([{ x0: Math.round(r.x0), x1: Math.round(r.x1), y0: Math.round(r.y0), y1: Math.round(r.y1) }]); }
  X.scene.traverse(o => { if (o.isMesh && o.material && o.material.map && o.geometry.parameters && Math.abs(o.geometry.parameters.width - 2.1) < 1e-6 && o.geometry.parameters.height > .5 && visibleDeep(o) && o.material.opacity > .3) {
    const r = obbRect(o, [1.05, 2.1 * 300 / 1024 / 2, 0], [0, 0, 0]); if (!r) return; titles.push({ t: +t.toFixed(2), x0: Math.round(r.x0), x1: Math.round(r.x1), y0: Math.round(r.y0), y1: Math.round(r.y1), glyph: Math.round((r.y1 - r.y0) * 92 / 300) }); } });
}
const runs = (arr) => { const out = []; let s = null, p = null; for (const t of arr) { if (s == null || t - p > STEP * 1.5) { if (s != null) out.push([s, +(p - s + STEP).toFixed(2)]); s = t; } p = t; } if (s != null) out.push([s, +(p - s + STEP).toFixed(2)]); return out; };
rep.brandZoneHeroIntrusion = runs(zoneHits).filter(r => r[0] >= COVER);
rep.brandZoneHeroIntrusionLong = rep.brandZoneHeroIntrusion.filter(r => r[1] >= .6);
rep.nearPlane = { minDistance: +minNear.toFixed(2), at: +minNearAt.toFixed(2), under06: runs(near) };
rep.coverHeroRects = heroAt.cover;
const tb = {}; titles.forEach(r => { const k = Math.floor(r.t); (tb[k] = tb[k] || []).push(r); });
rep.holoTitles = { samples: titles.length, minGlyph: Math.min(...titles.map(r => r.glyph)), minTop: Math.min(...titles.map(r => r.y0)), minX: Math.min(...titles.map(r => r.x0)), maxX: Math.max(...titles.map(r => r.x1)),
  bad: titles.filter(r => r.y0 < 250 || r.x0 < 20 || r.x1 > 700 || r.glyph < 22).map(r => `${r.t}:${r.x0}-${r.x1},${r.y0}-${r.y1} g${r.glyph}`).slice(0, 30) };
rep.sfx = SFX; rep.sfxCount = SFX.length;
rep.audioPage = { sfx: SFX, total: TOTAL, outro0: OUTRO0, cover: COVER, voiceAt: VOICE_AT, s0: S(0) };
fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
fs.writeFileSync('audio_page.json', JSON.stringify(rep.audioPage));
const short = Object.assign({}, rep); delete short.labels; delete short.sfx; delete short.audioPage;
console.log(JSON.stringify(short, null, 1).slice(0, 9000));
// callout boxes over the active pick's silhouette (seconds with > 60 px horizontal overlap)
{ let n = 0, worst = 0, wt = 0; for (let t = COVER; t < OUTRO0; t += .2) { seek(t); cam.updateMatrixWorld();
  const ph = PH.find(p => visibleDeep(p) && p.parent.visible && Math.abs(p.parent.position.z - cam.position.z) < 16 && cam.position.y < 5); if (!ph) continue; const u = ph.userData;
  const on = STORY.CO.filter(L => t >= L.t0 + .3 && t <= L.t1); let ov = 0;
  for (const L of on) { const q = STORY.placeOf(L, t), x1 = q.cx + q.w / 2, y0 = q.cy - q.h / 2, y1 = q.cy + q.h / 2; let minx = 1e9;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 16; j++) { const p = proj(ph.localToWorld(new T.Vector3((i / 8 - .5) * u.W2, (j / 16 - .5) * u.H2, u.D2 / 2))); if (p.z < 1 && p.y > y0 && p.y < y1) minx = Math.min(minx, p.x); }
    ov = Math.max(ov, x1 - minx); }
  if (ov > 60) n++; if (ov > worst) { worst = ov; wt = t; } }
  console.log('CALLOUT/PHONE overlap > 60px:', (n * .2).toFixed(1), 's; worst', Math.round(worst), 'px at', wt.toFixed(1)); }
