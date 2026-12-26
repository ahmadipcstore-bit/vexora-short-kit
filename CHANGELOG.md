# Changelog

## v2.0.1 (2026-12-26): mandatory 30-frames-per-minute final review before delivery — `vx.py final-check` + auto-run in `vxr.py get`
- **New CLI `bin/vx.py final-check <proj> [--video f]` (shared `run_final_check` / `probe_final` / `final_check_count` / `final_check_times`):**
  - Probes `final/<slug>.mp4` with `ffprobe` and fails on a broken file: duration > 0, 720×1280 video stream, audio stream present (single `final/*.mp4` is used when the slug is missing or `meta.js`/node is unavailable).
  - **Owner's rule for the frame count: `N = max(15, round(duration / 60 × 30))`** — exactly 30 frames per minute (at least 15), spread **uniformly from 0.5 s to `duration − 0.5 s`** (≈ one every 2 s; cover frame 0 and the last frame skipped).
  - Extracts those frames from the FINAL mp4 with `ffmpeg` → `qa/final_check/f_<n>_<t>.jpg` (full res), stamps the exact time (`mm:ss.s`) in the top-left of every frame, and builds review sheets `qa/final_check_sheet_1.jpg`, `_2.jpg`, … — **≤ 15 frames per sheet in a 5-column grid**, tile labels `#n mm:ss.s`, header with file/duration/frame count/range. A 30–40-frame video (≈ 60–80 s) fits in **two sheets** → 1–2 `read_file` calls show every frame. Old `qa/final_check_sheet_*.jpg` / `f_*.jpg` are cleared before each run.
  - Prints frame count + range, the smallest content-box change between adjacent review frames (flagged `POSSIBLE FROZEN/STATIC` below 1.2/255), the sheet paths, and the MUST reminder to look at every frame before delivery.
- **`tools/remote-render/vxr.py get` (auto-review):** right after a successful download of a `final/<slug>.mp4` it runs `bin/vx.py final-check <project>` in the same kit, prints the `qa/final_check_sheet_*.jpg` paths (or a loud `FINAL-CHECK FAILED`) and reminds the agent that the sheets MUST be read with `read_file` before the video is sent to Telegram / the user.
- **Rules — MUST (owner decision, 2026-12-26):**
  - `SKILL.md` new **§14b.4** (30-frames-per-minute final review: command, formula, sheets, automatic `vxr.py get` run, checklist — no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame); §15 gate table row + visual-review line updated from “≥ 15 frames” to “≥ 30 frames per minute — every `qa/final_check_sheet_*.jpg`”; new **§16.1b** (MUST before sending the mp4) and §16.4 (report the final-check sheets looked at); new §17 NEVER.
  - `docs/07-render-qa.md`: gate table row + new section **“Final review — 30 frames per minute (MUST, v2.0.1)”** (probe, formula, frames, sheets, look checklist, auto-run on remote download, report) and an updated Delivery section.
  - `docs/00-pipeline.md`: `final-check` added to Stage 8 and the MUST step at the top of Stage 9. `README.md`: usage line + v2.0.1 entry. `VERSION` = `2.0.1`.
