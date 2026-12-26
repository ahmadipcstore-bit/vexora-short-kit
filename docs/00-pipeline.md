# 00 · Pipeline — any content → VEXORA short (720×1280)

Paths: `VX=<kit>`, `X="python3 $VX/bin/vx.py"`, project `P=<work dir>/<slug>`. Every stage ends in a GATE.
Shell calls in Hark die after ~110 s and there is no background execution: every long step is **resumable** and takes `--budget`.

## Stage 0 — Read, then ask only what is missing (docs/01)
Read the whole input first (`$X ingest` is silent). Ask ONLY fundamental questions the content does not answer, ONE per message,
numbered options, recommended marked «(پیشنهاد من)». Typical: which angle/news item if the input has several; audience level if unclear.
Never ask for script approval, length, format, voice, music — those are decided (SKILL.md hard rules).
GATE: you can state the ONE idea, the hook and the angle.

## Stage 1 — Project + ingest + facts (docs/02)
```
$X new $P --slug <slug>
$X ingest $P <file.html | https://… | file.pdf | file.txt | ->          # main source → src/source.txt
$X ingest $P https://en.wikipedia.org/wiki/… --as extra                # each extra fetched source → src/extra_*.txt
```
Write `src/facts.md` (F-rows with verbatim quotes, R-rows for hook/rhetoric). GATE (after the script): `$X verify $P` → VERIFY OK + STYLE GATE (`META.styleId` must be one of the 99 styles in `styles/index.json` — v2.1.1 MUST; set it with the Style line in `brief.md §0`).

## Stage 2 — Script (docs/01)
`narration.js`: `window.NARR = [ … ]`, ONE sentence per item (each item becomes a visual beat), hook first, last item = CTA
(«اگه برات جالب بود لایک کن، نظرت رو کامنت کن و وِکسورا رو فالو کن!» or a variant containing the chip words لایک / کامنت / فالو).
Length: Fenrir on gemini-3.8-flash-tts read ≈2.3–2.4 words/s; `META.tempo` 1.15–1.2 + pause tightening gives ≈2.9 words/s.
So ≈200 words ≈ 70 s of voice. GATE: VERIFY OK.

## Stage 3 — Brief (docs/03, docs/04)
`brief.md`: §0 **Style line — MUST (v2.1.1)**: name · slug of ONE of the 99 styles in `styles/index.json` + why it fits this topic (mirror it in `meta.js` `META.styleId`; pick with `$X styles` → `$X style <slug>`, SKILL §6d; `verify`/`check` run the STYLE GATE), §1 **reference study** (real colours / materials / proportions per hero object, with sources), §2 world + stations +
camera journey + motivated transitions, §3 beat sheet (one row per sentence + word sub-beats + label + SFX), §4 assets/licences.

## Stage 4 — Assets
```
$X hdri  $P studio_small_09                 # CC0 studio HDRI for PBR lighting (any Poly Haven HDRI id)
$X model $P "<object>"  |  polyhaven:<id>   # CC0 model when one fits the hero object (else detailed procedural)
$X photo $P polyhaven:<hdri-id> --crop x0,y0,x1,y1 --name photo     # CC0 real photo (tonemapped HDRI crop)
$X img   $P <file> --name n --license CC0 --author … --source …    # any other image with a verified licence
$X music $P oga:<opengameart-slug>   |   $X music $P gen            # CC0 music (licence checked on the page) | procedural
$X ui    $P aug echarts rtl hljs     # OPTIONAL (v1.8): diegetic UI libs — copies ONLY what you name + inserts tags (SKILL §6c)
```
Models from `$X model` are slimmed automatically (≤1024 WebP → quantize → gltfpack -cc; 3.77 MB → 0.53 MB).

## Stage 5 — story.js (docs/03) — the main work
Build the world once, one camera track per station, `beat()` for every sentence start + word sub-beats, `VXL.add` labels, `SFX` cue sheet,
and LAST the 15-frame cover `VXC.cover({title, shot, hero, …})` (docs/05): frames 0–14 = cover, first story beat at `COVER` (0.5 s),
voice at `COVER + META.lead`. Place the camera with `VX3._cam(t)` (the cover wraps it).

