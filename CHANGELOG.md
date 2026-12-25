# Changelog

## v1.7.0 (2026-12-25): cinematic motion/FX + anti-toy rules + GPU perf + Windows gltf-transform fix
- **Anti-Toy & Cinematic Quality Rules (`SKILL.md`, `docs/03-world-and-story-api.md`):**
  - Replaced toon `lib/procedural/` default fallback with strict asset hierarchy (real GLB/`VXS.*` → 2.5D real photo plate → shader/macro/silhouette → engineered procedural only).
  - Banned `figure.js`, `animals.js`, toon outlines, and raw sphere+cylinder humans/hands/organs/animals for hero shots.
  - Added weighted motion grammar (anticipation, overshoot, secondary motion, varied shot sizes, rack focus) and lifted obsolete SwiftShader CPU caps for GPU nodes.
- **New Engine Modules (`lib/vx_motion.js`, `lib/vx_fx.js`, loaded by `templates/project/index.html`):**
  - `VXM`: easing library, `beatP`, `springAt`, `impulse`, `secondary`, `orbit`, `shake`, `focusDist`, `pbr` (diffuse/normal/roughness trios), and `glb` (auto-scale/ground + deterministic `THREE.AnimationMixer`).
  - `VXF`: GLSL `hologram`, `xray`, volumetric `beam`, `scanPlane`, `energyFlow`, near-plane-safe `dust`, `photoPlate` (2.5D editorial plate), `bloomColor`.
- **CLI & Windows Fixes (`bin/vx.py`, `vendor/world-video/bin/assets.py`):**
  - Exposed `vx.py texture` and `vx.py geo` commands.
  - Added `VX_FAST_SS=1` (direct JPEG capture + `ffmpeg lanczos` downscale), optional `VX_NVENC=1` (default `libx264`), and `--flag=value` support in `opt()`.
  - Fixed Windows `FileNotFoundError` in `assets.py` (`npm.cmd` / `gltf-transform.cmd` wrapped with `cmd /c`).

## v1.6.1 (2026-12-25)
- **Image mode fix (`bin/vx.py`)**: all 7 `Image.open()` call sites that read pixels now normalize the decoded image mode explicitly (`.convert('RGB')` for JPEG output, `.convert('L')` for luminance analysis), so RGBA/palette source images no longer break JPEG encoding or stats. Added `VERSION` (`1.6.1`) and `.gitignore`.

## v1.6 (2026-12-25): depth gates + portability & bug-fix release
- **Depth & Concept Gates** (`templates/brief.md`, `bin/vx.py script_report`, `SKILL.md §4b/§6b`, `docs/01-questions-and-script.md`):
  - Enforced 3 locked checkpoints (Concept → Mute Test → `look_sheet.jpg`).
  - Added mandatory `so-what`, `mute test`, `evidence check`, and `critic flaws` fields in `brief.md` and checked by `vx.py script`.
  - Upgraded `V0..Vn` visual translation table to 4 columns with mandatory `state change (A → B)` column.
  - Added Contrast Anchor (shallow/rejected vs deep/approved example) and replaced soft 1–5 self-scoring with binary evidence + separate critic flaws pass.
- **Portability & Bug Fixes** (from v1.5 audit):
  - `bin/vx.py`: explicit `encoding='utf-8'` on all text `open()` calls, Windows-safe `js()` paths via `json.dumps`, ZWNJ-safe word-boundary `QWORDS` matching, thousands-comma stripping on numbers in `cmd_verify`, HTTP 429 transient `retryDelay` vs daily quota handling in `cmd_tts`, `BeautifulSoup` parsing + format priority in `cmd_music`, direct JPEG capture in `_work` when `ss == 1.0`, unique temp file in `cmd_assemble`.
  - `vendor/world-video/bin/ingest.py`: Windows-safe `require()` path and UTF-8 `open()`.
  - `tools/dryrun/mix_nobrowser.py`: replaced hardcoded `/workspace/...` path with relative path.
  - `tools/remote-render/agent.py`: staged zip extraction before replacing existing project, `prune_jobs()` memory cleanup, cross-platform `/kill`.
  - Renamed `vendor/*/SKILL.md` → `VENDOR_NOTES.txt` to prevent conflicting agent instructions.
  - Aligned `cover.jpg` delivery rule in `docs/00-pipeline.md` with `SKILL.md §16.2` and clarified `SKILL.md §2.5/§2.6`.
  - Updated `README.md` (`script`/`look` commands, v1.3 note for `examples/phone_camera`) and regenerated `MANIFEST.txt` with full 64-character SHA-256 hashes.

## v1.5 (2026-12-24): complete package
- Same rules as the owner's v1.4 (§4b scenario engine, §6b art direction, `vx_studio.js`, `vx_devices.js`, `script` and `look` gates). No rule changed.
- Added back the files the v1.4 zip did not carry: `assets/brand/*` (logo source and processed), `assets/sfx/*` (12 synthesised SFX), `lib/fonts/Vazirmatn-*.woff2`, `lib/vendor/three/LICENSE`.
- Added `lib/brand/` (emblem used by `vx_hud.js`) and `lib/data/ne_110m_land.js` (offline coastlines, referenced by `lib/procedural/README.md`).
- Added `INSTALL.md`, `requirements.txt`, `LICENSES.md`, `MANIFEST.txt`.
- Added optional `tools/remote-render` (agent.py now creates its own token on first run; no token is shipped) and `tools/dryrun`.
- Note: `vendor/*/VENDOR_NOTES.txt` (renamed from `SKILL.md` to avoid agent confusion) are reference copies from the source toolkits. They mention docs and scripts of those toolkits that this kit does not need; `vx.py` only uses `vendor/lesson-video/bin/lv.py` and `vendor/world-video/bin/{ingest.py, assets.py}`, which are included.

## v1.4 (2026-12-24)
Scenario engine, premium art direction, hero assets (VXS), devices (VXD), look gate, supersampling.

## v1.3 and earlier (2026-12-23)
Base pipeline, brand, layout, voice, QA gates.