- Verified: `python3 -m py_compile bin/vx.py tools/remote-render/vxr.py`; `vx.py final-check vexora-projects/undersea-cables-v17` → 65.66 s · 720x1280 h264 yuv420p 30/1 · audio aac → `max(15, round(65.66/60×30)) = 33` frames, 00:00.5 → 01:05.2 (every 2.02 s) → 2 sheets (`_1.jpg` #1–#17 00:00.5 → 00:32.8, `_2.jpg` #18–#33 00:34.9 → 01:05.2), both read with `read_file` — all 33 frames clear, timestamps readable on every frame, no black bars / cropped frames; formula + `_fmt_t` checked for 10–180 s (10→15, 30→15, 60→30, 74.6→37, 120→60, 180→90); `vxr.final_check()` called on a downloaded `final/test.mp4` in a temp kit → subprocess ran, sheet paths and MUST reminder printed, non-mp4 paths ignored; `MANIFEST.txt` regenerated.

## v2.0.0 (2026-12-26): scenario standard v2 (expert voice, semantic beats) + mandatory remote-render rules (agent name, exact sizes, anti-laziness)
- **`docs/01-questions-and-script.md` rewritten (v2 standard, Persian):**
  - Writer role = a technology expert who can teach, analyse engineering and tell a story (never a caption writer / hyped host, never kindergarten tone, never dry academic prose); audience & language rules; analogy limits.
  - **10 depth questions** + minimum explanation standard: one real causal chain «ورودی ← سازوکار ← گلوگاه یا تصمیم مهندسی ← پیامد قابل‌مشاهده»; banned pseudo-explanations («هوشمندانه پردازش می‌کند» …).
  - Narrative architecture: brief fields (central claim, central question, promise, spine, so-what, bottleneck, turning point, payoff), hook rules + hook test (H1–H3: contradiction / consequence / question), 8-step progression (guide, not template), **rhythm without a fixed word count**, time derived from content (≈2.9 words/s is only a rough estimate).
  - Anti-cliché section: banned-as-explanation phrases, information-value test for every line, no artificial hype.
  - Facts & mechanism accuracy; visual direction (every shot must argue, `A → B` state change, variety, motion, Mute Test); three locked gates; separate critic pass; full calibration sample; delivery format; narration rules; **15-item acceptance checklist**; conflict priority.
  - **Calibration fixed for `vx.py`:** narration is now **12 single-beat items `V0..V11` ↔ `window.NARR[0..11]` (1:1 — one item per `V<i>`)** — the old V4 (two sentences) is split into V4 (camera moves) and V5 (rows from different camera positions), and the direction table, Mute Test, facts hints and critic flaws are renumbered to match. All narration text is **Persian-only** («رولینگ شاتر» instead of Latin *Rolling Shutter*; the word *CTA* never appears in narration) and semicolon-heavy lines were made TTS-friendly; a full `narration.js` block of the sample is included.
- **`SKILL.md §4` and `§4b` aligned with v2:**
  - §4 rewritten: author role & tone; unit = one semantic/narrative beat (**the old «8–17 words» rule is removed**); 1:1 `NARR[i]` ↔ `V<i>`; minimum causal chain; arc; Persian-only narration (no Latin script, no «CTA»); light TTS punctuation; duration from content; no clichés/filler.
  - §4b rewritten: **4b.0 depth pass (10 questions)**; 4b.1 core fields incl. central claim/question/promise/bottleneck/turning point/payoff; 4b.2 three hooks with 3 different patterns + hook test; 4b.4 retention & rhythm; 4b.5 visual translation 1:1 with `V<i>` + shot-explanatory-jobs; 4b.8 gate + 15-item checklist + conflict priority; **4b.9 anti-cliché & information value** (banned phrases, hype adjectives). §4b.6 anti-toy hierarchy and §4b.7 tone kept as-is.
  - Full detail lives in `docs/01-questions-and-script.md` (SKILL now points there instead of duplicating); front matter and header carry version **2.0.0 (2026-12-26)**.
- **Remote render — MUST rules (`SKILL.md §14b`, `docs/07-render-qa.md`, owner decision 2026-12-26):**
  - **14b.1 Agent identity:** every request to the render server sends `X-Agent-Name: <AgentName>` with the agent's real name (never empty, never `Agent`), the name goes in the `/run` payload and in the report/status message.
  - **14b.2 Slim zip + exact sizes:** before upload delete temporary/raw audio, duplicate `.glb` (when `.glb.js` exists) and QA/Python caches; the agent MUST measure and state the uploaded zip size (MB), the final mp4 size (MB) and the render duration in the final report and status message.
  - **14b.3 Anti-Laziness Gate:** never skip `verify`/`look`/`motion`/`check`/`preview` or model optimisation (`gltfpack`, `N8AO`, `VXS.*`, PBR maps) for speed or convenience; never shallow or unsourced text.
  - `SKILL.md §16.4` and §17 updated; `docs/07-render-qa.md` gained a “Remote render — MUST” section and the delivery report fields.
- **Code/templates:** `tools/remote-render/vxr.py` now sends `X-Agent-Name` on every request (+ `"agent"` in `/run`) and refuses to run without `--agent <Name>` / `VX_AGENT_NAME` (rejects empty/`Agent`); prints the zip size in MB. `bin/vx.py script_report`: hard word limits removed (hook > 24 / item > 30 words are warnings only) and **Latin script inside a narration item is now a FAIL**; docstring updated. `templates/brief.md` Scenario block gained central claim / central question / promise / bottleneck / turning point / payoff lines and the 1:1 `V<i>` ↔ `NARR[i]` note.
- Verified: `python3 -m py_compile bin/vx.py`; `vx.py script` on `examples/phone_camera` (still SCRIPT OK, no new warnings); new `script_report` rules checked on the v2 calibration sample (12 items, no Latin → passes; a Latin item fails); `python3 -m py_compile tools/remote-render/vxr.py`; `MANIFEST.txt` regenerated.

## v1.9.0 (2026-12-25): 99 Lemo-Opuscar visual styles + `vx.py styles` / `style`
- **Bundled 99 film-style specifications** from Lemo-Opuscar by Lemomo (LemoLab) (https://github.com/lemomo-ai/lemo-opuscar, CC BY-NC 4.0) as **text only**: `styles/<slug>/STYLE.md` for all 99 styles, the 15-category `styles/README.md`, a compact `styles/index.json` metadata index (names EN/CN, aka, category, uses, demo film, `needs`), and `styles/NOTICE.md` with attribution/licence. No demo videos, code, fonts, audio or posters — adds ≈ 1.5 MB of text.
- **`SKILL.md §6d · 99 Visual Styles (Opuscar)`:** VEXORA hard rules always override (720×1280/30 fps, continuous 3D §6.1–6.3, Vazirmatn RTL, WIP zones, 15-frame cover + logo CTA, Fenrir TTS with `META.style=''`, CC0/SFX bank, `vx.py` gates, remote render); 15-category fit table; how to pick/record a style in `brief.md §0` + CREDITS; distilled compatible techniques (one-accent colour logic, strip-light glass/metal, opaque internals in transmissive glass, smooth camera with optional stepped prop cadence, sound layers + two silences + J/L-cuts mapped to the SFX bank, label hold times, reading/motion pitfalls) and the not-adopted list. Three ✦ styles (`comic-history`, `text-flash-cuts`, `manga-panels`) need an image generator and are flagged.
- **CLI (`bin/vx.py`):** `vx.py styles [filter] [--category C] [--json]` lists all 99 grouped by category or searches slug/English/Chinese/aka/uses; `vx.py style <slug|name> [--path]` prints the full `STYLE.md` with the VEXORA-override reminder. Works without a project path; `pack`/`pack --lite` unchanged and `styles/` is never copied into project folders.
- `templates/brief.md §0` gains an optional `Opuscar style` line; `README.md` layout updated.
- Verified: `python3 -m py_compile bin/vx.py`; `vx.py styles` (99 styles, 15 categories), `vx.py styles glass` (3 matches), `vx.py style glass-product` (full STYLE.md), `vx.py styles --category "3D & Miniature"` (8), `vx.py styles --json`, unknown-match exit 2; `vx.py pack --lite` round-trip; `MANIFEST.txt` regenerated.

## v1.8.2 (2026-12-25): fix leading English/gibberish TTS — default `style: ''` + tighter leading-junk trim
- **Root cause (`templates/project/meta.js`, `examples/phone_camera/meta.js`):** `META.style` now defaults to `''` (was the English “Say in an energetic … voice:” directive). Gemini TTS often read that directive aloud before the Persian narration — sometimes as a few garbled words. Fenrir already delivers energetically on pure Persian text, so no directive is needed.
- **Safety net (`bin/vx.py` `cmd_align`):** leading-junk trim now fires at `first > 0.25 s` (was `0.8 s`). When Whisper (`language='fa'`) transliterates spoken English into Persian letters (`lat < 3`), it searches the tight window `[first − 0.35 s, first + 0.15 s]` for the first strong onset and cuts `0.08 s` before it (the old 0.9 s pre-roll could start inside the junk and leave a few English words; short junk was never trimmed at all). `lat >= 3` handling unchanged; if the window opens mid-speech (alignment landed late) it backs up to the onset after the last ≥ 0.4 s pause so the first sentence is never cut.
- Docs: `SKILL.md §11.5`, `docs/06-voice-audio.md`, `docs/00-pipeline.md` now say keep `META.style` empty.
- Verified: `python3 -m py_compile bin/vx.py`; trim logic replayed on the cached `audio/whisper.json` + raw `narration.wav` of 4 existing projects (cuts unchanged: 8.00 / 6.86 / 7.34 / 7.64 s) and on synthetic envelopes (transliterated junk, short 0.4–0.6 s junk, no-junk, leading silence). `MANIFEST.txt` regenerated.

## v1.8.1 (2026-12-25): directing & 3D upgrades — close-when-named + camera log, Model Sheet / turnaround / crop test, `VXS.explode` / `VXS.ghost`, motion budget
- **Close-when-named + Camera Log (`SKILL.md §6b.3/§6b.5`, `templates/brief.md §2`, `docs/03`):**
  - Whenever the narration names a part/component, within 0.5 s (`S(i)+0.5`) frame that part to fill 30–60 % of frame height (`VXS.frame` / `VXM.orbit` + `VXS.dof`) and show a `VXL.add` anchor on it.
  - Shot hierarchy `establish (fov 28–35) → approach → macro (fov 18–24) → reveal → pull-back`; no two consecutive stations at the same angle/distance.
  - Camera Log table in `templates/brief.md §2`: `station | az/el | fov | dist start→end | named part → 30–60%H @ S(i)+0.5 | ease`.
- **Model Sheet + turnaround + crop test (`SKILL.md §6.5/§15b L1`, `templates/brief.md §1`, `docs/04`):**
  - `brief.md §1` now requires a Model Sheet per hero: orthographic views/refs, parts with real dimensions (mm), `parts count`, `notShown` with reason, `photos` for colour/material/marking only, **no placeholders**.
  - QA: 4-view turnaround + close-up rendered via `VXS.frame` into `qa/turnaround.jpg`, plus the crop test (recognizable at 10 % frame — 72×128 px — and in close-up).
- **`VXS.explode(group, p)` & `VXS.ghost(group, keep, v)` (`lib/vx_studio.js`, `docs/03`, `SKILL.md §6b.3/§6b.5/§18`):**
  - `VXS.explode(group,p)` — deterministic, reversible exploded view: every direct child moves `p × dist` along `userData.out` (group-local direction, `[0,0,0]` pins) or an auto outward vector from the group centre; `userData.outDist` / `userData.explodeSpread` (default 0.45 × largest box dimension); `p=0` restores exactly.
  - `VXS.ghost(group,keep,v)` — non-kept meshes switch to a ghost clone of their material (transparent, opacity lerp 1 → `userData.ghostOpacity` default 0.12, depthWrite off, DoubleSide, no shadow); `keep` = predicate / Object3D / name(s) (`'lens*'`) / RegExp; `v=0` restores the original materials and shadow flags exactly.
  - `VXS.chip` and `VXS.phone` parts now carry `.name` (`substrate`, `pads`, `caps`, `interposer`, `lid`, `mark`; `frame`, `back`, `glass`, `screen`, `island`, `lens0…`) and `userData.out`/`outDist`, so both explode out of the box; the chip `mark` is now a child of the lid (same world position).
  - **Reveal = explode or ghost + camera move** rule added; docs example snippets in `docs/03`.
- **Motion budget — one spring per film (`SKILL.md §6b.5`, `docs/03` under `VXM`):**
  - Enter 0.40 s (12 f) `outQuart`/`outExpo` (60–72 % of travel in the first 4–5 frames + settle tail); exit 0.43 s (13 f) `inExpo`/`inCubic`; opacity only assists (0.12 → 1 in 4–6 f); sibling staggers irregular 1–3 f, word entrances 2–5 f; max 1 visible spring/overshoot (`VXM.springAt`/`outBack`/`outElastic`) in the entire film (payoff only); spend scale once and end smaller than the peak.
- Verified: `node --check` on all lib JS, `python3 -m py_compile bin/vx.py`, headless Chromium (SwiftShader WebGL2) on `VXS.chip` + `VXS.phone`: explode/ghost pixel diffs confirmed, reversibility (positions / materials restore exactly) confirmed, 0 JS errors. `MANIFEST.txt` regenerated.

## v1.8.0 (2026-12-25): N8AO ambient occlusion, slim GLB pipeline (gltfpack/meshopt/WebP), opt-in UI & panel libraries, CSS zoom fix
- **N8AO (`lib/vendor/n8ao/N8AO.js` + `postprocessing-stub.js`, CC0, N8python/n8ao 2.1.2):**
  - `VX3.boot()` loads `N8AOPass` via the import map (`"n8ao"`, `"postprocessing"`, `"three/examples/jsm/"`). `VX3.world({ao: true|{…}})` replaces the RenderPass with `N8AOPass` (`gammaCorrection:false` — `OutputPass` keeps ACES + sRGB), returns `X.ao`, and adds `X.setAO({…}|false|true)` for live per-station tuning. Presets live in `VX3.AO` (quality `Medium`, aoRadius 1.1, distanceFalloff 1, intensity 2.4, halfRes off, screenSpaceRadius off, color, …).
  - Deterministic (no temporal accumulation); works fully offline.
- **Slim GLB pipeline (`vendor/world-video/bin/assets.py` + vendored `gltfpack` 1.3 WASM in `vendor/world-video/.node/node_modules/gltfpack/`):**
  - `normalize()` = `gltf-transform copy` → `resize` (≤ `--max-tex`, default 1024) → `webp` q82 → `dedup`/`prune`/`center` → `gltfpack -kn -cc` (meshopt + KHR_mesh_quantization). Measured: DamagedHelmet 3.77 MB → 0.53 MB (−86 %), Fox with 3 animations 163 KB → 68 KB (−58 %).
  - Graceful fallbacks: no gltfpack → `gltf-transform meshopt` (default) or `quantize` (`--plain`); no gltf-transform/node → raw copy + WARN. New flags `--plain`, `--no-webp`, `--no-slim`; `manifest.json` records `source_bytes`, `slim`, `meshopt`, `webp`; `GOT` prints the saving and warns above 8 MB; `doctor` reports gltfpack.
  - `gt_bin()`/`gltfpack_bin()` return argv prefixes and fall back to `node <cli.js>` when the `.bin` wrapper has no exec bit (git checkout on Linux/macOS); Windows `.cmd` wrappers still run via `cmd /c`. `bbox_of()` now walks the real node transforms (handles quantized accessors) and reports the animation count.
  - Page side: `VX3.boot()` calls `loader.setMeshoptDecoder(MeshoptDecoder)` (`lib/vendor/three/addons/libs/meshopt_decoder.module.js`) — EXT_meshopt_compression + KHR_mesh_quantization + EXT_texture_webp GLBs load in `VXM.glb()` with no extra code.
- **Opt-in UI / panel libraries (`lib/vendor/ui/` + `lib/vx_ui.js` + `lib/vx_panels.css`, `vx.py ui`):**
  - Bundled offline, NOT copied by `vx.py new` (`sync_lib` skips `lib/vendor/ui`): augmented-ui 2.0.0 (CSS), ECharts 6.1.0, Tabler 1.8.6 (LTR + RTL CSS), highlight.js 11.13.0 + github-dark theme.
  - `vx.py ui <proj> aug echarts tabler rtl hljs | all` copies only the chosen files (+ `vx_panels.css`, `vx_ui.js`) and inserts their `<link>`/`<script>` tags into `index.html` after `<!-- VX-UI-TAGS -->` (idempotent; `rtl` supersedes `tabler`).
  - `VXU`: `aug`, `chart` (ECharts with `animation:false`, `render(t)`, `hook(prio)`), `grow` (0→final series grow; default labels keep the FINAL value — no count-up), `code` (highlight.js code/terminal block + line numbers + `reveal(t,t0,dur)`), `caret`, `card`/`stat`, `table`, `badge`, `screen`, `fade`.
  - Docs: new `SKILL.md §6c` (what each lib does, when to use / not, determinism rules, gates), expanded `docs/03-world-and-story-api.md`, `docs/04-materials-and-assets.md`, `docs/00-pipeline.md`.
- **Windows Chromium black-bar fix:** `templates/project/index.html` and `examples/phone_camera/index.html` now set `st.style.zoom = VX_SCALE` instead of `transform: scale(VX_SCALE)` (the bottom half of the stage no longer renders black at `scale > 1`).
- Verified in headless Chromium (SwiftShader WebGL2): template world with AO + fox (meshopt + WebP) + all 4 UI libs renders with 0 JS errors; AO on/off pixel diff confirmed.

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
