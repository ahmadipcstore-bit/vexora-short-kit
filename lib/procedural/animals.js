// ===== procedural/animals.js — simple stylised animals =====
//   PROC.quadruped(THREE,{kind:'dog'|'horse'|'camel'|'cat'|'cow'|'deer', color, color2, scale}) → Q  (feet on y=0, facing +z)
//        Q.walk(t, speed=1.4, amount=1)  sets legs/head/tail from t ;  Q.group
//   PROC.bird(THREE,{color, wing, scale}) → B ; B.fly(t, rate=3) flaps wings, bobs (place it with your own path)
//   PROC.fish(THREE,{color, fin, scale}) → F ; F.swim(t, rate=2) tail/body wave
//   PROC.flock(THREE, maker, n, o) → {group, items, update(t)}  seeded circling flock/school around o.center, radius o.radius
(function () {
  const PROC = window.PROC;
  const K = { dog: { body: [1, .42, .42], legH: .45, neck: .25, head: .3, tail: .35, hump: 0 },
              cat: { body: [.8, .32, .3], legH: .3, neck: .12, head: .26, tail: .55, hump: 0 },
              horse: { body: [1.7, .7, .55], legH: 1.0, neck: .7, head: .55, tail: .6, hump: 0 },
              cow: { body: [1.8, .85, .75], legH: .75, neck: .3, head: .5, tail: .6, hump: 0 },
              deer: { body: [1.2, .5, .4], legH: .85, neck: .55, head: .38, tail: .15, hump: 0, antler: true },
              camel: { body: [1.7, .7, .6], legH: 1.25, neck: .9, head: .45, tail: .45, hump: .45 } };
  PROC.quadruped = function (T, o = {}) {
    const k = K[o.kind || 'dog'] || K.dog, M = c => PROC.mat(T, c), col = o.color || '#c8945a', col2 = o.color2 || '#3b2a20';
    const g = new T.Group(), root = new T.Group(); g.add(root);
    const [bl, bh, bw] = k.body, y0 = k.legH + bh * .45;
    const body = new T.Mesh(new T.CapsuleGeometry(bh / 2, bl - bh, 6, 12), M(col)); body.rotation.x = Math.PI / 2; body.scale.set(bw / bh, 1, 1); body.position.y = y0; root.add(body);
    if (k.hump) { const h = new T.Mesh(new T.SphereGeometry(k.hump * .6, 14, 10), M(col)); h.position.set(0, y0 + bh * .45, -.05); h.scale.set(.9, .8, 1.2); root.add(h); }
    const neck = new T.Group(); neck.position.set(0, y0 + bh * .2, bl / 2); root.add(neck);
    const nk = new T.Mesh(new T.CapsuleGeometry(bh * .18, k.neck, 4, 8), M(col)); nk.position.set(0, k.neck * .45, k.neck * .2); nk.rotation.x = .45; neck.add(nk);
    const head = new T.Group(); head.position.set(0, k.neck * .9, k.neck * .42); neck.add(head);
    const hd = new T.Mesh(new T.BoxGeometry(k.head * .55, k.head * .5, k.head), M(col)); hd.position.z = k.head * .3; head.add(hd);
    [-1, 1].forEach(s => { const e = new T.Mesh(new T.ConeGeometry(k.head * .12, k.head * .3, 6), M(col2)); e.position.set(s * k.head * .2, k.head * .35, 0); head.add(e);
      const eye = new T.Mesh(new T.SphereGeometry(k.head * .05, 8, 6), M('#16202A')); eye.position.set(s * k.head * .28, k.head * .08, k.head * .45); eye.userData.noOutline = true; head.add(eye); });
    if (k.antler) [-1, 1].forEach(s => { const a = new T.Mesh(new T.CylinderGeometry(.02, .03, .45, 6), M('#8a6a45')); a.position.set(s * .12, .4, 0); a.rotation.z = -s * .4; head.add(a); });
    const tail = new T.Group(); tail.position.set(0, y0 + bh * .2, -bl / 2); root.add(tail);
    const tl = new T.Mesh(new T.CapsuleGeometry(.035 * (1 + bh), k.tail, 4, 6), M(col2)); tl.position.y = -k.tail * .4; tl.position.z = -.05; tail.add(tl); tail.rotation.x = -.6;
    const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const p = new T.Group(); p.position.set(sx * bw * .32, y0, sz * (bl / 2 - bh * .35)); root.add(p);
      const m = new T.Mesh(new T.CapsuleGeometry(bh * .11 + .02, k.legH, 4, 8), M(col)); m.position.y = -k.legH / 2 - bh * .1; p.add(m);
      const hoof = new T.Mesh(new T.CylinderGeometry(bh * .13 + .02, bh * .14 + .02, .06, 8), M(col2)); hoof.position.y = -k.legH - bh * .12; p.add(hoof); return p; });
    PROC.shadows(g, true, false); PROC.outline(T, g, { width: .015 }); g.scale.setScalar(o.scale || 1);
    const Q = { group: g };
    Q.walk = function (t, speed = 1.4, amt = 1) { const ph = t * speed * Math.PI * 2;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .45 * amt; });
      root.position.y = Math.abs(Math.sin(ph)) * .03 * amt; neck.rotation.x = Math.sin(ph * 2) * .05 * amt; tail.rotation.z = Math.sin(ph * 1.5) * .3; };
    Q.walk(0, 1, 0); return Q;
  };
  PROC.bird = function (T, o = {}) {
    const M = c => PROC.mat(T, c, { side: T.DoubleSide }), col = o.color || '#f3efe6', wc = o.wing || '#8FA3B5', g = new T.Group();
    const body = new T.Mesh(new T.SphereGeometry(.18, 12, 10), M(col)); body.scale.set(.8, .75, 1.6); g.add(body);
    const head = new T.Mesh(new T.SphereGeometry(.1, 10, 8), M(col)); head.position.set(0, .08, .27); g.add(head);
    const beak = new T.Mesh(new T.ConeGeometry(.035, .12, 6), M('#F4B400')); beak.rotation.x = Math.PI / 2; beak.position.set(0, .07, .39); g.add(beak);
    const wing = s => { const p = new T.Group(); p.position.set(s * .1, .04, 0); const sh = new T.Shape([new T.Vector2(0, -.12), new T.Vector2(s * .62, -.02), new T.Vector2(s * .5, .12), new T.Vector2(0, .14)]);
      const m = new T.Mesh(new T.ShapeGeometry(sh), M(wc)); m.rotation.x = -Math.PI / 2; p.add(m); g.add(p); return p; };
    const wl = wing(1), wr = wing(-1); PROC.shadows(g, true, false); g.scale.setScalar(o.scale || 1);
    return { group: g, fly(t, rate = 3) { const a = Math.sin(t * rate * Math.PI * 2) * .7; wl.rotation.z = a; wr.rotation.z = -a; body.position.y = -a * .03; } };
  };
  PROC.fish = function (T, o = {}) {
    const M = c => PROC.mat(T, c, { side: T.DoubleSide }), g = new T.Group(), col = o.color || '#F28C38';
    const body = new T.Mesh(new T.SphereGeometry(.2, 14, 10), M(col)); body.scale.set(.45, .8, 1.5); g.add(body);
    const tail = new T.Group(); tail.position.z = -.28; g.add(tail);
    const tf = new T.Mesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(.16, -.22), new T.Vector2(-.16, -.22)])), M(o.fin || '#F4B400')); tf.rotation.set(Math.PI / 2, 0, Math.PI / 2); tail.add(tf);
    const eye = new T.Mesh(new T.SphereGeometry(.03, 8, 6), M('#16202A')); eye.position.set(.07, .05, .18); g.add(eye);
    PROC.outline(T, g, { width: .01 }); g.scale.setScalar(o.scale || 1);
    return { group: g, swim(t, rate = 2) { tail.rotation.y = Math.sin(t * rate * Math.PI * 2) * .5; body.rotation.y = -Math.sin(t * rate * Math.PI * 2) * .08; } };
  };
  PROC.flock = function (T, maker, n, o = {}) {
    const r = PROC.rng(o.seed || 5), g = new T.Group(), items = [];
    for (let i = 0; i < n; i++) { const it = maker(i); it.ph = r() * Math.PI * 2; it.rad = (o.radius || 4) * (.6 + r() * .5); it.h = (o.height || 3) + (r() - .5) * (o.spread || 1.5); it.sp = (o.speed || .25) * (.8 + r() * .4); g.add(it.group); items.push(it); }
    const c = o.center || [0, 0, 0];
    return { group: g, items, update(t) { items.forEach(it => { const a = it.ph + t * it.sp * Math.PI * 2;
      it.group.position.set(c[0] + Math.cos(a) * it.rad, c[1] + it.h + Math.sin(a * 2) * .3, c[2] + Math.sin(a) * it.rad); it.group.rotation.y = -a;
      (it.fly || it.swim).call(it, t + it.ph); }); } };
  };
})();
