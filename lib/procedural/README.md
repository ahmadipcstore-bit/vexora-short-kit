# Procedural 3D library — API, examples, stills

All modules: Three.js r170 classic scripts on `window.PROC`, deterministic (seeded build, pure per-frame setters). Load order: `cine_kit.js` (for `CINE.track`) → `common.js` → modules. Stills below are 900×900 renders from `gallery.html?m=<module>&t=2.5` (`python3 bin/proc_stills.py`), headless SwiftShader, 0.7–2.6 s each.

---
## common.js
```js
PROC.style.mode = 'toon' | 'clean'; PROC.style.outline = true; PROC.style.outlineColor = '#24456e';
const pal = PROC.pal('history');                 // or PROC.pal({accent:'#B5402A', …})
const m = PROC.mat(THREE, pal.stone, { emissive, opacity, flat, rough, metal, side, vertexColors });
PROC.outline(THREE, obj, { width: .02 });        // inverted-hull outline (skips when style.outline=false unless force)
PROC.edges(THREE, obj, { color, opacity });       // technical-drawing edges (lesson-video look)
PROC.latLon(THREE, lat, lon, r) → Vector3 ; PROC.rng(seed) ; PROC.fbm(x,y,seed,oct) ; PROC.halo(THREE, '#rrggbb', size, opacity)
```

## globe.js — still: `stills/globe.jpg`
```js
const G = PROC.globe(THREE, { radius: 5, pal: 'geography', graticule: 15, atmosphere: true, land: 'auto' });
scene.add(G.group);                               // G.landSource: 'natural-earth' | 'stylized'
const pin = G.marker(36.72, -6.35, { size: .1, color: '#F26B1D' });   pin.set(t, show0to1);
const r = G.route([[36.7,-6.3],[28.1,-15.4],[-22.9,-43.2]], { width: .03, arc: .2, halo: .2 });
r.show(progress0to1, opacity, headVisible); r.at(p) → Vector3
const v = G.view(lat, lon, dist, { tilt: 20 }); WV3.place(camera, v);   // or G.viewTrack([{t,lat,lon,dist,tilt,fov}])
```
Coastlines: `window.GEO_LAND` from `assets.py geo` or the offline `lib/data/ne_110m_land.js` (Natural Earth, public domain). Texture is aligned with `PROC.latLon` (lon 0 → +z, east → +x).

## terrain.js — `stills/terrain.jpg`
```js
const TR = PROC.terrain(THREE, { size: 30, seg: 120, height: 5, seed: 4, water: .3, island: true, river: [[-12,-10],[2,4],[12,11]], flat: true });
scene.add(TR.group); TR.update(t); TR.place(obj, x, z); TR.heightAt(x, z)
// custom relief: { fn: (x,z) => 0..1 }; bands: [[h, color], …]
```

## architecture.js — `stills/architecture.jpg`
```js
const A = PROC.arch;
A.column(THREE, { h: 6, r: .35, fluted: 20, order: 'doric'|'ionic'|'persian' });
A.arch(THREE, { w: 3, h: 4 }); A.wall(THREE, { len: 10, h: 3, crenel: true }); A.tower(THREE, { r: 1.4, h: 7, roof: 'cone'|'dome'|'flat' });
A.dome(THREE, { r: 3, drum: 1.5, domeColor: '#5f9ea0' }); A.building(THREE, { w: 4, d: 4, floors: 3, roof: 'gable' });
A.temple(THREE, { cols: 6, w: 8, d: 12, h: 5 }); A.pyramid(THREE, { base: 10, h: 6.5, steps: 6 });
A.rise(obj, p)   // spring build-up 0→1 (city grows on cues)
```

## figure.js — `stills/figure.jpg`
```js
const F = PROC.figure(THREE, { shirt: '#2f6fe0', pants: '#24456e', skin: '#e6b48f', hat: 'helmet'|'turban'|'cap'|null, scale: 1 });
F.pose(t, { walk: 1, speed: 1.6, wave: 0..1, point: 0..1, look: -1..1, sit: 0..1 });
F.walkTo([x0,z0], [x1,z1], t0, t1, t);         // moves + faces + walks
const crowd = PROC.crowd(THREE, 20, { radius: 6 }); crowd.pose(t, { walk: 0 });
```

