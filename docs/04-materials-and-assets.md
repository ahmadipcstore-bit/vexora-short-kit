# 04 · Real-world materials + CC0 assets

## The look: semi-realistic, never “technical drawing”
Dark gradient world, objects lit by an HDRI studio environment + warm key + two coloured rims, soft PCF shadows, contact shadows,
subtle bloom only on emissive light (rays, data pulses, glows). Every object has its real-world colour and material.

## PBR presets (`VX3.mat.<name>(overrides)`, MeshPhysicalMaterial unless noted)
| preset | real reference | base colour | key values |
|---|---|---|---|
| aluminium | anodised/bead-blasted phone frames, lens rings | #d4d6da | metalness 1, roughness .26–.32, clearcoat .2 |
| titanium | Ti phone frames | #8e8a84 | metal 1, rough .3 |
| steel / tin | shield cans, VCM housing, connectors, MLCC ends | #b9bdc2 / #c9ccd0 | metal 1, rough .22–.4 |
| gold | bond wires, pads, LGA lands | #ffc768 | metal 1, rough .2 |
| copper | VCM coils, column buses | #f2a07b | metal 1, rough .28 |
| frostedGlass | matte glass phone back | #1f2a3a (tint per model) | rough .38–.42, clearcoat 1 / .08 |
| blackGlass | display cover | #05070a | rough .06, clearcoat 1 |
| glass | cover glass, microlenses | white | transmission 1, ior 1.52, thickness .05–.3 |
| lensGlass | molded aspheric elements, AR-coated | #f4f8ff | transmission 1, ior 1.53, iridescence .55–.9 (coating sheen) |
| siliconDie | image-sensor die | #2a2440–#3b3550 | metal .55, rough .18–.26, iridescence 1 (purple/green) |
| ceramic | sensor package | #d8cfbd | rough .55 |
| pcb | solder mask | #0f5a32 (or white + traces map) | rough .42, clearcoat .6 |
| epoxy | IC mould compound | #16171a–#2b2d31 | rough .62 (laser marking = lighter grey text) |
| polyimide | flex cable | #c97a1a | clearcoat .7, slight transmission |
| mlcc | ceramic capacitors | #bfa57c | rough .6 |
| dye(c) | colour filters | R #e0242e G #1fbf4a B #2a5cff | transmission .55, attenuation colour |
| emissive(c,i) | LEDs, glows (MeshStandard) | — | emissiveIntensity > 1 → bloom |

Add per-object detail before reaching for a new primitive: bevels (`slab`, `rbox`), rings/lips (torus), markings (canvas texture),
roughness noise (`tex.noise`), instanced small parts (pads, capacitors), contact shadows.

## CC0 sources that worked (2026-12-23, from the Hark sandbox)
| need | command | source / licence |
|---|---|---|
| HDRI lighting | `vx.py hdri $P studio_small_09` | Poly Haven, CC0 (studio_small_09 used in the example) |
| real photo | `vx.py photo $P polyhaven:lakeside_sunrise --crop …` | Poly Haven tonemapped HDRI JPG, CC0 (crop → 4:3 photo) |
| models | `vx.py model $P "<query>"` / `polyhaven:<id>` | Poly Haven (CC0); also NASA, Khronos samples (see vendor world-video docs/10) |
| textures | vendor `assets.py texture` | Poly Haven CC0 |
| music | `vx.py music $P oga:<slug>` | OpenGameArt — accepted ONLY if the licence field on the page says CC0 |
| diegetic UI libs (opt-in) | `vx.py ui $P aug echarts rtl hljs` | augmented-ui (BSD-2), ECharts (Apache-2.0), Tabler (MIT), highlight.js (BSD-3) — see `SKILL.md §6c` |

**GLB slimming (v1.8):** every model `vx.py model` / `assets.py import` installs goes through resize (`--max-tex`, default 1024) → WebP q82 textures →
`dedup`/`prune`/`center` → `gltfpack -cc` (meshopt + KHR_mesh_quantization) — e.g. 3.77 MB → 0.53 MB. The page-side `GLTFLoader` loads `MeshoptDecoder`
in `VX3.boot()`, so slimmed models load with no extra code. If `gltfpack` is absent the pipeline falls back to `gltf-transform meshopt` / `quantize`;
if `gltf-transform`/node is absent the raw GLB is copied with a warning. Flags: `--max-tex 512` (tiny props), `--plain` (no meshopt), `--no-webp`, `--no-slim`.
After slimming, re-check hero textures in `look` (WebP q82 is visually lossless at phone size; use `--no-webp` if a diffuse map shows blocking).

Phones, lens stacks, sensors and boards have no good CC0 models on Poly Haven → the example builds them procedurally with the
reference study above. Every downloaded/derived asset lands in `assets/vx_credits.json` / `assets/manifest.json` → `CREDITS.md` (`deliver`).
