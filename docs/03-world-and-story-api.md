# 03 · World, stations, beats — the story.js API

## brief.md (write BEFORE modelling)
§1 **Reference study (mandatory):** per hero object — real colours (hex), materials and PBR values, proportions, telltale details,
and the source (Wikipedia line, datasheet, product photo page). Example rows: docs/04 and examples/phone_camera/brief.md.
§2 World: stations (scales), the camera journey, the motivated transitions (light-dive into a lens, dive into a die, ride a data stream).
§3 Beat sheet: one row per sentence → event at the sentence start, sub-beats on words, the diegetic label, SFX.

## Engine contract (lib/vx_engine.js, vx_three.js, vx_labels.js, vx_hud.js — loaded by index.html)
Everything is a pure function of time; `seek(t)` draws a frame. Build randomness only with `rng(seed)`; smooth randomness `noise1(x, seed)`.

| API | meaning |
|---|---|
| `S(i)`, `SE(i)` | start / end (s) of narration sentence i (from `align`; estimated at 2.9 words/s before TTS) |
| `Wd(i,'word', occ)` / `WdE` | start / end of the word in sentence i containing that fragment (diacritics/ZWNJ ignored); warns `CUE MISSING` |
| `beat(i, label, t)` | register a visual event (BEAT GATE input). Call it for EVERY sentence start and for the word sub-beats you animate |
| `OUTRO0`, `CTA`, `TOTAL` | outro start (CTA sentence − .3 s), CTA sentence index, total seconds |
| `VX.on(prio, fn(t))` | per-frame hook; story uses prio 10 (render 20, labels 30, HUD 40, subs 50, outro 60) |
| `VX.flash(t, t0, dur, 'r,g,b')` | full-frame light burst on the fx layer — use it to hide station jumps (motivated) |
| `VX3.world({palette, seed, strength, hdri, envIntensity, exposure, key, rimI, bloom, transmissionScale})` | renderer (ACES, sRGB, PCF soft shadows), MSAA composer + UnrealBloom, HDRI env, key + 2 rim lights, animated black-base gradient background inside the scene; returns `X` |
| `X.rig(center, scale, {keyDir, rimA, rimB, shadow})` | move the light rig to the active station |
| `VX3.cam(keys)` | camera track `{t, p:[x,y,z], l:[x,y,z], fov}` (C1 Hermite) + built-in hand-held drift so the camera never freezes |
| `VX3._cam = t => …` | REQUIRED: the composite camera used by `check` (CAMERA GATE); pick the station track by time |
| `VX3.place(camera, v)` | apply a camera state |
| `VX3.mat.<preset>(overrides)` | PBR presets (docs/04) |
| `VX3.slab(w,h,d,r,bevel)`, `VX3.rbox`, `VX3.lens(r, tc, R1, R2)`, `VX3.tube(points, r)` | rounded slabs (phones, bumps), rounded boxes, lathe lens elements, tubes (wires, rays) |
| `VX3.tex.canvas(w,h,draw)`, `VX3.tex.noise`, `VX3.img(name)` | canvas textures (markings, PCB traces, iris…), roughness noise, packed photos |
| `VX3.contactShadow(w,d,op)` | soft AO-ish blob under objects |
| `VXC.cover({title, sub, shot:{p,l,fov}, push, move, hero, light, y, size, sfx})` | the 15-frame cover (docs/05); call LAST in `build()`, wraps `VX3._cam`; `COVER` = 0.5 s is the first story time |
| `VXL.add({text, at, t0, t1, off:[dx,dy], sub, size})` | diegetic keyword pinned to a 3D anchor (`[x,y,z]`, Object3D or `t=>Vector3`) with dot + leader; clamped into the safe box; `check` flags clamps > 40 px |
| `window.SFX.push({t, kind, gain})` | SFX cue sheet: whoosh, swish, riser, boom, chime, shimmer, pop, tick, blip, zap, shutter, waves |

## Rules that came from the test video
- **Portrait is narrow**: visible width = 0.36 × distance at fov 36. A 12-unit chip at distance 20 fills the frame — pull back.
- One station visible at a time (`group.visible`) — keeps render time down; jump stations behind `VX.flash` at a dive.
- Per-station `scene.environmentIntensity` (0.3–0.85): glass/metal close-ups wash out to white otherwise.
- Bloom threshold 1.0 (only emissive > 1 glows). Strong bloom + bright env = milky haze (seen and fixed).
- Labels: reveal by opacity/rise only — no clip-path wipe (cuts Persian glyphs), no CSS blur (SwiftShader raster blocks).
- Image panels (ISP stages) are the image itself, not cards: real processed pixels (`prep_textures.py` pattern), a sweep line shows the operation.
- Every factual visual must be true: e.g. the image on the sensor is upside down (lenses invert), Bayer tile = R G / G B.
- Keep the label `off` pointing into empty space (sky, background), not across the hero object; re-aim the camera if `check` clamps it.

