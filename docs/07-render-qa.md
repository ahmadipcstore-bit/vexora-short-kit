# 07 · QA, render, delivery

## Gates (all scripted)
| gate | command | passes when |
|---|---|---|
| facts | `verify` | every quote found in the fetched sources; every content sentence covered; numbers/quantity words in claims |
| page | `check` | no JS errors, no CUE MISSING |
| cover | `check` | `VXC.cover` called, `META.cover` = 0.5 (15 frames); title 2–6 words, Vazirmatn 900, ≥ 56 px, ≤ 2 lines (sub ≤ 1 line), box inside y 250–1055 ∩ 160–1120, x 34–686, not in the button column; first word 0.5–0.61 s |
| beats | `check` | each content sentence has a `beat()` within −0.35…+0.6 s of its start; no gap > 2.2 s between events (counted from 0.5 s); first story event at 0.5 s (−0.02…+0.1); no story event inside the cover |
| camera | `check` | composite camera (`VX3._cam`) moves everywhere in the content (speed ≥ 0.4 % of distance per second) |
| labels | `check` | no label pushed > 40 px by the safe box (= anchor off screen or bad offset); keyword and sub-line font ≥ 22 px (LABEL SIZE, §15b L6) |
| safe zones | `check` | HUD ≥ 165 px from top, subtitles ≤ 1055 px and ≤ 2 lines |
| motion (pre) | `preview` | in every 2-s window of the content the content area (y 250–880) changes (mean |Δ| ≥ 2.2/255 at 2 fps, half res) |
| haze (pre/post) | `preview`, `motion` | no MILKY run ≥ 0.6 s: a frame is milky when the content box (y 250–880) has luma mean > 130 AND std < 24 (0–255). Transition flashes (≤ 0.5 s) pass and are listed as blips. Calibrated on phone_camera: its only milky frames are the four dive flashes (0.2–0.4 s each) |
| logo zone (pre/post) | `preview`, `motion` | brand box x 180–540, y 165–250 minus the logo footprint x 233–469, y 168–236: share of pixels brighter than 170 and > 60 away from the zone median (flash frames with median > 170 skipped). FAIL ≥ 0.30 for ≥ 0.6 s; LOOK-AT list ≥ 0.20 for ≥ 0.6 s. Calibrated on phone_camera (longest-lasting level 0.25–0.30, its phone rim at 1.4–2.6 s). A thin rod/beam is too small to FAIL — it appears only in the LOOK-AT list, so look at those frames |
| sync | `mix` | voice onset within .4 s of the first aligned word; page total = audio total |
| format | `assemble` | 720×1280 h264 yuv420p 30/1, AAC; duration; audio not shifted by the mux |
| motion (post) | `motion` | same 2-s criterion on the final mp4 at 10 fps |
| flicker (post) | `motion` | no short run (≤ 8 frames) jumping > 40/255 away from two similar neighbours: catches black/white glitch frames (lost WebGL context, two render commands at once, an object crossing the camera's near plane) |

Scripts are necessary, not sufficient: LOOK at `qa/beats_sheet_*.png`, `qa/preview_sheet_*.png`, full-res stills of every label,
and `frames` from the final file (`qa/final_sheet.png`). Check: labels clear of the hero object and readable, nothing under the IG UI,
Persian shaping and ZWNJ right, no washed-out (white haze) or black frames, transitions read as motivated light-dives,
the cover (frames 0, 7, 14, 15, 20, 30: hero large, title readable, no subtitles/progress, smooth hand-over into the first beat),
nothing crossing the brand zone (every LOGO-ZONE LOOK-AT time), in-scene numbers/words ≥ 22 px and high-contrast (contrast is NOT scripted).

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
2. **Slim before upload, then report exact sizes — MUST.** Before zipping the project for the render server, remove temporary/intermediate raw audio files, duplicate `.glb` files (when the `.glb.js` bundle exists — the server only needs one of the two) and QA / Python caches (`qa/`, `__pycache__/`, `*.pyc`, `out/`). `vxr.py upload` already leaves out `out/`, `qa/` and `final/*.mp4`; delete the rest by hand. Then MEASURE and report — in the final report and in the live status message — the exact uploaded zip size (MB), the exact final `mp4` size (MB) and the render duration (frames/encode/assemble, from job `elapsed` or wall clock). Never guess these numbers.
3. **Anti-Laziness Gate — MUST.** NEVER skip, shorten or weaken a gate (`verify`, `script`, `look`, `check`, `preview`, `motion`) or a model optimisation (`gltfpack`/meshopt/WebP GLB slimming, `N8AO`, `VXS.*` hero assets, `VXS.explode`/`ghost`, PBR maps) for speed or convenience. NEVER write shallow or unsourced text or invented numbers. A gate that did not run and get looked at is not passed.

## Delivery
`deliver` writes `final/<slug>_cover.jpg` (frame 0 rendered at 720×1280, JPEG q95; also `$X cover $P`), `final/<slug>_narration.txt` (one plain block) and `final/CREDITS.md` (models, HDRI, photos, music + licence, voice
model/voice, font, engine, SFX, fact sources). Report honestly: **agent name**, **uploaded zip size (MB)**, **final mp4 size (MB)**, **render duration**, TTS model used, music source/licence, duration, what was verified (gates + looked-at frames) and what was not (e.g. no human listened to the audio).