## Stage 6 — Voice
```
$X tts $P            # ONE call for the whole narration (cached by hash). Chain on 429/404/400: 3.8-flash → 2.5-flash-preview
$X align $P          # resumable whisper (24-s windows, cache) → timing.js; trims a spoken style prompt / leading junk; tightens pauses; tempo
```
GATE: `ALIGN OK` (ratio ≥ .6) and no “style prompt” / leading junk left (align prints WARN + trims it; check the first words if in doubt).
`META.style` is empty by default (v1.8.2) — do not add an English style directive (Gemini TTS may read it aloud).

## Stage 7 — QA before render (docs/07)
```
$X check $P          # STYLE GATE (META.styleId in styles/index.json — v2.1.1), JS errors, CUE MISSING, COVER GATE, BEAT GATE, CAMERA GATE, LABEL GATE (whole-life clamp + anchor on screen + size, label×label / HUD / subtitle / cover / button-column overlap, busy-background WARN), SAFE ZONES, subtitle fit → CHECK OK
$X beatstills $P     # still at every beat (+0.45 s), contact sheets qa/beats_sheet_*.png → LOOK at every one
$X preview $P        # 2-fps half-res preview (resumable) + PRE-RENDER MOTION, HAZE, LOGO-ZONE gates; sheets qa/preview_sheet_*.png
$X still $P 0 0.23 0.47 0.5 0.67 1 --scale 1     # the cover (frames 0, 7, 14, 15, 20, 30) → LOOK
$X still $P 12.3 40.1 --scale 1    # full-res checks of text/labels
```
Fix → repeat. Typical fixes: label clamped (anchor off screen → move anchor / `off` / camera key), washed-out frame
(lower `envIntensity` per station, bloom threshold 1.0), object filling the frame (portrait = narrow: pull the camera back).

## Stage 8 — Mix + render
```
$X mix $P                         # voice loudnorm −16 LUFS, music ducked, SFX; voice-onset sync gate
$X chunk $P --budget 100          # repeat until FRAMES DONE (2 workers, resumable JPEG q95)
$X encode $P --budget 100         # repeat until ENCODE DONE (300-frame segments, CRF 24 slow)
$X assemble $P                    # concat + AAC 128k; format, duration and audio-offset gates
$X motion $P                      # POST-RENDER MOTION + FLICKER + HAZE + LOGO-ZONE gates on the mp4
$X frames $P 0.2 5.3 20 40 60 72  # frames from the FINAL file → qa/final_sheet.png → LOOK
$X final-check $P                 # MUST (v2.1.0): 60 frames/min = 1 frame/s of the FINAL mp4 → qa/final_check_sheet_*.jpg (≤ 20 per 5×4 sheet) → read_file EVERY sheet and look at every frame
```
Measured (phone_camera, 2-core ARM sandbox, SwiftShader): 3D frame ≈ 3–3.7 s per worker incl. MSAA ×4 + bloom + transmission;
2 workers ≈ 40–56 frames per 100-s call → 74.6 s video (2238 frames) ≈ 45 calls ≈ 75–80 min of rendering.

## Stage 9 — Deliver
**MUST before delivery (v2.1.0, SKILL §14b.4 / §16.1b):** `$X final-check $P` → `read_file` EVERY `qa/final_check_sheet_*.jpg` (≥ 60 frames per minute = 1 frame/s of the final mp4, `max(15, round(duration))` frames: no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame). `vxr.py get` runs it automatically after the final mp4 download.
`$X deliver $P` → `final/<slug>.mp4`, `final/<slug>_cover.jpg` (frame 0, q95), `final/<slug>_narration.txt`, `final/CREDITS.md`.
Send the mp4, the narration as ONE plain text block, and the credits (per `SKILL.md §16.2`, do **NOT** send `final/<slug>_cover.jpg` unless explicitly requested). Say honestly what was checked and what was not.
