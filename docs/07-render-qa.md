# 07 · QA, render, delivery

## Gates (all scripted)
| gate | command | passes when |
|---|---|---|
| facts | `verify` | every quote found in the fetched sources; every content sentence covered; numbers/quantity words in claims |
| style (v2.1.1) | `verify`, `check` | **STYLE GATE**: `META.styleId` present and one of the 99 slugs in `styles/index.json` (not missing, empty, `default`/`none`); the chosen style's palette/light/materials are applied in the scene (SKILL §6d) and `brief.md §0` records its name/slug + reason; old projects without `styleId` FAIL until one is chosen |
| page | `check` | no JS errors, no CUE MISSING |
| cover | `check` | `VXC.cover` called, `META.cover` = 0.5 (15 frames); title 2–6 words, Vazirmatn 900, ≥ 56 px, ≤ 2 lines (sub ≤ 1 line), box inside y 250–1055 ∩ 160–1120, x 34–686, not in the button column; first word 0.5–0.61 s |
| beats | `check` | each content sentence has a `beat()` within −0.35…+0.6 s of its start; no gap > 2.2 s between events (counted from 0.5 s); first story event at 0.5 s (−0.02…+0.1); no story event inside the cover |
| camera | `check` | composite camera (`VX3._cam`) moves everywhere in the content (speed ≥ 0.4 % of distance per second) |
| labels | `check` | LABEL GATE over the whole solid life `[t0, t1]` (0.2 s step): no clamp > 40 px and no anchor leaving the frame; box inside x 34–686 / y 250–880; clear of the IG button column (x > 636, y > 640), the brand HUD, the active subtitle and the cover title; **no two labels overlapping on screen at the same time** (engine hides off-screen-anchor labels and declutters simultaneous labels vertically — leftover overlap fails as `LABEL OVERLAP`); keyword and sub-line font ≥ 22 px (LABEL SIZE, §15b L6); `LABEL BUSY BACKGROUND` WARN when the keyword sits on busy scene edges (v2.1.0) |
| safe zones | `check` | HUD ≥ 165 px from top, subtitles ≤ 1055 px and ≤ 2 lines |
| motion (pre) | `preview` | in every 2-s window of the content the content area (y 250–880) changes (mean |Δ| ≥ 2.2/255 at 2 fps, half res) |
| haze (pre/post) | `preview`, `motion` | no MILKY run ≥ 0.6 s: a frame is milky when the content box (y 250–880) has luma mean > 130 AND std < 24 (0–255). Transition flashes (≤ 0.5 s) pass and are listed as blips. Calibrated on phone_camera: its only milky frames are the four dive flashes (0.2–0.4 s each) |
| logo zone (pre/post) | `preview`, `motion` | brand box x 180–540, y 165–250 minus the logo footprint x 233–469, y 168–236: share of pixels brighter than 170 and > 60 away from the zone median (flash frames with median > 170 skipped). FAIL ≥ 0.30 for ≥ 0.6 s; LOOK-AT list ≥ 0.20 for ≥ 0.6 s. Calibrated on phone_camera (longest-lasting level 0.25–0.30, its phone rim at 1.4–2.6 s). A thin rod/beam is too small to FAIL — it appears only in the LOOK-AT list, so look at those frames |
| sync | `mix` | voice onset within .4 s of the first aligned word; page total = audio total |
| format | `assemble` | 720×1280 h264 yuv420p 30/1, AAC; duration; audio not shifted by the mux |
| motion (post) | `motion` | same 2-s criterion on the final mp4 at 10 fps |
| flicker (post) | `motion` | no short run (≤ 8 frames) jumping > 40/255 away from two similar neighbours: catches black/white glitch frames (lost WebGL context, two render commands at once, an object crossing the camera's near plane) |
| final review (post) | `final-check` + `read_file` every `qa/final_check_sheet_*.jpg` | ≥ 60 frames per minute = 1 frame/s of the FINAL mp4 — `max(15, round(duration))` frames, 0.5 s → duration − 0.5 s, ≤ 20 frames per 5×4 sheet, each stamped `mm:ss.s` — looked at; no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame (v2.1.0, MUST, §14b.4) |

Scripts are necessary, not sufficient: LOOK at `qa/beats_sheet_*.png`, `qa/preview_sheet_*.png`, full-res stills of every label,
and `frames` from the final file (`qa/final_sheet.png`), plus **every `qa/final_check_sheet_*.jpg` from `$X final-check $P` (60 frames per
minute = 1 frame/s of the FINAL mp4 — MUST, v2.1.0, §14b.4)**. Check: labels clear of the hero object and readable, nothing under the IG UI,
Persian shaping and ZWNJ right, no washed-out (white haze) or black frames, no cropped frame, no incomplete model, no frozen frame,
transitions read as motivated light-dives, the cover (frames 0, 7, 14, 15, 20, 30: hero large, title readable, no subtitles/progress,
smooth hand-over into the first beat), nothing crossing the brand zone (every LOGO-ZONE LOOK-AT time), in-scene numbers/words ≥ 22 px
and high-contrast (contrast is NOT scripted).

## Chunked render
`chunk` renders missing frames (JPEG q95) with 2 workers until the budget, resumable; `encode` turns complete 300-frame blocks into
CRF-24 slow segments and deletes their JPEGs; `assemble` concatenates + muxes. Never run two render commands at once (2 cores).
Measured: 2.5–4 s per frame per worker at full res; ½-res transmission buffer (`transmissionScale`, default .5) halved glass-heavy frames.
Never let a moving object (particles, photons) pass within ≈.5 units of the camera: one sphere at the near plane blows the whole frame out white for 1–2 frames — fade/shrink it by camera distance (see phone_camera story.js `fadeN`).
If `motion` reports FLICKER GLITCH, delete those JPEGs (and the `out/segs/s<300·k>.mp4` covering them) and re-render.
If you change the story after frames exist, delete the frames of the affected time range (`out/frames/NNNNNN.jpg`, frame = t×30).

## Remote render on the owner's GPU node — MUST (v2.0)

Applies to every remote render through the owner's PC (Pinggy session URL + token; the server queues requests FIFO and logs by agent name). See `SKILL.md §14b`.

1. **Agent identity — MUST.** Every HTTP request to the render server (`/ping`, `/upload`, `/run`, `/job`, `/redo`, `/file`, …) MUST carry the header `X-Agent-Name: <AgentName>` with the agent's REAL name (e.g. `Pick`, `Muse`, `hark1` …) — NEVER empty, NEVER `Agent`. Put the same name in the `/run` payload (`"agent": "<AgentName>"`) and state it in the work report and the live status message (`agent: <AgentName>`). The bundled client `tools/remote-render/vxr.py` takes the name from `--agent <Name>` or env `VX_AGENT_NAME` and refuses to send a request without it.
2. **Slim before upload, then report exact sizes — MUST.** Before zipping the project for the render server, remove temporary/intermediate raw audio files, duplicate `.glb` files (when the `.glb.js` bundle exists — the server only needs one of the two) and QA / Python caches (`qa/`, `__pycache__/`, `*.pyc`, `out/`). `vxr.py upload` (v2.1.0) already leaves out `out/`, `qa/`, `.git/`, `__pycache__/`, `*.pyc`, `*.part/raw/f32`, `final/*.mp4`, raw/intermediate audio (`audio/raw*`, `narration_<hash>.wav`, `music_src.*`, `voice_norm.wav`) and every `.glb` that has a `.glb.js` bundle; check `src/*.json`/anything else unusual by hand. Then MEASURE and report — in the final report and in the live status message — the exact uploaded zip size (MB), the exact final `mp4` size (MB) and the render duration (frames/encode/assemble, from job `elapsed` or wall clock). Never guess these numbers.
3. **Anti-Laziness Gate — MUST.** NEVER skip, shorten or weaken a gate (`verify`, `script`, `look`, `check`, `preview`, `motion`) or a model optimisation (`gltfpack`/meshopt/WebP GLB slimming, `N8AO`, `VXS.*` hero assets, `VXS.explode`/`ghost`, PBR maps) for speed or convenience. NEVER write shallow or unsourced text or invented numbers. A gate that did not run and get looked at is not passed. **STYLE GATE (v2.1.1):** skipping the mandatory 99-style choice is laziness too — every project MUST set `META.styleId` to a real slug in `styles/index.json`, record it in `brief.md §0` and apply its palette/light to the scene; `verify`/`check` FAIL without a valid `styleId`.

## Final review — 60 frames per minute / 1 frame per second (MUST, v2.1.0)

**Owner rule (SKILL §14b.4 / §16.1b, v2.1.0 — raised from 30/min on 2026-12-26): before a video is delivered to the user or sent to Telegram, the agent MUST look at at least 60 frames per minute — 1 frame every second — of the FINAL `final/<slug>.mp4`.** Preview stills, beat stills or `frames` stills do NOT replace this.

```
$X final-check $P                 # or: $X final-check $P --video path/to/some.mp4
```

1. **Probe:** `ffprobe` reads the exact duration and checks the file is healthy — 720×1280, a video stream and an audio stream, duration > 0; a broken/truncated file fails the command.
2. **Frame count (fixed by the owner's rule):** `N = max(15, round(duration))` — one frame per second of video (at least 15 for short videos). They are spread **uniformly from 0.5 s to `duration − 0.5 s`**, i.e. a different moment every ≈ 1 s (cover frame 0 and the very last frame are skipped).
3. **Frames:** extracted from the final MP4 itself with `ffmpeg` → `qa/final_check/f_<n>_<t>.jpg` (full res), each stamped with its exact time (`mm:ss.s`) in the top-left corner.
4. **Review sheets:** `qa/final_check_sheet_1.jpg`, `qa/final_check_sheet_2.jpg`, … — **at most 20 frames per sheet in a 5-column × 4-row grid**, each tile labelled `#n mm:ss.s`, with a header line (file, duration, frame count, range). **A 60 s video = 60 frames = 3 sheets**; a 66 s video = 66 frames = 4 sheets (20+20+20+6). The command also prints the smallest content-box change between adjacent frames — a value under 1.2/255 is flagged `POSSIBLE FROZEN/STATIC`.
5. **Look:** `read_file` EVERY sheet and check every frame: **no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame.** Any problem → fix, re-render, assemble, `final-check` again.
6. **Automatic on remote download:** `tools/remote-render/vxr.py get <slug> final/<slug>.mp4 <local>` runs `vx.py final-check <project>` immediately after the download, prints the `qa/final_check_sheet_*.jpg` paths and the reminder that they MUST be read with `read_file` before the video goes to Telegram.
7. **Report:** list the sheets/frames looked at in the delivery report (SKILL §16.4).

## Delivery
`deliver` writes `final/<slug>_cover.jpg` (frame 0 rendered at 720×1280, JPEG q95; also `$X cover $P`), `final/<slug>_narration.txt` (one plain block) and `final/CREDITS.md` (models, HDRI, photos, music + licence, voice
model/voice, font, engine, SFX, fact sources). **Before sending the video:** `$X final-check $P` and `read_file` every `qa/final_check_sheet_*.jpg` (§14b.4, 60 frames/min = 1 frame/s). Report honestly: **agent name**, **uploaded zip size (MB)**, **final mp4 size (MB)**, **render duration**, TTS model used, music source/licence, duration, what was verified (gates + looked-at frames, including the final-check sheets) and what was not (e.g. no human listened to the audio).
