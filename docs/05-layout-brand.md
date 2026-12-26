# 05 · Layout, brand, background, end sequence

## Instagram Reels safe zones (scaled to 720×1280)
- Top ≈165 px: Reels header / camera icon → nothing important above y = 165.
- Bottom ≈225 px (y > 1055): caption, audio, profile → subtitles and progress end above 1055.
- Right column (x > ≈636, y > ≈640): like / comment / share buttons → no labels or chips there.
Constants: `SAFE` in `lib/vx_engine.js`; label box `VXL.BOX` = x 34–686, y 250–880. `check` enforces HUD ≥ 165, subtitles ≤ 1055, ≤ 2 lines.
- Brand zone (x ≈ 180–540, y 165–250): nothing of the scene passes through it (rods, cables, beams, particles, hero silhouettes) —
  `preview` / `motion` run the LOGO-ZONE gate (docs/07).
- Label text ≥ 22 px (keyword AND sub-line; the sub-line is max(22, size/2)) — `check` LABEL SIZE gate (§15b L6).

## Cover — frames 0–14 (0.0–0.5 s) (SKILL §10.0, v1.3)
The first 15 frames are the Reel's cover / thumbnail. API (`lib/vx_cover.js`), called at the END of `STORY.build()`:
```js
VXC.cover({ title: 'داخل دوربین گوشی چه خبره؟',          // 2–6 words, Vazirmatn 900, 64 px default (≥ 56), ≤ 2 lines
            sub: '…',                                     // optional, one line, 27 px
            shot: { p: [x,y,z], l: [x,y,z], fov: 30 },    // hero framing at frame 0 (hero large, centred, clear of the brand)
            push: .05, move: 1.0,                         // slow dolly-in during the cover; 1-s blend into VX3._cam after it
            hero: obj, light: { key: 1.35, rim: 1.9, env: .75, bg: .45 },   // forced visible; dramatic-light multipliers
            y: 770, size: 64, sfx: true });               // title top px; riser that ENDS at 0.5 s (mix plays its tail)
```
- Title box x 90–630, from y 770 down (≤ 2 lines + sub ≈ y 770–1000): inside the centre 720×960 (y 160–1120, the IG grid crop),
  below the brand (≥ 250), above the bottom UI (≤ 1055), left of the button column (x ≤ 636). White, 8 px dark stroke, accent glow,
  over a dark band (scrim) → high contrast on any hero.
- Frame hero objects in the upper/middle area (≈ y 260–760) so they neither cover the brand nor sit under the title.
- On the cover: logo at the top fully visible from frame 0; NO subtitles, NO progress bar (both fade in at 0.5 s); labels hidden.
- At 0.5 s the title flies up/fades out in 0.3 s while the camera blends (ease-in-out, no cut, no fade to black) from the cover
  framing into the story's track; the dramatic light eases back to the station's light over the same `move` seconds.
- Timeline: `COVER` = `META.cover` = 0.5 (MUST). First story `beat()` at `COVER`; the voice at `COVER + META.lead` (lead .03 →
  first word ≈ 0.55 s). `align` writes cover-aware timing; an older `timing.js` (no `cover` field) is shifted at load
  (shift = cover + lead − old lead), and `mix` places the voice at the page's `VOICE_AT` — no new TTS needed.
- `check` COVER GATE: cover present, title words / size / weight / lines / box inside the zones, first word 0.5–0.61 s.
- `deliver` (or `$X cover $P`) exports frame 0 → `final/<slug>_cover.jpg` (720×1280, JPEG q95) for the Instagram cover picker.

## Top brand (alive)
Emblem `lib/brand/vexora_mark_240.png` (50 px high) + «VEXORA» (Vazirmatn 900, gradient cyan→white→violet), centred at y ≈ 175–225.
Alive: SVG orbit ring rotating (dash offset), glow pulse (drop-shadow), a shine sweep every 3.2 s over emblem and name.
Logo source: `assets/brand/vexora_logo_source.webp`; `bin/brand.py` makes it transparent (colour-to-alpha against white when the
file has a white background; keeps existing alpha and removes specks/fringes otherwise) and splits emblem / full logo.

## Subtitles + progress
- Chunks of ≤ 38 characters, each shown from its first word to the next chunk; current word in `META.subHi` (#7fe9ff), spoken words white,
  coming words 82 % white. Vazirmatn 800, 31 px, 7 px dark stroke (paint-order) + shadow + bottom scrim → readable on any background.
- Progress bar 540 px, fills right→left (RTL), glowing head; fades out in the outro. Subtitles stay on top of everything, also in the outro.

## Visual style — MUST pick ONE of the 99 Opuscar styles (SKILL §6d, v2.1.1)
Every project sets `META.styleId: '<slug>'` (one of the 99 slugs in `styles/index.json`) and writes the same style + reason in the `brief.md §0`
`- Style:` line. `vx.py verify` and `vx.py check` run the **STYLE GATE** and FAIL when `styleId` is missing, empty, `default`/`none`, or not
in `styles/index.json` (`vx.py styles` lists all 99 by the 15 categories with `uses`; `vx.py style <slug>` prints its `STYLE.md`).
How the chosen style shows up in this file's layers (VEXORA rules always override — SKILL §6d.1):
- **Palette:** `META.accent[0..3]` + `META.subHi` follow the style's colour logic (neutral ground + one accent reserved for what matters);
  the VEXORA logo keeps its brand cyan/violet and Persian text contrast stays ≥ 4.5:1 (white/light ink on dark ground).
- **Background blobs:** the same 4 `META.accent` stops; strength stays ≈ .06–.08 linear (higher = lavender haze; HAZE gate).
- **Light & materials:** station key/rim/env intensity, emissive accents, bloom threshold and PBR roughness/transmission follow the
  STYLE.md colour/lighting/material notes; keep the strip-light studio for glass/metal (SKILL §6d.4).
- **Cover / brand / subtitles / outro:** unchanged — the style never recolours the VEXORA logo or replaces Vazirmatn.

## Background
Inside the 3D scene (so bloom/transmission see it): black base + 4 accent blobs (palette = `META.accent`) whose centres, radii and
strength wander on seeded smooth noise; vignette; ±1.5/255 dither against banding. Strength ≈ .06–.08 linear (ACES lifts it; higher = lavender haze).
Pick accents per topic: optics/tech = cyan + violet + sun-amber; space = violet + deep blue; medicine = teal + aqua; nature = green + gold.
The chosen Opuscar style (§6d) overrides this topic palette's logic — keep the brand colours only where §6d.1 fixes them.

## End sequence (from OUTRO0 = CTA sentence − .3 s, ≥ 3.6 s)
0–0.95 s emblem flies from the top along an arc to the centre (×3.7), the 3D world blurs and dims; 0.9 s ring burst (3 rings) +
90 seeded particles + light streak; emblem light sweep; 1.05 s «VEXORA», 1.3 s tagline, 1.5 s @vexora_ir_ pill; chips
like / comment / follow pop exactly on the narrator's words (Wd(CTA, 'لایک' …)). SFX: whoosh at fly-off, boom + shimmer at the burst.
