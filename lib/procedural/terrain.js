// ===== procedural/terrain.js — heightfield landscape + water =====
// PROC.terrain(THREE, o) → TR
//   o: {size:40, seg:140, height:6, seed:1, fn:(x,z)=>0..1 (optional custom height), water:.28 (level as fraction of height, null=no water),
//       pal:'geography', bands:[[h,color]...] (0..1 heights), flat:true (low-poly faceted), island:false (fade edges to sea),
//       river:[[x,z]...] (carves a valley), valley:.35}
//   TR.group, TR.mesh, TR.water
//   TR.heightAt(x,z)        world height (for placing objects on the ground)
//   TR.place(obj,x,z,dy=0)  sets obj.position on the surface
//   TR.update(t)            water waves (pure function of t) + water shimmer
(function () {
  const PROC = window.PROC;
  PROC.terrain = function (T, o = {}) {
    const pal = PROC.pal(o.pal || 'geography'), S = o.size || 40, N = o.seg || 140, Hh = o.height || 6, seed = o.seed || 1;
    const bands = o.bands || [[0, pal.land3 || '#c9a77c'], [.3, pal.land || '#eadfbf'], [.38, pal.land2 || '#b5cd8f'], [.62, '#8fb173'], [.78, '#a39a8c'], [.9, pal.snow || '#fbfbf8']];
    const riv = o.river ? o.river.map(p => new T.Vector2(p[0], p[1])) : null;
    const distSeg = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().add(ab.multiplyScalar(t))); };
    const h01 = (x, z) => {
      let h = o.fn ? o.fn(x, z) : Math.pow(PROC.fbm(x / S * 3 + 11, z / S * 3 - 5, seed, 6), 1.35) * 1.25;
      if (o.island) { const r = Math.hypot(x, z) / (S * .5); h *= 1 - PROC.smooth(.55, 1, r); }
      if (riv) { const p = new T.Vector2(x, z); let d = 1e9; for (let i = 0; i < riv.length - 1; i++) d = Math.min(d, distSeg(p, riv[i], riv[i + 1]));
        const bed = (o.water || .28) * .8, wid = (o.valley || .35) * S * .3; h = Math.min(h, bed + (h - bed) * PROC.smooth(S * .01, wid, d)); }
      return Math.max(0, h); };
    const geo = new T.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color();
    const bandCol = h => { let k = 0; while (k < bands.length - 1 && h >= bands[k + 1][0]) k++; return bands[k][1]; };
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = h01(x, z); pos.setY(i, h * Hh); c.set(bandCol(h)); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    let g2 = geo; if (o.flat !== false) { g2 = geo.toNonIndexed(); g2.computeVertexNormals(); } else geo.computeVertexNormals();
    const mesh = new T.Mesh(g2, PROC.mat(T, '#ffffff', { vertexColors: true, flat: o.flat !== false, mode: o.mode }));
    mesh.receiveShadow = true; mesh.castShadow = true;
    const TR = { group: new T.Group(), mesh, size: S, height: Hh }; TR.group.add(mesh);
    TR.heightAt = (x, z) => h01(x, z) * Hh;
    TR.place = (obj, x, z, dy = 0) => { obj.position.set(x, TR.heightAt(x, z) + dy, z); return obj; };
    if (o.water != null && o.water !== false) {
      const wl = (o.water == null ? .28 : o.water) * Hh, wg = new T.PlaneGeometry(S * 1.6, S * 1.6, 64, 64); wg.rotateX(-Math.PI / 2);
      const wm = PROC.mat(T, pal.ocean || '#8ec3e0', { opacity: .86, mode: 'clean', rough: .25 }); wm.metalness = .05;
      const water = new T.Mesh(wg, wm); water.position.y = wl; water.receiveShadow = true; TR.water = water; TR.waterLevel = wl; TR.group.add(water);
      TR._w0 = Float32Array.from(wg.attributes.position.array);
    }
    TR.update = function (t) { if (!TR.water) return; const a = TR.water.geometry.attributes.position, b = TR._w0;
      for (let i = 0; i < a.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; a.array[i * 3 + 1] = Math.sin(x * .55 + t * 1.3) * .05 + Math.cos(z * .7 - t * 1.1) * .04; }
      a.needsUpdate = true; TR.water.geometry.computeVertexNormals(); };
    return TR;
  };
})();
