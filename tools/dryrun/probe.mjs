import fs from 'node:fs'; import vm from 'node:vm'; import { install } from './dom.mjs';
const P = process.env.VX_PROJ; const g = globalThis; g.window = g; install(g); console.warn = () => {};
const T = await import('three'); g.THREE = T;
const { RoundedBoxGeometry } = await import(`${P}/lib/vendor/three/addons/geometries/RoundedBoxGeometry.js`);
const load = f => vm.runInThisContext(fs.readFileSync(`${P}/${f}`, 'utf8'), { filename: f });
['meta.js', 'narration.js', 'timing.js', 'lib/vx_engine.js', 'lib/cine_kit.js', 'lib/vx_three.js', 'lib/vx_labels.js', 'lib/vx_cover.js', 'story.js'].forEach(load);
VX3.A = { RoundedBoxGeometry };
VX3.world = function (o = {}) { const scene = new T.Scene(), camera = new T.PerspectiveCamera(35, W / H, .02, 800); const key = new T.DirectionalLight(), rimA = new T.DirectionalLight(), rimB = new T.DirectionalLight(); scene.add(key, key.target, rimA, rimB);
  const X = { T, scene, camera, key, rimA, rimB, bg: { mat: { uniforms: { uDim: { value: 1 } } }, update() {} }, render() {}, rig() {} }; VX3.X = X; return X; };
VX.layout(); VXL.init(); STORY.build();
const X = VX3.X, cam = X.camera; const proj = v => { const q = v.clone().project(cam); return [Math.round((q.x + 1) / 2 * W), Math.round((1 - q.y) / 2 * H)]; };
const PH = []; X.scene.traverse(o => { if (o.userData && o.userData.parts && o.parent && o.parent.isGroup && o.parent.scale.y > 0 && o.scale.x > .9) PH.push(o); });
const vis = o => { let q = o; while (q) { if (!q.visible) return false; q = q.parent; } return true; };
for (const t of (process.env.TS || '').split(',').map(Number)) { seek(t); cam.updateMatrixWorld();
  const out = PH.map((ph, k) => { if (!vis(ph)) return null; const u = ph.userData; const c = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.push(proj(ph.localToWorld(new T.Vector3(sx * u.W2 / 2, sy * u.H2 / 2, 0))));
    return `P${k}[x${Math.min(...c.map(p => p[0]))}-${Math.max(...c.map(p => p[0]))} y${Math.min(...c.map(p => p[1]))}-${Math.max(...c.map(p => p[1]))}]`; }).filter(Boolean).join(' ');
  const c = VX3.camState(t); console.log(t.toFixed(2), out, 'cam', c.p.map(x => x.toFixed(1)).join(','), 'look', c.l.map(x => x.toFixed(1)).join(','), 'fov', c.fov.toFixed(0)); }