## Studio layer (lib/vx_studio.js, v1.4)
`VXS.studio` · `VXS.floor` · `VXS.finish` · `VXS.dof` · `VXS.frame` · `VXS.phone/chip/wafer/crystalPuller/lens`. Signatures are in the file header; rules in SKILL §6b.

Devices for abstract ideas (lib/vx_devices.js): `VXD.morph` · `VXD.network` · `VXD.stream` · `VXD.compare` · `VXD.road`. Signatures are in the file header; when to use: SKILL §4b.6.

## Motion, GLB & Cinematic FX Layer (v1.7 — `lib/vx_motion.js`, `lib/vx_fx.js`)

Loaded automatically by `templates/project/index.html` after `vx_studio.js`. 100% deterministic (pure functions of `t`).

### `VXM` (`lib/vx_motion.js`) — weighted motion, rigged GLB, PBR trios
- **Easing:** `VXM.ease.{linear, outCubic, inOutCubic, outQuart, inOutQuart, outExpo, inExpo, outBack, anticipate, outElastic, weighted}`
- **Beat / Spring / Secondary:**
  - `VXM.beatP(t, t0, dur, easeFn)` → `0..1` eased progress
  - `VXM.springAt(t, t0, {freq, damp})` → damped spring pop/settle (`0 → ~1.05 → 1`)
  - `VXM.impulse(t, t0, {dur, decay, freq, amp})` → decaying vibration/recoil
  - `VXM.secondary(obj, t, {bob, sway, tilt, speed, seed})` → subtle living drift on held heroes
- **Camera:**
  - `VXM.orbit(center, r, t, t0, t1, {a0, a1, elev0, elev1, fov, look, ease})` → eased orbital pose (supports `[r0,r1]` and `[fov0,fov1]`)
  - `VXM.shake(camState, t, [t0, {t, k}], {amp})` → subtle impact micro-shake on beat timestamps
  - `VXM.focusDist(camPose, objOrXYZ)` → exact distance for `VXS.dof({ focus: t => ... })` (rack focus!)
- **Real PBR texture trio (`vx.py texture $P <polyhaven-id>`):**
  - `VXM.pbr('<id>', {repeat:[x,y], metalness, normalScale, mat:{...}})` → `MeshPhysicalMaterial` with `map` (sRGB) + `normalMap` + `roughnessMap` (linear)
- **Real GLB loader + deterministic `AnimationMixer`:**
  - `const hero = VXM.glb('name', { size: 2.2, y: 0, bottom: true, envMapIntensity: 1.2 }); scene.add(hero.group);`
  - Inside `VX.on(10, t => ...)`: `hero.play(t, { clip, start: 0, speed: 1, loop: true })` (calls `mixer.setTime(...)` deterministically; safe no-op if the GLB has 0 clips)

### `VXF` (`lib/vx_fx.js`) — GLSL shaders & 2.5D fallback (anti-toy)
- `VXF.bloomColor(hex, intensity)` → HDR color (`> 1.05`) that catches `VXS.studio` bloom cleanly
- `VXF.hologram(color, {rim, power, scanSpeed, scanFreq, opacity, boost})` → `{mat, update(t)}` sleek Fresnel + scanline material (use on silhouettes/cutaways — NEVER toon stick-figures)
- `VXF.xray(color, opts)` → `{mat, update(t)}` soft X-ray shell revealing internal hero parts
- `VXF.beam({topR, botR, height, color, opacity})` → `{mesh, mat, update(t), setOpacity(v)}` soft volumetric light cone (no hard edges)
- `VXF.scanPlane({w, h, color, opacity})` → `{mesh, mat, update(t)}` glowing cross-section / laser scan slice
- `VXF.energyFlow(pts, {r, color, base, speed, freq, sharp, opacity})` → `{mesh, mat, curve, update(t)}` travelling pulses along any 3D curve (data, nerves, electricity, cables)
- `VXF.dust(X, {count, box, center, color, size, opacity, seed})` → `{points, mat, update(t)}` drifting atmosphere with built-in near-plane fade (no white-flash glitches)
- `VXF.photoPlate(imgName, {w, h, radius, frame, dim, vignette})` → `{group, mat, plane, update(t, sweepT0)}` 2.5D editorial photo plate with thin metallic bezel & travelling sheen sweep

### Asset CLI commands (exposed in `bin/vx.py` v1.7)
- `vx.py model $P "<query>"` / `polyhaven:<id>` / `khronos:<Name>` / `nasa:<url>` (needs `SKETCHFAB_TOKEN` / `POLYPIZZA_KEY` / `SI_API_KEY` for extra catalogs)
- `vx.py texture $P <polyhaven-id|query> [--res 1k]` → packs `diff/nor/rough` for `VXM.pbr()`
- `vx.py geo $P [--scale 110m]` → Natural Earth coastlines (`GEO_LAND`)
- Manual local `.glb` import: `python vendor/world-video/bin/assets.py import $P <file.glb> --license CC0 --author "..." --source "..." --name <slug>`

