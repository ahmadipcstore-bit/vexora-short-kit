# 03 · World, stations, beats — the story.js API

## brief.md (write BEFORE modelling)
§1 **Reference study + Model Sheet (v1.8.1):** per hero object — real colours (hex), materials and PBR values, proportions, telltale details,
and the source (Wikipedia line, datasheet, product photo page); **plus the Model Sheet**: orthographic views/refs, parts with real dimensions (mm),
`parts count`, `notShown` with reason, `photos` for colour/material/marking only, no placeholders; QA = 4-view turnaround + close-up
(`qa/turnaround.jpg` via `VXS.frame`) and the crop test (recognizable at 10 % frame + close-up). Example rows: docs/04 and examples/phone_camera/brief.md.
§2 World: stations (scales), the camera journey, the motivated transitions (light-dive into a lens, dive into a die, ride a data stream),
**close-when-named** (named part fills 30–60 % frame height within 0.5 s of the word, `VXL.add` anchor), the **shot hierarchy**
(`establish fov 28–35 → approach → macro fov 18–24 → reveal → pull-back`, no two consecutive stations at the same angle/distance) and the
**Camera Log** table (`station | az/el | fov | dist start→end | named part → 30–60%H @ S(i)+0.5 | ease`).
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
| `VX3.world({palette, seed, strength, hdri, envIntensity, exposure, key, rimI, bloom, transmissionScale, ao})` | renderer (ACES, sRGB, PCF soft shadows), MSAA composer + UnrealBloom, HDRI env, key + 2 rim lights, animated black-base gradient background inside the scene; `ao:true|{…}` swaps RenderPass for the N8AO ambient-occlusion pass (below); returns `X` |
| `X.setAO({…} \| false \| true)` | retune / switch off / switch back on the N8AO pass at any time (`X.ao` is the pass; `X.ao.configuration.*` is live) |
| `X.rig(center, scale, {keyDir, rimA, rimB, shadow})` | move the light rig to the active station |
| `VX3.cam(keys)` | camera track `{t, p:[x,y,z], l:[x,y,z], fov}` (C1 Hermite) + built-in hand-held drift so the camera never freezes |
| `VX3._cam = t => …` | REQUIRED: the composite camera used by `check` (CAMERA GATE); pick the station track by time |
| `VX3.place(camera, v)` | apply a camera state |
| `VX3.mat.<preset>(overrides)` | PBR presets (docs/04) |
| `VX3.slab(w,h,d,r,bevel)`, `VX3.rbox`, `VX3.lens(r, tc, R1, R2)`, `VX3.tube(points, r)` | rounded slabs (phones, bumps), rounded boxes, lathe lens elements, tubes (wires, rays) |
| `VX3.tex.canvas(w,h,draw)`, `VX3.tex.noise`, `VX3.img(name)` | canvas textures (markings, PCB traces, iris…), roughness noise, packed photos |
| `VX3.contactShadow(w,d,op)` | soft AO-ish blob under objects |
| `VXC.cover({title, sub, shot:{p,l,fov}, push, move, hero, light, y, size, sfx})` | the 15-frame cover (docs/05); call LAST in `build()`, wraps `VX3._cam`; `COVER` = 0.5 s is the first story time |
| `VXL.add({text, at, t0, t1, off:[dx,dy], sub, size})` | diegetic keyword pinned to a 3D anchor (`[x,y,z]`, Object3D or `t=>Vector3`) with dot + leader; clamped into the safe box (x 34–686, y 250–880; left of the IG button column once its bottom edge passes y 640); hidden with its dot + leader when the anchor leaves the frame; simultaneous labels are pushed apart vertically (deterministic slot packing, 16 px gap). `VXL.measure(L, t)` → box, visual box (`vb`), anchor state (`onscreen`, `front`), opacity — used by the `check` LABEL GATE |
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
- **Label layout & overlap (v2.1.0):** `check` audits every label over its whole solid life `[t0, t1]` (0.2 s step) and FAILS on clamp > 40 px / anchor off-screen, a box outside the safe box, in the IG button column, overlapping the brand HUD / active subtitle / cover title, or **two labels overlapping on screen at once** (`LABEL OVERLAP`). A `LABEL BUSY BACKGROUND` WARN means the keyword box sits on busy scene edges → look at that frame and move `off`/anchor or shorten `t1`. The engine algorithm follows the usual screen-space label-declutter pattern: project anchor → skip behind-camera/off-screen anchors (hide label + leader) → AABB overlap tests against keep-out zones and already-placed labels → vertical stacking with leader lines back to the anchor (three.js CSS2D has no built-in collision avoidance; see the three.js forum thread “How to display multiple 2D labels without overlapping them”, the Galaxy web-client indicator de-overlap spec, TensorBoard's collision-grid placement and Cesium's declutter notes, issue #1097).

## Studio layer (lib/vx_studio.js, v1.4)
`VXS.studio` · `VXS.floor` · `VXS.finish` · `VXS.dof` · `VXS.frame` · `VXS.explode` · `VXS.ghost` · `VXS.phone/chip/wafer/crystalPuller/lens`. Signatures are in the file header; rules in SKILL §6b.

Devices for abstract ideas (lib/vx_devices.js): `VXD.morph` · `VXD.network` · `VXD.stream` · `VXD.compare` · `VXD.road`. Signatures are in the file header; when to use: SKILL §4b.6.

### Reveal helpers — `VXS.explode(group, p)` & `VXS.ghost(group, keep, v)` (v1.8.1)
Deterministic and reversible: both are pure functions of their progress argument — call them inside `VX.on(10, t => …)`; the same `t` gives the same pose/materials.

**`VXS.explode(group, p)` — exploded view, `p ∈ [0,1]`**
- Moves every **direct child** of `group` by `p × dist` along `child.userData.out` (`[x,y,z]` direction in group-local space; `[0,0,0]` pins the child)
  or along an **auto outward vector** from the group centre when `out` is not set (a child already at the centre stays put).
- `dist` = `child.userData.outDist` (group units) or `group.userData.explodeSpread` (default `0.45 ×` the group's largest box dimension).
- Reversible: `VXS.explode(group, 0)` restores every child exactly to its original position. Put parts that move together in one child `Group`.
- `VXS.phone()` and `VXS.chip()` ship with names and `userData.out`/`outDist` on their parts (chip: substrate + pads −z, interposer + lid +z,
  capacitors fan out radially by auto vector; phone: frame pinned, back + island +z, glass + screen −z), so `VXS.explode(VXS.chip(), p)` works out of the box.
  Pull the camera back (or lower `explodeSpread`) so the exploded parts stay inside the safe rect.
- Example: `const chip = VXS.chip(); … VX.on(10, t => VXS.explode(chip, VXM.ease.outQuart(cl((t - t0) / .40))));` — the lid lifts, the caps fan out,
  the substrate stays as the base. Collapse with `p → 0`, or cut back to the assembled state behind `VX.flash`.

**`VXS.ghost(group, keep, v)` — translucent ghost-shell reveal, `v ∈ [0,1]`**
- Every mesh under `group` that is **not kept** is switched to a ghost clone of its material (colour/texture kept): `transparent:true`,
  `opacity = lerp(1 → group.userData.ghostOpacity (default 0.12), v)`, `depthWrite:false`, `side:DoubleSide`, shadow casting off.
- `keep` — what stays solid: a predicate `(mesh) => true` · an `Object3D` (it and its descendants) · a name / array of names (`'lid'`, `['screen','island']`, `'lens*'`)
  or `RegExp` matched against `mesh.name`, any ancestor's name inside `group`, or `mesh.userData.part`.
- Reversible: `VXS.ghost(group, keep, 0)` restores every original material and shadow flag exactly (originals are never mutated). Returns the number of ghosted meshes.
- Example: `VX.on(10, t => VXS.ghost(chip, 'lid', VXM.ease.outCubic(cl((t - t0) / .40))));` — the lid stays solid while substrate, pads, capacitors and interposer turn to glass.
- Reveal = explode or ghost + camera move; at `v = 1` frame the kept part with `VXS.frame(part)` + `VXS.dof` so the shell reads as depth, not haze.

## Close-when-named, shot hierarchy & camera log (v1.8.1)
- **Close-when-named:** whenever the narration names a part or component, within **0.5 s** of that word (`S(i)+0.5`) the camera frames that part so it fills
  **30–60 % of frame height** (384–768 px at 1280) — `VXS.frame(part, {dir, fov, rect})` or `VXM.orbit(…)` with a `VXS.dof()` rack focus — and a `VXL.add`
  anchor sits on the part. Use the named child (`chip.userData.lid`, `phone.userData.lens…`), not the whole hero; measure height on screen from a still.
- **Shot hierarchy:** `establish (fov 28–35) → approach → macro (fov 18–24) → reveal → pull-back`. **No two consecutive stations** share the same
  angle/distance (azimuth/elevation or distance must change).
- **Camera Log** in `brief.md §2` — one row per station: `station | az/el | fov | dist start→end | named part → 30–60%H @ S(i)+0.5 | ease`.
- **Reveal = explode or ghost + camera move:** `VXS.explode` / `VXS.ghost` (above) are reveal tools — always pair them with an orbit/push-in/rack focus.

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

#### Motion budget — one spring per film (v1.8.1)
- **Enter:** `0.40 s (12 f)` with `outQuart`/`outExpo` — 60–72 % of the travel lands in the first 4–5 frames, then the settle tail.
- **Exit:** `0.43 s (13 f)`, accelerating out with `inExpo`/`inCubic`.
- **Opacity only assists:** `0.12 → 1` over 4–6 f — never a pure fade-in; something always moves.
- **Stagger:** sibling staggers irregular `1–3 f`; word entrances `2–5 f` (no uniform staircase).
- **Max 1 visible spring/overshoot in the entire film** (`VXM.springAt`, `VXM.ease.outBack`, `VXM.ease.outElastic`) — reserve it for the payoff moment; every other move settles without overshoot (`outQuart`/`outExpo`/`weighted`).
- **Spend scale once:** scale up to the peak once, then end smaller than the peak (no re-inflating on every beat).

```js
// Enter / exit in practice (pure functions of t):
const pin = VXM.ease.outExpo(cl((t - t0) / .40));                 // 0.40 s enter, fast ease-out + settle tail
const pout = VXM.ease.inExpo(cl((t - t1) / .43));                 // 0.43 s exit, accelerating out
obj.scale.setScalar(1 + .10 * pin - .14 * pout);                  // spend scale once; end smaller than the peak
VXS.explode(chip, pin);                                            // reveal = explode/ghost + camera move
VXS.ghost(chip, 'lid', VXM.ease.outCubic(cl((t - t0) / .40)));
```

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
- `vx.py model $P "<query>"` / `polyhaven:<id>` / `khronos:<Name>` / `nasa:<url>` (needs `SKETCHFAB_TOKEN` / `POLYPIZZA_KEY` / `SI_API_KEY` for extra catalogs) — output is **slimmed** (v1.8, below)
- `vx.py texture $P <polyhaven-id|query> [--res 1k]` → packs `diff/nor/rough` for `VXM.pbr()`
- `vx.py geo $P [--scale 110m]` → Natural Earth coastlines (`GEO_LAND`)
- Manual local `.glb` import: `python vendor/world-video/bin/assets.py import $P <file.glb> --license CC0 --author "..." --source "..." --name <slug>`

## Ambient occlusion — N8AO (v1.8)
`n8ao` 2.1.2 (N8python/n8ao, CC0) is vendored in `lib/vendor/n8ao/` (`N8AO.js` + `postprocessing-stub.js`; the import map in `index.html` exposes
`"n8ao"`, `"postprocessing"`, `"three/examples/jsm/"`). `VX3.boot()` loads `N8AOPass` — when `VX3.world({ao: …})` is set, the pass **replaces** the
plain `RenderPass` and renders the beauty image itself, then multiplies screen-space AO into it (linear HDR, before `UnrealBloomPass` → `OutputPass`;
`gammaCorrection:false` so ACES + sRGB are applied once by `OutputPass`).

```js
const X = VX3.world({ palette: META.accent, seed: 3, strength: .07, ao: true });          // tuned defaults (VX3.AO)
// or per shoot:
const X = VX3.world({ ..., ao: { aoRadius: 1.2, distanceFalloff: 1, intensity: 2.4, quality: 'Medium', halfRes: true } });
X.setAO({ aoRadius: 2.0, intensity: 3 });        // per station, e.g. inside a station switch
X.setAO(false);                                  // switch AO off for a shot (macro sky, flat plate)
```

| param (in `ao:{}` or `X.setAO`) | default | meaning |
|---|---|---|
| `quality` | `'Medium'` | `'Performance'` (8/4, weak GPUs) · `'Low'` (16/4) · `'Medium'` (16/8) · `'High'` (64/8, sharper) · `'Ultra'` (64/16) — sets `aoSamples` / `denoiseSamples` / `denoiseRadius` |
| `aoRadius` | `1.1` | world-unit reach of the occlusion — set ~1–2 orders below scene scale (10-unit scene → 0.1–1) |
| `distanceFalloff` | `1.0` | fade with distance relative to radius (lower = less haloing) |
| `intensity` | `2.4` | `pow(ao, intensity)` artistic strength (2 soft, 5 strong) |
| `halfRes` | `false` | compute AO at half resolution + depth-aware upsample — ≈2× faster, use on CPU/SwiftShader or huge frames |
| `screenSpaceRadius` | `false` | `true` → `aoRadius` is in pixels (16–64), for scenes whose camera scale changes a lot |
| `color` | `'#000000'` | AO tint (dark colour only — crude GI bounce, e.g. deep blue in a blue-sky scene) |
| `aoSamples`, `denoiseSamples`, `denoiseRadius`, `denoiseIterations`, `aoTones`, `biasOffset`, `biasMultiplier`, `colorMultiply`, `accumulate`, `transparencyAware` | — | raw N8AO settings (see n8ao README); `accumulate` stays `false` — deterministic per-frame render |

Determinism: no temporal accumulation (`accumulate:false`), static blue-noise pattern → the same `t` gives the same pixels. Cost: roughly +30–60 %
frame time on GPU, much more on SwiftShader → use `halfRes:true` there. AO is subtle on bright studio softbox lighting and clearly visible in contact
corners/crevices (between pads, under the chip, in a phone's camera island) — it does NOT replace contact shadows or a rim light.

## Slim GLB pipeline (v1.8) — `gltfpack` + WebP + quantize
Sketchfab / Poly Pizza / Khronos downloads used to become 25–30 MB `.glb.js` files. `assets.py normalize()` (used by `vx.py model` and
`assets.py import`) now slims every model automatically:

1. `gltf-transform copy` — decodes Draco / meshopt sources and packs external textures into one GLB
2. `resize` — every texture ≤ `--max-tex` (default **1024**, use `512` for small/background props)
3. `webp --quality 82` — PNG/JPEG → WebP (`EXT_texture_webp`, read by three r170 `GLTFLoader`); usually the biggest win (4K PNG → ~100 KB)
4. `dedup` → `prune` → `center --pivot below` (sits on y = 0, centred in x/z)
5. `gltfpack -i … -o … -kn -cc` (meshoptimizer 1.3, vendored WASM npm build) — quantize + weld + merge + resample animations + meshopt compression
   (`EXT_meshopt_compression` + `KHR_mesh_quantization`). Needs `MeshoptDecoder` in the page: `VX3.boot()` calls `loader.setMeshoptDecoder(MeshoptDecoder)`
   from `lib/vendor/three/addons/libs/meshopt_decoder.module.js` — so `VXM.glb('name')` works with zero extra code.

Measured: DamagedHelmet 3.77 MB → 0.53 MB (−86 %), Fox (3 animations) 163 KB → 68 KB (−58 %).
**Graceful degradation:** no `gltfpack` binary → `gltf-transform meshopt` (default) or `quantize` (`--plain`); no `gltf-transform`/node → raw copy + WARN.
Flags: `--max-tex 512` · `--plain` (quantize only, no meshopt — loads in any viewer) · `--no-webp` · `--no-slim` (raw). `manifest.json` records
`bytes`, `source_bytes`, `slim`, `meshopt`, `webp`; `GOT <name>` prints the saving and warns above 8 MB. `assets.py doctor` reports both tools.

## Diegetic UI libraries & `VXU` (v1.8)
Bundled offline in `lib/vendor/ui/` (NOT copied by `vx.py new`); per project:

```
python3 $X ui $P aug echarts rtl hljs        # aug | echarts | tabler | rtl | hljs | all   (tabler = LTR, rtl = Tabler RTL — pick one)
```

→ copies only the named files to `$P/lib/vendor/ui/`, copies `lib/vx_panels.css` + `lib/vx_ui.js`, and inserts the `<link>`/`<script>` tags into
`index.html` after `<!-- VX-UI-TAGS -->` (idempotent).

| lib | version · licence | file(s) | best for |
|---|---|---|---|
| propjockey/augmented-ui | 2.0.0 · BSD-2-Clause | `augmented-ui.min.css` | sci-fi clipped-corner HUD frames, telemetry callouts, spec cards |
| apache/echarts | 6.1.0 · Apache-2.0 | `echarts.min.js` | bar/line/radar/gauge/heatmap/pie charts (comparisons, benchmarks, trends) |
| tabler/tabler | 1.8.6 · MIT | `tabler.min.css` / `tabler.rtl.min.css` | dark dashboard cards, tables, badges inside device screens (RTL build for Persian) |
| highlightjs/highlight.js | 11.13.0 · BSD-3-Clause | `highlight.min.js` + `github-dark.min.css` | code / terminal / config snippets |

`lib/vx_ui.js` (`window.VXU`) — deterministic, classic script:
- `VXU.aug(node, spec='tl-clip br-clip both', vars?)` → sets `data-augmented-ui`, adds `.vx-aug`, optional `--aug-*` vars (e.g. `{'border-bg':'linear-gradient(120deg,#29d3ff,#8a3dff)'}`)
- `VXU.chart(host, option | t => option, {width, height, renderer:'canvas'|'svg', theme, dpr, textStyle})` → `{inst, render(t), set(opt), hook(prio), resize(w,h), dispose}`; `animation:false` + `Vaz` text style are forced
- `VXU.grow(option, p)` → deep copy with every series value × `p` (bar/line/pie/gauge/radar/heatmap value; array items scale their last number; `{value}` objects scaled); default data labels keep the **final** number (§6b.7)
- `VXU.code(host, text, {lang:'js', title:'main.js', term:true, startLine:1, visible})` → `{el, lines, count, show(n), reveal(t, t0, dur)}` (highlight.js + line numbers + terminal bar)
- `VXU.caret(node, t)` → deterministic typing block (on/off 0.18 s)
- `VXU.card({title, value, unit, sub, badge, badgeKind, body, small, ltr})` (= `VXU.stat`) · `VXU.table({head, rows, num})` · `VXU.badge(text, kind: 'ok'|'warn'|'hot'|'violet')` · `VXU.screen({w, h, kind:'laptop', ltr, status:[left, right], style})` → `.vx-screen` (RTL device frame; `s.userData.body`)
- `VXU.fade(node, t, t0, t1, {out, outDur, rise})` → opacity + 12 px rise, optional fade-out

`lib/vx_panels.css` classes: `.vx-panel` `.vx-card` `.vx-stat` `.vx-kicker` `.vx-title` `.vx-sub` `.vx-row` `.vx-col` `.vx-badge(--ok/--warn/--hot/--violet)`
`.vx-bar` `.vx-table` `.vx-screen` `.vx-code`/`.vx-line`/`.vx-ln`/`.vx-term__bar` `.vx-aug(--inlay/--cut4/--amber)`. No CSS animations exist by design.

```js
// story.js (after `vx.py ui $P aug echarts rtl hljs`) — host elements live in VX.el.lbl or a #stage child
const hud = document.createElement('div');
hud.innerHTML = '<span class="vx-kicker">BENCHMARK</span><span class="vx-title">2.4× faster</span>';
VXU.aug(hud, 'tl-clip br-clip both'); hud.style.cssText = 'position:absolute;left:34px;top:300px;width:250px'; VX.el.lbl.appendChild(hud);
const host = E('div', VX.el.lbl, 'position:absolute;left:34px;top:420px;width:300px;height:220px');
const opt = { grid:{left:50,right:12,top:24,bottom:28}, xAxis:{type:'category',data:['A','B','C']}, yAxis:{type:'value',max:100},
              series:[{type:'bar',data:[82,45,19],label:{show:true,position:'top'}}] };
const chart = VXU.chart(host, t => VXU.grow(opt, VXM.ease.outCubic(cl((t - S(2)) / 1.2))), { width: 300, height: 220 }).hook(10);
VX.on(10, t => VXU.fade(hud, t, S(1), S(1) + .45));
```


