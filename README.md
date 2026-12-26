# vexora-short (v2.1.1, 2026-12-26)

Short cinematic 3D Instagram videos for **VEXORA** (@vexora_ir_). Read `SKILL.md` first (hard rules + doc map).

```
VX=$(pwd)/bin/vx.py
python3 $VX doctor
python3 $VX new work/my_topic --slug my_topic
python3 $VX ingest work/my_topic https://en.wikipedia.org/wiki/…            # + --as extra for more sources
#   write narration.js, src/facts.md, brief.md, story.js   (see examples/phone_camera)
python3 $VX script work/my_topic ; python3 $VX verify work/my_topic
python3 $VX hdri work/my_topic studio_small_09 ; python3 $VX music work/my_topic oga:calm-ambient-2-synthwave-15k
python3 $VX tts work/my_topic ; python3 $VX align work/my_topic
python3 $VX look work/my_topic ; python3 $VX check work/my_topic ; python3 $VX beatstills work/my_topic ; python3 $VX preview work/my_topic
python3 $VX mix work/my_topic
python3 $VX chunk work/my_topic     # repeat until FRAMES DONE
python3 $VX encode work/my_topic    # repeat until ENCODE DONE
python3 $VX assemble work/my_topic ; python3 $VX motion work/my_topic ; python3 $VX frames work/my_topic 1 20 40 60
python3 $VX final-check work/my_topic   # MUST before delivery: 60 frames/min = 1 frame/s review sheets → read_file EVERY qa/final_check_sheet_*.jpg
python3 $VX deliver work/my_topic
```

Layout
```
SKILL.md  README.md
bin/      vx.py (CLI), brand.py (logo → transparent emblem + full logo)
lib/      vx_engine.js (timeline, beats, layers) · vx_three.js (renderer, PBR presets, background, cameras)
          vx_labels.js (diegetic keywords) · vx_hud.js (logo, subtitles, progress, end sequence) · cine_kit.js · vx_motion.js · vx_fx.js · vx_devices.js · procedural/ · fonts/
          vx_ui.js + vx_panels.css (diegetic UI helpers) · vendor/three (r170 + addons + MeshoptDecoder) · vendor/n8ao (N8AO 2.1.2) · vendor/ui (opt-in: augmented-ui, ECharts, Tabler, highlight.js)
templates/project/  index.html meta.js narration.js story.js   templates/brief.md facts.md
assets/   brand/ (logo source + processed) · sfx/ (synthesised)
docs/     00–07
styles/   99 Lemo-Opuscar visual styles (STYLE.md + README index + index.json, text only; MUST pick one per video — META.styleId, STYLE GATE, SKILL §6d) · NOTICE.md (CC BY-NC 4.0)
vendor/   lesson-video/bin/lv.py · world-video/bin/{ingest.py, assets.py}  (copied; the kit needs no sibling toolkit)
examples/phone_camera/   v1.3 reference project (story.js, brief.md, narration.js, timing.js, prep_textures.py — predates v1.4/v1.5 vx_studio/vx_devices/Scenario; no final mp4 shipped)
```

## v2.1.1 (2026-12-26)
- **STYLE GATE — choosing one of the 99 styles is now MUST (owner decision 2026-12-26, SKILL §6d.0):** `templates/project/meta.js` has `styleId: ''` (one of the 99 slugs in `styles/index.json`) and `templates/brief.md §0` has the mandatory `Style` line (name · slug + why it fits the topic). `vx.py verify` and `vx.py check` FAIL (`STYLE GATE`) when `META.styleId` is missing, empty, `default`/`none`, or not a slug in `styles/index.json` — old projects without `styleId` fail until one is chosen. `SKILL.md §6d`, `§14b.3` (Anti-Laziness), `§15` gate table, `§17`; `docs/05-layout-brand.md`, `docs/00-pipeline.md`, `docs/07-render-qa.md`.
- **`vx.py styles` readability:** all 99 grouped by the 15 categories with each style's `uses` tags, a filter header (`N of 99 …`), and the MUST reminder (`vx.py style <slug>` → `META.styleId` + `brief.md §0`).
- **Verified:** `python3 -m py_compile bin/vx.py`; positive (valid slug → PASS) and negative (missing / empty / `default` / `none` / unknown slug → FAIL) STYLE GATE tests through `vx.py verify`, `vx.py check` and `style_gate()`; `vx.py styles` listing/search/filter. `VERSION` = `2.1.1`.