## animals.js — `stills/animals.jpg`
```js
const Q = PROC.quadruped(THREE, { kind: 'dog'|'cat'|'horse'|'cow'|'deer'|'camel', color, color2, scale }); Q.walk(t, speed, amount);
const B = PROC.bird(THREE, { color, wing }); B.fly(t);  const Fi = PROC.fish(THREE, { color }); Fi.swim(t);
const flock = PROC.flock(THREE, i => PROC.bird(THREE, {}), 12, { center: [0,0,0], radius: 5, height: 4 }); flock.update(t);
```

## molecules.js — `stills/molecules.jpg`
```js
PROC.molecule(THREE, 'H2O'|'CO2'|'CH4'|'O2'|'NH3'|'C6H6'|{atoms:[['O',x,y,z],…], bonds:[[i,j,order],…]}, { scale, style: 'ballstick'|'spacefill' }).update(t)
PROC.atom(THREE, { shells: [2,8,1], nucleus: { p: 11, n: 12 }, r: 1.3 }).update(t)
const cell = PROC.cell(THREE, { r: 3 }); cell.update(t); cell.cutaway(p)
const dna = PROC.dna(THREE, { turns: 3 }); dna.update(t); dna.build(p); dna.unzip(p)
```

## space.js — `stills/space.jpg`
```js
const pl = PROC.planet(THREE, { kind: 'rocky'|'gas'|'ice'|'earthlike'|'moon', radius, rings: { color }, seed }); pl.update(t, spin);
scene.add(PROC.starfield(THREE, { n: 1500, radius: 300 })); scene.add(PROC.orbit(THREE, { radius: 6 }));
pl.group.position.set(...PROC.orbitPos(6, 12, t, phase)); const sun = PROC.sun(THREE, { radius: 2 }); sun.update(t);
```
Light theme uses palette `space` (pale lavender bg); `spaceDark` only if the user chose a dark look.

## machines.js — `stills/machines.jpg`
```js
const train = PROC.gearTrain(THREE, [{ teeth: 24 }, { teeth: 12, color: '#D4A84B' }, { teeth: 18 }], { module: .28 }); train.update(t, rpm);
const pipe = PROC.pipe(THREE, [[0,0,0],[0,3,0],[3,4,0]], { r: .3, glass: true, flowColor: '#2f6fe0' }); pipe.update(t, speed, on);
const pis = PROC.piston(THREE, { stroke: 1.2 }); pis.update(t, rpm);
```

## codepanel.js — `stills/codepanel.jpg`
```js
const P = PROC.codePanel({ w: 1000, h: 720, code, lang: 'py'|'js'|'sql'|'sh'|'html'|'css'|'plain', title: 'area.py', fontSize: 34, theme: 'light'|'dark' });
P.draw(PROC.typed(code, t, t0, 18), t, { highlight: [3], dim: true });   // returns false when nothing changed (cheap)
scene.add(P.mesh(THREE, { width: 6 }));           // or put P.canvas into a 2D scene (CSS-scaled is fine at 1:1)
const term = PROC.terminal({ lines: [{ t: 0, text: 'python3 area.py', kind: 'cmd' }, { t: 1.2, text: '1 3.14159' }] }); term.draw(t);
```
Font: JetBrains Mono (`JBMono`, SIL OFL, `lib/fonts`). Keep code identifiers in English; vertical videos need ≤ 32 chars per line at 34 px.

## dataviz.js — `stills/dataviz.jpg`
```js
const B = PROC.bars3d(THREE, { values: [3,5,8], highlight: 2, maxH: 4.5 }); B.grow(t, [k1,k2,k3]); label anchor: B.top(i)
const TL = PROC.timeline3d(THREE, { events: [{ at: 1519 }, { at: 1522 }], length: 9, tick: 1 }); TL.show(p); TL.pop(i, p); TL.point(i)
```
Numbers are HTML labels (`CINE.labels`, `num()` for Persian digits), never 3D text.
