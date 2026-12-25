// ===== procedural/figure.js — low-poly stylised human (guide character / crowd) =====
// PROC.figure(THREE, o) → F      height ≈ 1.75 units, feet on y=0, facing +z
//   o: {skin:'#e6b48f', shirt:'#2f6fe0', pants:'#24456e', hair:'#3b2a20', hat:null|'helmet'|'turban'|'cap', hatColor, scale:1, seed}
//   F.group
//   F.pose(t, p)  SETS every joint from t:  p = {walk:0..1 (blend), speed:1.6 (steps/s), wave:0..1, point:0..1, look:-1..1 (head turn), bob:true, sit:0..1}
//   F.walkTo(from[x,z], to[x,z], t0, t1, t) → sets position + heading along a straight path with eased speed; returns progress
//   PROC.crowd(THREE, n, o) → {group, figs, pose(t)} seeded colours/positions in a disc (o.radius) — cheap background people
(function () {
  const PROC = window.PROC;
  PROC.figure = function (T, o = {}) {
    const M = (c, x) => PROC.mat(T, c, x), r = PROC.rng(o.seed || 7);
    const skin = o.skin || '#e6b48f', shirt = o.shirt || '#2f6fe0', pants = o.pants || '#24456e', hair = o.hair || '#3b2a20';
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const limb = (len, rad, col) => { const pv = new T.Group(); const m = new T.Mesh(new T.CapsuleGeometry(rad, len - rad * 2, 4, 10), M(col)); m.position.y = -len / 2; pv.add(m); pv.userData.len = len; return pv; };
    const hips = new T.Group(); hips.position.y = .92; body.add(hips);
    const torso = new T.Mesh(new T.CapsuleGeometry(.2, .36, 4, 12), M(shirt)); torso.position.y = .32; torso.scale.set(1.15, 1, .78); hips.add(torso);
    const neck = new T.Group(); neck.position.y = .64; hips.add(neck);
    const head = new T.Mesh(new T.SphereGeometry(.15, 18, 14), M(skin)); head.position.y = .14; head.scale.set(.95, 1.08, 1); neck.add(head);
    const hr = new T.Mesh(new T.SphereGeometry(.157, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), M(hair)); hr.position.y = .155; hr.rotation.x = -.25; neck.add(hr);
    const nose = new T.Mesh(new T.ConeGeometry(.025, .06, 6), M(skin)); nose.rotation.x = Math.PI / 2; nose.position.set(0, .13, .15); neck.add(nose);
    if (o.hat === 'helmet') { const h = new T.Mesh(new T.SphereGeometry(.175, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(o.hatColor || '#F4B400')); h.position.y = .17; neck.add(h); }
    if (o.hat === 'turban') { const h = new T.Mesh(new T.TorusGeometry(.13, .06, 8, 18), M(o.hatColor || '#f3efe6')); h.rotation.x = Math.PI / 2; h.position.y = .24; neck.add(h); }
    if (o.hat === 'cap') { const h = new T.Mesh(new T.CylinderGeometry(.16, .16, .06, 18), M(o.hatColor || '#d7263d')); h.position.y = .27; neck.add(h); }
    const arm = side => { const sh = new T.Group(); sh.position.set(side * .27, .55, 0); hips.add(sh);
      const up = limb(.32, .06, shirt); sh.add(up); const el = new T.Group(); el.position.y = -.32; up.add(el); const lo = limb(.3, .05, skin); el.add(lo); return { sh, up, el }; };
    const leg = side => { const hp = new T.Group(); hp.position.set(side * .11, 0, 0); hips.add(hp);
      const th = limb(.45, .085, pants); hp.add(th); const kn = new T.Group(); kn.position.y = -.45; th.add(kn); const sh = limb(.44, .07, pants); kn.add(sh);
      const ft = new T.Mesh(new T.BoxGeometry(.11, .07, .24), M('#2b2b2b')); ft.position.set(0, -.44, .05); kn.add(ft); return { hp, th, kn }; };
    const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
    PROC.shadows(g, true, false); PROC.outline(T, g, { width: .012 });
    g.scale.setScalar(o.scale || 1);
    const F = { group: g, head: neck };
    F.pose = function (t, p = {}) {
      const wk = p.walk || 0, ph = t * (p.speed || 1.6) * Math.PI, s = Math.sin(ph), c = Math.cos(ph), sit = p.sit || 0;
      LL.hp.rotation.x = s * .55 * wk - sit * 1.5; RL.hp.rotation.x = -s * .55 * wk - sit * 1.5;
      LL.kn.rotation.x = Math.max(0, -c) * .7 * wk + sit * 1.5; RL.kn.rotation.x = Math.max(0, c) * .7 * wk + sit * 1.5;
      hips.position.y = .92 - sit * .42 + (p.bob === false ? 0 : Math.abs(c) * .035 * wk);
      body.rotation.y = s * .08 * wk;
      const wave = p.wave || 0, point = p.point || 0;
      L.sh.rotation.x = -s * .45 * wk; L.el.rotation.x = -.25 * wk;
      R.sh.rotation.x = s * .45 * wk * (1 - wave) * (1 - point) - point * 1.45; R.el.rotation.x = -.25 * wk * (1 - wave);
      R.sh.rotation.z = -wave * 2.5; R.el.rotation.z = -wave * (.5 + Math.sin(t * 9) * .35);
      neck.rotation.y = (p.look || 0) * .7; neck.rotation.x = (p.nod || 0) * .3 * Math.sin(t * 5);
      torso.rotation.x = .05 * wk; };
    F.walkTo = function (a, b, t0, t1, t) { const q = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))), e = PROC.ease(q);
      g.position.x = a[0] + (b[0] - a[0]) * e; g.position.z = a[1] + (b[1] - a[1]) * e; g.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
      F.pose(t, { walk: q > 0 && q < 1 ? Math.min(1, Math.sin(q * Math.PI) * 3) : 0 }); return q; };
    F.pose(0, {});
    return F;
  };
  PROC.crowd = function (T, n, o = {}) {
    const r = PROC.rng(o.seed || 11), g = new T.Group(), figs = [], cols = o.colors || ['#2f6fe0', '#D7263D', '#2E9E5B', '#F4B400', '#7C3AED', '#0E7C74'];
    for (let i = 0; i < n; i++) { const f = PROC.figure(T, { shirt: cols[Math.floor(r() * cols.length)], pants: r() > .5 ? '#24456e' : '#4a3524', skin: ['#e6b48f', '#c98e63', '#8d5a3b', '#f1c9a5'][Math.floor(r() * 4)], seed: i, scale: .9 + r() * .2 });
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (o.radius || 5); f.group.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.group.rotation.y = r() * Math.PI * 2; f.ph = r() * 10; g.add(f.group); figs.push(f); }
    return { group: g, figs, pose(t, p = {}) { figs.forEach(f => f.pose(t + f.ph, p)); } };
  };
})();
