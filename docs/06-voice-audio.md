# 06 · Voice, alignment, music, SFX

## Gemini TTS (hard rule 11)
- Endpoint `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, header `x-goog-api-key` (in Hark the
  gateway binds the key; outside set `GEMINI_API_KEY`). Prebuilt voice **Fenrir** (male, excitable). Male voices only.
- **ONE call for the whole narration** (`vx.py tts`), cached by md5(model|voice|text) → a re-run never spends quota.
- Chain on HTTP 429/404/400: `gemini-3.8-flash-tts` → `gemini-2.5-flash-preview-tts`. `--model gemini-3.1-flash-tts-preview` exists too.
  Free quota ≈10 requests/day/model → budget 1–2 calls per video. 401/403 = key problem (stop, tell the user).
- Style: **`META.style = ''` (empty — default since v1.8.2)**: send only the Persian narration text, no directive line.
  **Verified trap (2026-12-23, gemini-3.8-flash-tts + Fenrir):** both a long paragraph (take 1, ≈14 s read aloud) and a short
  “Say in an energetic … voice:” line (take 2, ≈7 s read aloud) were SPOKEN in English before the narration. Fenrir already delivers
  energetically on pure Persian text, so a directive is not worth the risk. If you ever set one (a short line ending with “:”),
  `align` trims the spoken junk: Whisper (`language='fa'`) often transliterates the English prompt into Persian letters, so the trim
  keys on a late first matched Persian word (`first > 0.25 s`) and cuts at the first strong onset in the pause just before it.
- Measured pace: Fenrir ≈2.3–2.4 words/s on this model. `META.tempo` (ffmpeg atempo, pitch kept) 1.18 + `maxPause` .38 s tightening
  → ≈2.9 words/s, still clear. Keep tempo ≤ 1.2.

## Alignment (`vx.py align`)
faster-whisper small (int8, CPU) over 24-s windows cut at quiet points, cached in `audio/whisper.json` → resumable inside the 110-s shell
limit (≈40 s for 97 s of Persian speech; English/garbage audio is much slower). Character-level match of the transcript to the known
sentences (difflib) → word times; then trim spoken prompt, tighten pauses, tempo, map all times, and **snap each sentence start to the
speech onset** just before it (char alignment lands late). Output `timing.js` (`VX_TIMING`: cover, lead, trim, tempo, sentences with words). v1.3: `lead` in timing.js = absolute voice start =
`META.cover` (0.5) + `META.lead` (.03); all word times include it. The first 0.5 s (cover) carries no voice and no music, only the
cover riser's tail (`VXC.cover` cues a riser that ends at 0.5 s).
GATE: ALIGN OK (ratio ≥ .6). `mix` re-checks voice onset vs first word (≤ .4 s).

## Music (hard rule 12)
- `vx.py music $P oga:<slug>`: downloads from OpenGameArt only if the page's licence field is exactly CC0 (CC-BY / OGA-BY / GPL rejected),
  records title, author, page, file URL, check time → CREDITS. Example: “Calm Ambient 2 (Synthwave 15k)” by cynicmusic, CC0.
- FreePD (former CC0 source) is offline (checked 2026-12-23).
- Fallback `vx.py music $P gen [--seed n --bpm b]`: procedural ambient pad (Am–F–C–G detuned saw/sine, FFT low-pass) + soft sub pulse
  + shaker; deterministic, no third-party rights.
- Mix: music unit-RMS × `META.music.gain_db` (−21 dB), ducked by `duck_db` (−9 dB) with 80 ms attack / 450 ms release from the voice
  envelope, 0.4 s fade-in, 1.4 s fade-out, +2.6 dB lift under the outro. Voice loudnorm −16 LUFS alone; master peak ≤ −0.6 dBFS.

## SFX
Synthesised bank (no licences): whoosh, swish, riser, boom, chime, shimmer, pop, tick, blip, zap, shutter, waves (`assets/sfx`).
Cue them on the same times as the beats (`SFX.push`); gains in `vx.py GAIN`.