## v2.1.0 (2026-12-26)
- **Final review raised to 1 frame per second — `final-check` is now 60 frames per minute** (`SKILL.md §14b.4`, `§15`, `§16.1b`, `§16.4`, `§17`; `docs/07-render-qa.md`, `docs/00-pipeline.md`): `N = max(15, round(duration))` frames uniformly from 0.5 s to duration − 0.5 s; review sheets `qa/final_check_sheet_<n>.jpg` hold **≤ 20 frames in a 5-column × 4-row grid** — a 60 s video = 60 frames = 3 sheets (a 66 s video = 4 sheets: 20+20+20+6). `tools/remote-render/vxr.py get` still runs it automatically after the final mp4 download.
- **LABEL GATE rewritten (`vx.py check`, `lib/vx_labels.js`):** every label is audited across its whole solid life `[t0, t1]` (0.2 s step) — FAIL on clamp > 40 px / anchor off-screen, box outside the safe box, IG button column (now tested by the label's bottom edge), overlap with the brand HUD / active subtitle / cover title, and **label × label overlap** (any two labels on screen at once). The engine now hides a label (with its dot and leader) when its anchor leaves the frame instead of pinning it to the frame edge, declutters simultaneous labels vertically (deterministic slot packing, 16 px gap), and reports `LABEL BUSY BACKGROUND` WARN when a keyword sits on busy scene edges.
- **Bug fixes from the strict test pass:** `final-check` on a project without a final mp4 raised a Python `NameError` instead of a clean message; `vx.py pack` / `pack --lite` zipped the whole `.git` history (529 files, 28.5 MB zip → now ~1 MB) and could ship `tools/remote-render/token|url`; `launch_args` lacked `--disable-dev-shm-usage` (4 parallel workers crashed Chromium with `Target crashed` in a 64 MB `/dev/shm` container); `ingest` crashed with tracebacks on empty/missing input and did not accept `--flag=value`; `assemble` produced a 0600 `final/*.mp4` (now 0644); `vxr.py upload` only skipped `out/ qa/ final/*.mp4` — it now also drops `.git/`, `__pycache__/`, `*.pyc`, `*.part/raw/f32`, raw/intermediate audio (`audio/raw*`, `narration_<hash>.wav`, `music_src.*`, `voice_norm.wav`) and a `.glb` that has a `.glb.js` bundle; `vxr.py` reads `token`/`url` lazily with a clear error and accepts `--agent=Name`; `vx.py doctor` now reports the vendored `gltf-transform` and `gltfpack`; `align` rejects an empty `narration.js`; `ingest`/`credits` handle local-file metadata.
- **Docs aligned with code** (`SKILL.md`, `docs/00`, `docs/03`, `docs/04`, `docs/07`, `INSTALL.md`): version, label gate, final-check numbers, `doctor` tools. `VERSION` = `2.1.0`.

## v2.0.1 (2026-12-26)
- **30-frames-per-minute final review — MUST before delivery** (`SKILL.md §14b.4`, `§15`, `§16.1b`, `§16.4`, `§17`; `docs/07-render-qa.md`, `docs/00-pipeline.md`): before a video goes to the user or Telegram, the agent runs `vx.py final-check <proj>` and looks at every frame of `qa/final_check_sheet_*.jpg` — `max(15, round(duration/60×30))` frames uniformly from 0.5 s to duration − 0.5 s, each stamped with its exact time.
- **CLI:** new `vx.py final-check <proj> [--video f]` — probes `final/<slug>.mp4` (duration, 720×1280, video + audio, broken-file check), extracts the frames from the final MP4, writes `qa/final_check/f_*.jpg` + `qa/final_check_sheet_<n>.jpg` (≤ 15 frames per 5-column sheet, 1–2 sheets for a 30–80 s video) and flags possible frozen stretches.
- **`tools/remote-render/vxr.py get`:** after downloading a `final/<slug>.mp4` it automatically runs `vx.py final-check` on that project, prints the sheet paths and reminds the agent to `read_file` every sheet before sending the video to Telegram.

## v2.0.0 (2026-12-26)
- **Scenario standard v2** (`docs/01-questions-and-script.md`, `SKILL.md §4`/`§4b`): expert technology tone, semantic-beat units instead of the old 8–17-word rule, 10 depth questions, causal chain «ورودی ← سازوکار ← گلوگاه ← پیامد», anti-cliché rules, 1:1 `NARR[i]` ↔ `V<i>`, Persian-only narration for TTS, full calibration sample, 15-item acceptance checklist.
- **Remote render MUST rules** (`SKILL.md §14b`, `docs/07-render-qa.md`): `X-Agent-Name: <AgentName>` on every request + name in the report; slim the zip (raw audio, duplicate `.glb`, caches) and report exact zip MB / mp4 MB / render time; Anti-Laziness Gate (no skipping gates or model optimisation).
- **CLI:** `vx.py script` no longer fails on sentence word count (warnings only) and fails on Latin script in narration; `tools/remote-render/vxr.py` sends `X-Agent-Name` (needs `--agent <Name>` or `VX_AGENT_NAME`); `templates/brief.md` Scenario fields extended.

## v1.9.0 (2026-12-25)
- **99 Lemo-Opuscar styles** (`styles/<slug>/STYLE.md`, 15-category `styles/README.md`, `styles/index.json`, `styles/NOTICE.md`): text-only integration, no demo media; VEXORA hard rules always override (SKILL §6d).
- **CLI:** `python3 bin/vx.py styles [filter] [--category C] [--json]` lists/searches the 99 styles; `python3 bin/vx.py style <slug|name> [--path]` prints the chosen `STYLE.md`.
- `SKILL.md §6d` — precedence, category fit table, compatible cinematography/colour/sound techniques distilled from the styles; `templates/brief.md §0` records the chosen style.

## v1.8.1 (2026-12-25)
- **Directing & 3D upgrades**: close-when-named + Camera Log (`SKILL.md §6b.3/§6b.5`, `templates/brief.md §2`, `docs/03`), Model Sheet + 4-view turnaround (`qa/turnaround.jpg`) + crop test (`SKILL.md §6.5/§15b L1`, `templates/brief.md §1`, `docs/04`), motion budget (one spring per film) under `SKILL.md §6b.5` / `docs/03`.
- **Reveal helpers** (`lib/vx_studio.js`, `docs/03`): `VXS.explode(group, p)` (reversible exploded view; `userData.out`/`outDist` or auto outward) and `VXS.ghost(group, keep, v)` (non-kept meshes → translucent ghost shell; `v=0` restores). `VXS.chip` / `VXS.phone` parts are named and carry `userData.out` so they explode out of the box.

## v1.8.0 (2026-12-25)
- **N8AO ambient occlusion** (`lib/vendor/n8ao`, `lib/vx_three.js`): opt-in `VX3.world({ao:true|{…}})` replaces RenderPass with `N8AOPass`; live `X.setAO({…}|false|true)`; defaults `VX3.AO`.
- **Slim GLB pipeline** (`vendor/world-video/bin/assets.py`): `vx.py model` / `assets.py import` now resize ≤1024 → WebP q82 → dedup/prune/center → `gltfpack -cc` (meshopt + quantize), with graceful fallback to `gltf-transform meshopt/quantize`; `MeshoptDecoder` loaded by `VX3.boot()`; vendored `gltfpack` 1.3 WASM. 3.77 MB → 0.53 MB.
- **Opt-in UI / panel libraries** (bundled offline in `lib/vendor/ui/`, copied per project by `vx.py ui`): augmented-ui 2.0, ECharts 6.1, Tabler 1.8.6 (LTR/RTL), highlight.js 11.13 + deterministic `VXU` helpers (`lib/vx_ui.js`, `lib/vx_panels.css`). See `SKILL.md §6c`, `docs/03`.
- **Windows Chromium zoom fix**: `st.style.zoom = VX_SCALE` instead of `transform: scale()` in `templates/project/index.html` + `examples/phone_camera/index.html` (removes the bottom-half black bar at `scale > 1`).

## v1.6.1 (2026-12-25)
- `bin/vx.py`: image mode fix — all 7 pixel-reading `Image.open()` sites now `.convert('RGB')` / `.convert('L')` right after open. `VERSION` file added at the root.

## v1.6 additions (built on v1.5)
- Depth & Concept Gates: locked 3-stage checkpoints, `so-what` filter, `mute test`, mandatory `A → B` state change in `V0..Vn`, binary `evidence check`, and separate `critic flaws` pass (enforced mechanically by `vx.py script` and `templates/brief.md`).
- Bug-fix & portability pass: full UTF-8 I/O, Windows-safe `js()`/`ingest.py` paths, word-boundary `QWORDS` (ZWNJ-safe), comma-stripped number verification, HTTP 429 retry vs daily quota split, `BeautifulSoup` music licence parser, direct JPEG capture at `ss=1.0`, unique temp file in `cmd_assemble`, atomic upload staging + job pruning + cross-platform `/kill` in `agent.py`, relative path in `mix_nobrowser.py`.
- Docs cleanup: renamed `vendor/*/SKILL.md` → `VENDOR_NOTES.txt`, aligned `cover.jpg` rule across `SKILL.md` and `docs/00-pipeline.md`, full 64-char SHA-256 `MANIFEST.txt`.

## v1.5 package additions
- `INSTALL.md`: setup for Linux and Windows (CMD), GPU flags, Gemini key.
- `requirements.txt`: Python dependencies.
- `CHANGELOG.md`, `MANIFEST.txt` (every file with its SHA-256), `LICENSES.md`.
- `lib/brand/` (ready-made emblem and logo), `lib/data/ne_110m_land.js` (offline coastlines for `procedural/globe`).
- `tools/remote-render/`: optional render agent for a Windows PC with a GPU, plus the `vxr.py` client.
- `tools/dryrun/`: a node-only dry-run harness (fake DOM, no browser) that catches JS errors and checks label positions before any render.
