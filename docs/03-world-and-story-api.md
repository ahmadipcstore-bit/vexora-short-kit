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
