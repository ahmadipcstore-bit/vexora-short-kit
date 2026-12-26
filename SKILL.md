---
name: vexora-short
description: (v2.1.1, 2026-12-26) STRICT production spec for short (≈30 s – 3 min), standalone, cinematic semi-realistic 3D Instagram Reels for the page VEXORA (@vexora_ir_, «VEXORA | فراتر از دنیای امروز»: tech, AI, science, facts, news) from ANY input (text, URL, PDF, HTML, bare topic). 720×1280 · 30 fps · H.264 CRF 24 + AAC. Agent writes the Persian script itself (hook first), facts only from the content / fetched sources, Gemini TTS Fenrir, CC0 music ducked + SFX, living VEXORA logo, word-synced subtitles, logo-burst CTA ending. Every rule below is a MUST unless it says otherwise.
---

# VEXORA SHORT-VIDEO STUDIO — STRICT SPEC

> Version: **2.1.1** (2026-12-26) — details in `CHANGELOG.md`.
> Language of this file: **MUST** = mandatory, a video that breaks it is not delivered. **NEVER** = forbidden. **SHOULD** = default, deviate only with a written reason in `brief.md`.
> These rules are the owner's decisions (علی احمدی, 2026-12-23). An agent NEVER relaxes, "simplifies" or reinterprets them. When a rule and convenience conflict, the rule wins. When two rules conflict, the higher-numbered section loses to the lower-numbered one.

Kit root: `VX=<this folder>` (self-contained; the parts of lesson-video / world-video it needs are copied in `vendor/`; it NEVER imports a sibling toolkit).
CLI: `X="python3 $VX/bin/vx.py"`, project dir `P=<work>/<slug>`. Docs `docs/00–07` hold extra detail; this file is the binding contract.

---

## 0. Identity of the page (fixed values — copy exactly)

| item | value |
|---|---|
| Page name | **VEXORA** |
| Tagline (Persian) | «فراتر از دنیای امروز» |
| Full title | «VEXORA \| فراتر از دنیای امروز» |
| Handle | **@vexora_ir_** (lowercase, trailing underscore — NEVER drop it) |
| Spoken name | «وِکسورا» (with diacritic for TTS) |
| Subjects | technology, AI, science, facts, daily news |
| Logo | chrome "V" with orbit ring, cyan-blue → purple gradient. Source `assets/brand/vexora_logo_source.webp`; processed by `bin/brand.py` → `lib/brand/vexora_mark_240.png` (emblem) + full logo. NEVER redraw, recolour, stretch or replace the logo. |
| Brand colours | cyan #29d3ff, electric blue #3b6cff, violet #8a3dff, white #ffffff on black #000000 |
| Font | Vazirmatn (bundled in `lib/fonts/`) — Persian text NEVER in any other font |

---

## 1. Scope

1.1 **Any topic, any input**: free text, URL, PDF, HTML, or a bare topic. Ingest with `$X ingest`.
1.2 **Every video is standalone and complete**: no "part 1", no "as I said before", no reference to other videos.
1.3 **Length is free, 30 s – 180 s**, chosen by the agent from the amount of real content. Default target 45–75 s. NEVER pad to reach a length; NEVER cut a fact mid-explanation to shorten.
1.4 One video = **one idea**. If the input holds several stories, pick one (ask — §2) or make several videos.

---

## 2. Questions to the user

2.1 Read the WHOLE input before asking anything.
2.2 Ask ONLY what the content does not answer AND what changes the video fundamentally (angle, which story, contradictory sources).
2.3 **ONE question per message**, numbered options you propose from the content, your recommendation marked «(پیشنهاد من)». The user answers with a number. NEVER put two questions in one message.
2.4 NEVER ask about: script approval, length, resolution, voice, music, palette, layout, logo, ending, subtitles. Those are decided here.
2.5 If nothing is open (and the user has asked to build/start): do not ask extra questions; build, and state in one line which angle you chose.
2.6 NEVER start building files until the user has explicitly asked to start/build for the current topic (owner rule — a bare topic or brainstorming question alone is not permission to create files).

---

## 3. Facts (zero tolerance)

3.1 Every factual statement — spoken OR shown on screen (labels, chip markings, numbers on objects) — MUST come from the given content or a fetched source. NEVER from model memory.
3.2 Bare topic → fetch real sources (Wikipedia first, then official / primary pages) and ingest each: `$X ingest $P <url> --as extra`.
3.3 `src/facts.md` table, one row per claim:
```
| id | sent | claim (as narrated) | quote from source (verbatim) | source |
| F1 | 1    | …                   | … exact English/Persian text … | Image sensor |
| R1 | 0    | hook (no factual claim) | — | — |
```
- `sent` = 0-based sentence index(es). Every content sentence (all except the CTA) MUST be covered by ≥ 1 row.
- Quotes verbatim (split around citation marks like `[20]` with ` … `).
- Every digit and quantity word spoken (میلیون، درصد، نصف، دو برابر …) MUST appear in a claim cell.
- A second table "Visual-only facts" for things shown but not said (e.g. microlenses, RGGB tile) — also sourced.
3.4 **NEVER invent** numbers, specs, model names, dates, brand names, capacities (e.g. NO "256G", NO "VX-ISP 2026"). Chip/part markings use generic words only: «ISP», «MEMORY», «SoC», «SENSOR».
3.5 GATE: `$X verify $P` → `VERIFY OK` BEFORE any TTS call. TTS quota is precious; an unverified script is NEVER voiced.
3.6 Every visual must be physically true (e.g. a lens image is upside-down on the sensor; Bayer tile = R G / G B; light travels in straight lines between surfaces).

---

## 4. Script (the agent writes it; no approval round)

> Full standard (v2.0): `docs/01-questions-and-script.md` — author role, the 10 depth questions, anti-cliché rules, narration rules, calibration sample, 15-item acceptance checklist. The rules below are the binding summary; the detail lives there.

4.1 **Author role & tone (v2.0).** Write as a **technology expert who can teach, analyse engineering and tell a story** — not a caption writer and not a hyped social-media host. Persian, natural and conversational (Instagram register: «می‌شه»، «یه»، «اون»، second person «تو»). NEVER childish (kindergarten-teacher tone, obvious explanations, artificial excitement), NEVER dry academic/bookish prose. A technical term stays whenever its exact meaning matters; introduce it and explain it in context. Analogy clarifies, never replaces, the mechanism. Tone follows the subject (§4b.7).
4.2 **Sentence 1 = the hook**, audible inside the first second: a contradiction, an unexpected consequence, or a precise question tied to the real topic. NEVER a greeting, title, «سلام»، «امروز می‌خوایم…», or channel intro.
4.3 **Unit = one semantic/narrative beat, NOT a word count (v2.0 — replaces the old «8–17 words» rule).** Each `window.NARR[i]` item is exactly ONE beat `V<i>` (1:1: `NARR[i]` ↔ visual row `V<i>` in `brief.md` — never two beats in one item, never one beat split over two items). A beat does ONE narrative job (raises a question, explains a mechanism, creates a contradiction, gives evidence, concludes) and is **showable** (its own visual event — §7). Length follows the idea: short for impact; longer when a causal chain or a continuous process must not be broken. NEVER split a mechanism into unrelated fragments just to keep items short; NEVER pack several independent new ideas into one item. No fixed word limit exists.
4.4 **Minimum explanation standard (v2.0).** At least one real causal chain **«ورودی ← سازوکار ← گلوگاه یا تصمیم مهندسی ← پیامد قابل‌مشاهده»** (more when the topic supports it). Arc (a guide, not a rigid template — docs/01 §8): hook → disruption of expectation → the problem → mechanism → deeper layer → bottleneck/trade-off → turning point → payoff → closing line → CTA (last item).
4.5 CTA sentence MUST be the last array item and MUST contain the words لایک، کامنت، فالو and the spoken name. Default:
«اگه برات جالب بود لایک کن، نظرت رو کامنت کن و وِکسورا رو فالو کن!»
4.6 **Persian-only narration for TTS (v2.0).** `window.NARR` MUST NOT contain Latin script at all: write every Latin term in readable Persian letters the way it is pronounced («رولینگ شاتر»، «اچ‌دی‌آر»، «جِی‌پِگ»، «آی‌اس‌پی»); the invitation is written in Persian, NEVER the word «CTA». The Latin form MAY appear only as an on-screen label sub-line.
4.7 Diacritics on unusual words for pronunciation (بِیِر، وِکسورا). ZWNJ (نیم‌فاصله) correct everywhere (می‌شه، داده‌ها). Keep TTS punctuation light: avoid «؛» and nested parentheses; join clauses with «،»، «چون»، «ولی»، «پس».
4.8 File `narration.js`: `window.NARR = [ "…", "…" ]` — exactly one item per beat, `NARR[i]` ↔ `V<i>`, last item = CTA.
4.9 **Length & the ≈2.9 figure (v2.0).** Duration comes from the story's capacity and the steps the explanation needs — never from a word quota. The script gate's `words / 2.9` (after tempo, §11.6) is only a rough estimate, NOT a design target. If the topic does not fit, narrow the angle instead of deleting needed logic; if a detail is only attractive and does not serve the central claim, cut it.
4.10 NEVER ask the user to approve the script. Deliver the narration text with the video (§13).
4.11 **No clichés, no filler (v2.0).** Banned-as-explanation phrases and hype adjectives are listed in §4b.9; every claim must carry information (docs/01 §12).

---

## 4b. Scenario engine — an engaging story for ANY topic (MUST; v1.4, aligned with docs/01 v2.0)

Do this after the sources are ingested and BEFORE `narration.js`. Record it in `brief.md` «Scenario» (template `templates/brief.md`). No approval round (§4.10). The full standard — writer role, depth questions, anti-cliché rules, visual-direction grammar, calibration sample and the 15-item acceptance checklist — is `docs/01-questions-and-script.md`.

**4b.0 Depth pass — the 10 questions (v2.0; docs/01 §5).** Before the final text the writer MUST be able to answer, for this topic: (1) what exact problem does it solve? (2) what is the system's input and output? (3) which stages happen inside? (4) why is each stage needed? (5) which physical force, algorithm, protocol or engineering mechanism makes it possible? (6) where is the main bottleneck? (7) what trade-off answers that limit? (8) what does failure or a boundary condition change? (9) which common belief is incomplete or wrong? (10) which everyday experience does the viewer see differently afterwards? Not all of them go in the video; the writer must know the answers. Minimum: one real chain «ورودی ← سازوکار ← گلوگاه یا تصمیم مهندسی ← پیامد قابل‌مشاهده». NEVER replace a mechanism with «هوشمندانه پردازش می‌کند»، «با الگوریتم پیشرفته»، «اطلاعات را تحلیل می‌کند» unless the exact processing is stated right after. Keep stages in their true order (parallel is not sequential), correlation is not cause, and keep measurement / processing / decision / display apart (docs/01 §15).

**4b.1 Find the core.** List 5–8 sourced facts that would surprise a normal viewer. Pick ONE as the spine; everything that does not serve it is cut. State in `brief.md`: central claim, central question, the story's promise, the bottleneck, the turning point and the payoff (docs/01 §6).
**4b.2 Three hooks, then pick.** Write H1–H3 with three DIFFERENT patterns — preferably one contradiction, one consequence and one question — and keep the one that is most specific, shortest, most tied to the story and fully paid off by the video (other patterns):
- Contradiction: «X رو هر روز می‌بینی، ولی برعکسِ چیزی که فکر می‌کنی کار می‌کنه.»
- Stakes on the viewer: «همین الان تو گوشیت یه … داره …»
- Impossible-sounding number or scale (sourced).
- Open question with a concrete image: «چرا … وقتی …؟»
- Start in the middle of the action: «این شن چند ماه دیگه مغز یه گوشیه.» (only if sourced)
A hook that claims anything is a fact needs an F-row (§3). NEVER promise what the video does not deliver. NEVER exaggeration, fear without cause, clickbait or generic questions («تا حالا فکر کردی تکنولوژی چقدر پیشرفت کرده؟»). Hook test: hearing only the first line, is there a concrete reason to keep listening — and does the video really pay that promise off?
**4b.3 Choose the story shape by topic type:**

| topic type | shape (in order) |
|---|---|
| how something works | hook → follow ONE thing on its journey → each stage changes it → payoff |
| why / mystery | strange effect → obvious answer → why it is wrong → real cause → payoff |
| news | what happened → the part people miss → why it matters to the viewer → what is still unknown |
| comparison / ranking | the question → from weakest to best, one deciding difference each → the best last → for whom |
| history / invention | the moment it almost failed or began → 3 turning points → where you meet it today |
| science or nature fact | familiar scale → step down or up the scales → the astonishing level → back to the viewer |
| myth vs truth | the belief → a test → what really happens → what to do instead |
| person / company | one decisive choice → consequence → next choice → today |
| abstract idea (economy, AI, psychology …) | ONE concrete person or object in a situation → the idea acts on it → zoom out to the rule |

**4b.4 Retention & rhythm.** Sentence 1 or 2 opens a question that is answered only near the end. Every beat answers something and raises the next («ولی…»، «واسه همین…»، «اما یه مشکل هست»); if two beats can swap places, the chain is broken. A turn or new surprise every ≈ 15 s; the payoff line calls back to the hook's image. Each beat does ONE narrative job (raises a question, explains, creates a contradiction, gives evidence, concludes). After a dense technical stretch give a concrete image, comparison or consequence so the viewer has room to process, and NEVER repeat a point in different words to fill time. Sentence length follows the concept — no fixed word count (§4.3).
**4b.5 Visual translation (one row per narration item): `| V<i> | object the viewer sees | what it DOES | state change (A → B) |`.** ONE row per narration item: `V<i>` ↔ `NARR[i]` (1:1). The action must be a visible verb (opens, splits, travels, fills, breaks, lights up, morphs), AND state change MUST show what transforms from state A to state B (never just a spinning object). Every shot does at least one explanatory job: reveals hidden structure, links input → output, connects cause → consequence, shows a difference, makes scale readable, exposes a limitation/failure, corrects a misconception, or makes an invisible internal stage visible. A narration item with no visible action or state change is rewritten, not decorated with a label; shots that only spin a model, add decorative lights or repeat the narration on screen are cut. Pick the visual language from the topic (cutaway, simulation, chart, timeline, comparison, data map, macro, interior view, test, reconstruction) — no fixed «3D model + arrow + label» template. On-screen text stays short and complementary. Sound off, the pictures alone must tell what happens (`mute test`, docs/01 §21).
**4b.6 Nothing is "unshowable" — strict Anti-Toy Asset Hierarchy (v1.7).** Take the first that fits:
1. Real verified **GLB/glTF 3D model** (`vx.py model`, with embedded PBR maps / skeletal animation via `AnimationMixer` when available), OR an approved hero asset (`VXS.*` for phone/chip/wafer/crystalPuller/lens).
2. **Real-world photographic / 2.5D editorial plate** (`vx.py photo` / `img` with verified licence) mounted on layered depth planes with parallax camera move, rim light, and subtle HUD/shader overlay.
3. **Cinematic abstract / macro representation** (cross-section shaders, Fresnel/hologram silhouettes, volumetric light shafts, particle/flow fields, `VXD.*`, or `lib/procedural/{globe,molecules,space,dataviz}` with **toon outlines OFF** and real PBR/emissive materials).
4. Custom procedural 3D **ONLY for engineered/geometric hardware** (slabs, machined housings, lenses, boards, cables) built with bevels/lathe + ≥ 3 PBR material zones + normal/roughness maps.
**FORBIDDEN FOR HERO SHOTS:** `lib/procedural/figure.js`, `lib/procedural/animals.js`, toon outlines, and building humans, hands, faces, organs, animals, or complex vehicles out of raw `Sphere`/`Cylinder`/`Box` primitives. If no realistic GLB exists, pivot to a dramatic silhouette, glass/hologram bust, macro detail, or 2.5D photo plate — NEVER a toy stick-figure.
**4b.7 Tone follows the subject.** Accidents, illness, death, war: calm, factual, no hype words, no playful SFX, no shock hook.
**4b.8 SCENARIO GATE (v1.6; v2.0 adds the checklist): locked checkpoints + `$X script $P` → SCRIPT OK.** Do NOT rush from facts to `story.js` in one burst; stop at (1) Concept (`so-what` + `spine` + 3 hooks), (2) Mute Test (`V0..Vn` with `A → B` state change), (3) Visual frame (`qa/look_sheet.jpg`). Replace vague 1–5 self-scores with binary evidence in `brief.md` (`evidence check`: ≥ 3 hero details, exact ~15 s turn, zero decoration-only shots) AND a separate strict-editor critic pass (`critic flaws`: list ≥ 3 real weaknesses and how each was fixed) before TTS. The scenario is ready for production only when all **15 items of the acceptance checklist** pass (`docs/01 §27`); conflict priority: accuracy → viewer understanding & causal chain → narrative coherence & payoff → directing → rhythm → brevity (`docs/01 §28`).
**4b.9 Anti-cliché & information value (v2.0; docs/01 §11–13).** These phrases are NOT information and NEVER replace the explanation: «همه‌چیز با سرعت باورنکردنی اتفاق می‌افته»، «اینجاست که جادو اتفاق می‌افته»، «اما ماجرا به همین‌جا ختم نمی‌شه»، «این فناوری دنیا رو متحول کرده»، «پشت این اتفاق یک الگوریتم پیچیده وجود داره»، «همه‌چیز به شکلی هوشمندانه پردازش می‌شه»، «فکرش رو بکن!»، «شاید باورت نشه اما…»، «این فقط نوک کوه یخه»، «و این دقیقاً چیزیه که اون رو خاص می‌کنه» — allowed only when a concrete fact, evidence or real change follows. Every sentence must add information (new fact, clearer mechanism, causal link, fixed misconception, changed expectation, or needed for the next shot) or be cut. Surprise comes from the technical fact itself: «عجیب»، «خفن»، «انقلابی»، «فوق‌العاده»، «باورنکردنی» NEVER replace detail — instead show which step was removed or parallelised, which decision the system makes, or the real limit of a part.

## 5. Output format (fixed)

| property | value |
|---|---|
| Resolution | **720 × 1280** portrait (9:16) |
| Frame rate | 30 fps constant |
| Video | H.264, yuv420p, CRF 24, preset slow |
| Audio | AAC 128 kbps, 48 kHz stereo |
| Container | .mp4, faststart |
| Render time | **no cap — quality over speed** |

---

## 6. Visual style (semi-realistic continuous 3D)

6.1 **One continuous 3D world, one camera journey.** Stations (scales) joined by MOTIVATED transitions: light-dive into a lens, dive into a die, ride a data stream, pull-back. NEVER hard cuts between unrelated scenes, NEVER slides.
6.2 **NEVER**: cards, bullet lists, text slides, flat infographics, PowerPoint look, stock "explainer" icons.
6.3 **NEVER the grey technical-drawing look.** NEVER plain grey untextured primitives. (Owner rejected it.)
6.4 **Real colours and materials** for every object — PBR `MeshPhysicalMaterial` (metalness, roughness, clearcoat, transmission, iridescence). Use the presets `VX3.mat.*` (docs/04): aluminium, titanium, steel, gold, copper, frostedGlass, blackGlass, glass, lensGlass, siliconDie, ceramic, pcb, epoxy, polyimide, mlcc, dye, emissive.
6.5 **Mandatory reference study + Model Sheet** in `brief.md §1` BEFORE modelling (v1.8.1): for each hero object its real colours (hex), materials + PBR values, proportions, telltale details, source — **plus a Model Sheet**: orthographic views / refs (front/side/top drawing or 3 refs), a parts list with real dimensions (mm) and the total `parts count`, `notShown` parts with the reason they are hidden, `photos` used for colour / material / marking ONLY (never the shape source when an orthographic view exists), and **no placeholders** (every listed part is modelled or in `notShown`; no placeholder boxes/cylinders, no guessed sizes). Before a hero is accepted render a **4-view turnaround + close-up** (`qa/turnaround.jpg`, each view posed with `VXS.frame`) and pass the **crop test** (still recognizable at 10 % of frame — 72×128 px — AND in close-up). No study or no Model Sheet → no modelling; no turnaround + crop test → no LOOK pass.
6.6 Assets & Surface Realism (v1.7): prefer real **CC0/CC-BY** GLB models, PBR texture sets (`diffuse` + `normal` + `roughness`), and HDRIs (Poly Haven, NASA, Khronos Sample Assets, Sketchfab/Poly Pizza when keys are set). Licence MUST be verified and recorded (CREDITS). **NEVER** ship large surfaces with a flat single-color `MeshStandardMaterial`: every hero surface needs real PBR maps (or high-res canvas albedo + roughness/bump noise), bevels/chamfers, seams/lips, markings, instanced micro-detail, and contact shadows. **NEVER** approximate organics (humans, hands, animals, organs) with spheres + cylinders.
6.7 Lighting: HDRI studio environment + warm key + two coloured rim lights, ACES tone mapping, sRGB, PCF soft shadows, contact shadows. Per-station `environmentIntensity` 0.3–0.85 so glass/metal never wash out to white. For contact/crevice realism switch on N8AO ambient occlusion: `VX3.world({..., ao: true})` (v1.8; live control `X.setAO({aoRadius,intensity,quality,halfRes})` — docs/03).
6.8 Bloom ONLY on emissive > 1 (threshold 1.0). Strong bloom + bright environment = milky haze → NOT allowed. Every close-up MUST have readable contrast (no milky/white veil).
6.9 Portrait is narrow: visible width ≈ 0.36 × camera distance at fov 36. Hero objects MUST fit with margin; pull the camera back.
6.10 One station visible at a time (`group.visible`) for render speed; station jumps hidden behind `VX.flash` at a dive.
6.11 Hero surfaces that carry meaning (a photo on a tile, a display) MUST face the camera when narrated — never show the back side.

---

## 6b. Art direction — premium product-film look (MUST; added v1.4)

Output stays **720×1280**. Quality comes from light, models, framing and restraint, not from more objects or effects.

**6b.1 Setup, in this order, in every `story.js`:** `VX3.world()` → `VXS.studio(X,{accent})` → `VXS.floor(X,{y})` → build objects → `VXS.finish(X)`. `VXS.studio` replaces the flat room environment with softboxes, so do not raise key or rim lights afterwards to "brighten"; turn the object toward a softbox.
**6b.2 Hero assets first.** Phone, chip, wafer, crystal puller and lens MUST start from `VXS.phone/chip/wafer/crystalPuller/lens` (add details on top; NEVER rebuild them from boxes and cylinders). A new hero object is built to the same bar: bevelled or lathe-turned silhouette, ≥ 3 material zones, micro detail (roughness map, markings, small parts). A reusable one SHOULD be added to `lib/vx_studio.js`.
**6b.3 Framing:** hero poses come from `VXS.frame(obj,{dir,fov,rect})`, never from guessed camera coordinates. Default fov 30. No subject, sign or label may be cut by the frame edge unless it is a deliberate macro close-up of one detail. Frame a named part with `VXS.frame(part, …)` on the named child/mesh. **Reveal = explode or ghost + camera move (v1.8.1):** separate an assembly with `VXS.explode(group, p)` or keep the named part solid and turn the rest into a translucent shell with `VXS.ghost(group, keep, v)` — always with a camera move (§6b.5).
**6b.4 One subject per shot.** At most **2** text labels on screen at once (this overrides label-per-fact habits; the narration and subtitles carry the rest). NEVER a stacked column of chips or a price box plus three badges: that is a card.
**6b.5 Camera & Motion Grammar (v1.7):** NEVER use flat linear slides or lifeless constant-speed rotations. Every major beat uses **purposeful easing** (anticipation → fast ease-out action → subtle overshoot/settle) plus **secondary motion** (drifting dust/atmosphere, subtle light sweep, trailing particles, breathing glow, micro camera inertia). Vary shot sizes deliberately across beats (**establishing → medium → macro → reveal**) with motivated camera moves (orbit reveal, push-in, whip/dive transition, rack focus with `VXS.dof`). The 2 s motion law (§7.3) is met by meaningful camera, light, or object action — NEVER random hops or filler flashes.

**Close-when-named (v1.8.1):** whenever the narration names a part or component, within **0.5 s** of that word (`S(i)+0.5`) the camera MUST be framing that part so it fills **30–60 % of frame height** — `VXS.frame(part, …)` or `VXM.orbit(…)` + `VXS.dof()` rack focus — and a `VXL.add` anchor is on that part. Never leave a named part as a small detail in a wide shot.
**Shot hierarchy (v1.8.1):** every station sequence runs `establish (fov 28–35) → approach → macro (fov 18–24) → reveal → pull-back`; **no two consecutive stations share the same angle/distance** (azimuth/elevation or distance MUST change — log the numbers in the Camera Log, `brief.md §2`).
**Reveal = explode or ghost + camera move (v1.8.1):** separate an assembly with `VXS.explode(group, p)` or keep the named part solid and turn the rest into a translucent shell with `VXS.ghost(group, keep, v)` — ALWAYS together with a camera move, never a static shot.

**Motion budget — one spring per film (v1.8.1):**
- **Enter:** `0.40 s (12 f)` with `outQuart`/`outExpo` — 60–72 % of the travel lands in the first 4–5 frames, then the settle tail.
- **Exit:** `0.43 s (13 f)`, accelerating out with `inExpo`/`inCubic`.
- **Opacity only assists:** `0.12 → 1` over 4–6 f — NEVER a pure fade-in; something always moves.
- **Stagger:** sibling staggers irregular `1–3 f`; word entrances `2–5 f` (no uniform staircase).
- **Max 1 visible spring/overshoot (`VXM.springAt` / `outBack` / `outElastic`) in the entire film** — reserve it for the payoff moment; every other move settles without overshoot (`outQuart` / `outExpo` / `weighted`).
- **Spend scale once:** scale up to the peak once and end smaller than the peak (no re-inflating on every beat).
**6b.6 Depth:** dark uncluttered background, one accent per topic, floor or environment that gives scale. Macro shots SHOULD use `VXS.dof`.
**6b.7 Numbers:** a number on screen is ALWAYS its final sourced value. NEVER count-up or scramble digits (intermediate values are invented facts, §3.1); animate opacity or position instead.
**6b.8 LOOK GATE before full render (v1.6):** `$X look $P`, then open `qa/look_sheet.jpg` as a separate strict critic and record ≥ 3 concrete defects across material truth, lighting/form, single clear subject, framing/clipping, and product-film feel in `brief.md` (with how each was fixed), then re-run. The number check alone is not a pass.
**6b.9 Render:** frames are supersampled (`META.ss`, default 1.5) and downscaled to 720×1280. Expect about 1.5–2× the render time of §15b L8; tell the user. `META.ss: 1` only for drafts.

## 6c. Diegetic UI, panels & data screens — opt-in libraries (v1.8; MUST-read before adding any UI)

Four ready-made libraries are bundled **offline** in `lib/vendor/ui/` and are **opt-in per project** (so zips stay slim):
`$X ui $P aug echarts rtl hljs` copies ONLY what you name into `$P/lib/vendor/ui/`, copies `lib/vx_panels.css` + `lib/vx_ui.js` and inserts
their `<link>/<script>` tags in `index.html` (idempotent; `all` = aug + echarts + rtl + hljs; `tabler` = LTR Tabler, `rtl` = Tabler RTL — pick one).
`vx.py new` never copies `lib/vendor/ui/`, so a project that does not call `$X ui` stays small. NEVER hand-link a library the video does not use.

**Rule (does NOT override §6.2):** UI is DIEGETIC — a screen the presented device would really show, or a floating telemetry/HUD callout anchored to
the 3D world. It NEVER replaces the 3D hero and NEVER becomes a full-frame card/bullet slide. Keep UI inside the content box (x 34–686, y 250–880),
≤ ~1/3 of the frame per shot, clear of the brand (y 165–250), the subtitles (y > ~1000) and the right button column. Every number on a panel MUST be
sourced (§3) and is ALWAYS its final value (§6b.7 — no count-up).

| lib | files | exact capabilities | use it for | do NOT use it for |
|---|---|---|---|---|
| **augmented-ui** 2.0 (BSD-2-Clause) | `augmented-ui.min.css` (167 KB, pure CSS) | per-corner shapes (`tl-clip`, `br-clip`, `tl-round`, `br-scoop`, `tl-step` …) + `both` (border + inlay) via `data-augmented-ui="tl-clip br-clip both"`; CSS vars `--aug-tl/-br` (cut size), `--aug-border-all`, `--aug-border-bg` (gradient border), `--aug-inlay-all/-bg` | Cyber / sci-fi HUD callouts, telemetry chips, AI or spec cards floating beside a hero object | Phone/laptop screen content (use Tabler), charts (ECharts), stacks of cards that read as a slide |
| **ECharts** 6.1 (Apache-2.0) | `echarts.min.js` (1.1 MB → `window.echarts`) | bar / line / area / pie / scatter / radar / gauge / heatmap / candlestick / graph / tree / treemap / sunburst / sankey / funnel / boxplot / parallel; canvas or SVG renderer; rich labels & legends; `setOption` | benchmark & stat comparison bars, spec radar, speed/gauge dials, heatmaps, trend lines — on a HUD callout or inside a device screen | invented or unsourced data; count-up numbers; more than one chart per shot |
| **Tabler** 1.8.6 (MIT) | `tabler.min.css` (775 KB, LTR) or `tabler.rtl.min.css` (775 KB, RTL) | full dark dashboard CSS (cards, tables, badges, buttons, forms, layout utilities) + VEXORA presets in `lib/vx_panels.css` | realistic app / admin / analytics screens inside a phone or laptop mockup (`VXS.phone` screen or a `.vx-screen` frame), Persian RTL dashboards | floating sci-fi HUD frames (augmented-ui), bullet-list slides |
| **highlight.js** 11.13 (BSD-3-Clause) | `highlight.min.js` (138 KB, ~190 languages) + `github-dark.min.css` (1.3 KB) | `hljs.highlight(text, {language})` → HTML spans (auto-detect with `highlightAuto`), dark theme | code, AI/API, config and terminal/server scenes on screen or inside a device mockup (`VXU.code`) | listings longer than 8–10 lines; fake product code |

**Determinism (mandatory):** CSS animations/transitions are globally disabled in the template (`animation:none!important`). NEVER add keyframes or
transition — every state change is a pure function of `t` in `VX.on(10, …)`: 
- **ECharts:** `const ch = VXU.chart(host, t => VXU.grow(baseOption, p), {width, height}); ch.hook(10);` — `VXU.chart` forces `animation:false`, registers
  `VX.on(prio)` and calls `setOption` only when `t` changes; `p = VXM.ease.outCubic(cl((t - t0) / 1.2))` grows bars/points 0 → final and `VXU.grow`
  rewrites default data labels to the FINAL value (no count-up). The host `<div>` needs explicit pixel `width`/`height`.
- **highlight.js:** `const code = VXU.code(host, text, {lang:'python', title:'sensor.py', term:true}); … VX.on(10, t => code.reveal(t, t0, 1.2));` —
  terminal bar + line numbers + line-by-line reveal (`code.show(n)` exact, `VXU.caret(node, t)` for a typing block).
- **DOM panels:** build once with `VXU.card/stat/table/badge/screen` or `VXU.aug(el, 'tl-clip br-clip both', {'border-bg': 'linear-gradient(…)'})`, append to
  `VX.el.lbl` (labels layer) or a `#stage` child, position inline; reveal with `VXU.fade(el, t, t0, t1, {out: t2})`; widen bars with `el.style.width = (p*100)+'%'`.
- **Screens:** `.vx-screen` is a dark RTL device frame — `const s = VXU.screen({w: 300, h: 560, kind: 'laptop', status: ['۹:۴۱', 'VEXORA']}); s.userData.body.appendChild(…)`;
  place it over a dimmed/dark area or a matte device silhouette, never over the brand or subtitles.

Gates are unchanged: `look`, `check`, `preview`, `motion` MUST pass with the panels in place. If a panel hides the hero, trips HAZE (flat dark/bright
blob), or covers a label, shrink/move it — or let the 3D object carry the moment instead.

## 6d · 99 Visual Styles (Opuscar) — MUST pick one for every video (v1.9; MUST since v2.1.1)

The kit bundles **99 film-style specifications** from *Lemo-Opuscar by Lemomo (LemoLab)* (CC BY-NC 4.0, `styles/NOTICE.md`):
`styles/<slug>/STYLE.md` (11 fixed parts: essence, materials & rendering, colour logic, type, motion quality, camera grammar, sound palette,
native moves, pitfalls, engine, variation space) + the 15-category index `styles/README.md` + machine index `styles/index.json`.
No demo video, code, font or audio is bundled (text only, ≈ 1.5 MB).

**CLI (no project needed):**
`$X styles` → all 99 grouped by the 15 categories, each with its `uses` tags · `$X styles <keyword>` → search slug / English / Chinese / aka / uses (`--category "3D & Miniature"`) ·
`$X styles --json` → metadata · `$X style <slug|name>` → prints the full `STYLE.md` (add `--path` for the file path only).
Examples: `python3 bin/vx.py styles glass` → `python3 bin/vx.py style glass-product`.

**6d.0 MUST — no default look (v2.1.1, owner decision 2026-12-26).** Every video MUST pick **ONE style** from `styles/index.json` that fits
its topic (use the category fit table in 6d.2 and the `uses` tags from `$X styles`), read its `STYLE.md`, **apply its colour palette /
lighting / materials / feel in the scene** (keeping Persian RTL readability and the VEXORA brand rules of §6.1–§6b/§8/§10), record
`- Style: <Name> · <slug> — <why it fits the topic>` in `brief.md §0`, and set **`META.styleId: '<slug>'`** in `meta.js`.
`$X verify` and `$X check` both run the **STYLE GATE** and FAIL when `styleId` is missing, empty, `default`/`none`, or not a slug in
`styles/index.json` — old projects without `styleId` fail until one is chosen. Shipping the template's default accent/light with no chosen
style is a gate failure and laziness (§14b.3), not a style choice.

**6d.1 Precedence — VEXORA ALWAYS WINS.** A `STYLE.md` is a **visual/art-direction vocabulary**, never a new production contract. This subsection is subordinate to `§1–§6c` **and** to `§7–§19` (including the gates); where a `STYLE.md` conflicts, this file wins:
720×1280 portrait · 30 fps · H.264/AAC (`§5`); one continuous 3D world and one camera journey (`§6.1`); no cards, slides, bullet lists or flat
infographics (`§6.2`); no grey technical-drawing primitives (`§6.3`); Vazirmatn RTL for every Persian word (`§0`, `§8.4`); the 15-frame cover
(`META.cover = 0.5`), top brand and logo-burst CTA outro (`§10`); safe zones and right-hand button column (`§8`); Fenrir pure-Persian TTS with
`META.style = ''` (`§11`); CC0/procedural music and the synthesised SFX bank (`§12`); every `vx.py` gate and the remote render path (`§13–§15`).
Ignore any `STYLE.md` rule about 24/60 fps, 16:9/1920×1080, its own subtitle plate, its own title card/end card, its own fonts for Persian,
its own logo, its demo layout, its `demo/` files or its `core/` tools. **Only `vx.py` gates decide pass/fail.**

**6d.2 The 15 categories (and how they fit VEXORA)**

| category | n | fit / best use in a VEXORA short |
|---|---|---|
| 3D & Miniature | 8 | **Strong** — PBR/3D look: `glass-product`, `brick-toy`, `paper-popup`, `tilt-shift`, `lowpoly-island`, `memphis-diorama`, `isometric-picture-book`, `crayon-world` |
| Light & Lines | 5 | **Strong** — `circuit-board`, `firefly-pointillism`, `flow-field`, `oscilloscope-math`, `neon-tubes` (emissive/glow accents) |
| Instruments & Evidence | 8 | **Strong** — `satellite-briefing`, `briefing-board`, `lidar-survey`, `microscope`, `archive-lighttable`, `security-xray`, `dark-documentary`, `thermal-camera` |
| Line Diagrams | 8 | **Strong** — `teardown`, `iso-infographic`, `hardcore-info`, `precise-mechanism`, `instruction-manual`, `pen-plotter`, `assembly-line-diagram`, `blueprint` |
| Data & Maps | 6 | **Strong** — `dataviz`, `white-model`, `data-physical`, `transit-map`, `map-explainer`, `pip-simulation` |
| Screens & Interfaces | 6 | **Good** — `dark-keynote`, `hologram-hud`, `desktop-flythrough`, `spreadsheet`, `one-bit-dither`, `living-screencast` (diegetic UI/HUD, `§6c`) |
| Graphic & Type | 8 | **Good as accent** — `swiss-motion`, `spy-titles`, `art-deco`, `pictogram-motion`, `bauhaus-shapes`, `flat-space-explainer`, `silhouette-rhythm`, `text-flash-cuts ✦` |
| Film & Tape | 5 | **Good as treatment** — `ascii-crt`, `silent-film`, `backrooms`, `scratch-film`, `double-exposure` (post/grade only; keep 30 fps) |
| Print & Printmaking | 8 | **Good as palette/material** — `halftone-dossier`, `risograph`, `engraving`, `woodcut`, `silkscreen-poster`, `printed-long-take`, `pop-art`, `vintage-collage` |
| Painting & Illustration | 5 | **Selective** — `watercolor`, `impasto`, `urban-sketch`, `colored-pencil`, `crayon-book` (texture/stroke feel on 2.5D plates) |
| Traditional Crafts | 7 | **Selective** — `ink-wash`, `stained-glass`, `paper-lantern`, `papercut-red`, `shadow-puppet`, `ukiyoe`, `gilded-illumination` |
| Cartoons | 6 | **Selective** — `cel-anime-80s`, `scifi-toon`, `rubber-hose`, `midcentury-toon`, `manga-panels ✦`, `comic-history ✦` (never toon-ify a hero, `§4b.6`) |
| Games | 4 | **Selective** — `pixel-rpg`, `hd-2d`, `microgame`, `game-show` (HUD/pacing only) |
| Edit & Documentary | 8 | **Selective** — `caption-news`, `newsreel`, `countdown`, `city-symphony`, `visual-investigation`, `kino-montage`, `telestrator`, `news-package` (structure/pacing; not full-frame cards) |
| Sketch & Board | 7 | **Flavour only** — `whiteboard`, `chalkboard`, `sketchnote`, `stick-explainer`, `ipad-sketch`, `marker-paper`, `one-line`: flat 2D conflicts with `§6.1–6.3`; borrow only palette/line/label feel for diegetic elements |

✦ = needs an image generator the kit does not bundle (`comic-history`, `text-flash-cuts`, `manga-panels`) — skip unless the owner supplies images.
Any style that would force a flat page, card, slide, bullet list or text-only screen is **not usable as-is**; use its colour/material/motion/sound logic inside the
continuous 3D world, or pick a stronger-fit style. Never mix more than one primary style (one accent style at most).

**6d.3 How to use one in a project (no approval round)**
1. **Pick** 1 primary style that fits the topic (`$X styles` → category + `uses`; `$X styles <keyword>` → `$X style <slug>`); **set `META.styleId: '<slug>'` in `meta.js`** and record `- Style: <Name> · <slug> — <why it fits this topic>` in `brief.md §0` (mirrors `styleId`; STYLE GATE v2.1.1) and the credit in `CREDITS.md`. This is mandatory for every video.
2. Read `STYLE.md §1–§9`; skip §10 Engine (paths/APIs belong to the upstream library) and its demo references. Keep the topic, story and facts VEXORA's (`§3–§4b`).
3. Translate its **colour logic, material/lighting notes, motion quality, camera grammar, sound palette and native moves** into `§6b`/`§6c` + `story.js` **and into the topic palette/light** — set `META.accent`/`subHi` and the stations' lights/materials so the chosen style is visibly the look of the video (not just metadata); keep all VEXORA setup (`VXS.studio/floor/finish`, `VXS.frame`, `VX3.world`) and gates.
4. Do **not** copy any demo's story, shot list, layout, character, logo, typeface or music (`§17`; style refs teach grammar only). Credit in `CREDITS.md`: «Style reference: Lemo-Opuscar by Lemomo (LemoLab) — <slug> (CC BY-NC 4.0)».

**6d.4 Compatible techniques worth carrying into every VEXORA short (distilled from the 99 styles)**
- **Colour logic:** neutral ground + **one accent reserved for what matters** (hero part, key number, payoff); two accent-coloured things = one is wrong. A problem colour may exist only while the problem exists. Order values: ground darkest → product mid → labels lightest; text contrast follows the ground (ink on light / white on dark, never colour on colour).
- **Materials / light:** for glass & metal a strip-light studio reads cleaner than a cluttered HDRI (emissive strips behind/beside, a soft top box, accent card — `VXS.studio` already does this); **anything inside transmissive glass must be opaque**; frosted glass needs something bright behind or inside it; dispersion/rainbow only on thick glass edges or caustics, never as a surface/type gradient; keep bloom for emissives only (`§6.8`).
- **Motion:** camera curves smooth and monotone; never a locked-off shot. For pixel/cel/stop-motion flavour you may *step prop animation* on twos, but **camera and light stay smooth every frame** (30 fps output unchanged). UI/precision styles snap to a grid; everything still lands on a beat (`§7`). One **signature shot** per film (a oner, a scale reveal, a transition made from the medium).
- **Camera grammar:** every shot needs a reason; use ≥ 4 different moves and real framing changes (VEXORA's shot hierarchy already requires this); at key moments the subject fills ≥ ⅓ of frame height (close-when-named demands 30–60 % for named parts). 2.5D depth formula `s = 1/(1/zoom − z)`; any effect that follows a subject goes through the **one world→screen function** (never hand-typed screen coordinates).
- **Sound:** every visible action has a sound; three layers — ambience, foley, music; at least **two real silences** before the turn/payoff, and the first sound after silence is the important one; use sound as a transition (J-cut: next sound early; L-cut: last sound over the cut). Map the style's palette onto the **12-file VEXORA SFX bank** (`whoosh, swish, riser, boom, chime, shimmer, pop, tick, blip, zap, shutter, waves`) + CC0/procedural music — never import third-party samples.
- **Reading time:** a label/title that stays on screen should hold ≥ `max(1.8 s, speech + 0.6 s)` (subtitles stay governed by `§8.4` + alignment); never let a label scroll out before it is read; on a busy texture give it a dark backing (`§8.3`).
- **Cost control:** keep `META.ss` supersampling (`§6b.9`); subtle grain belongs to post/finish, not per-frame canvas noise; hide stations you are not showing (`§6.10`).
- **Pitfalls to check in `look`/`motion`:** subject too small or pushed to the frame edge; too dark or colour-on-colour; subtitles covering the subject; a timed effect that stops tracking after the camera moves; over-magnified weak imagery; blank/glitch frames.

**6d.5 Not adopted from `STYLE.md` (always VEXORA's):** frame rate/resolution/duration, 16:9, own subtitle/caption system, own title & end cards, own logo/watermark,
languages on screen (Persian RTL + optional short Latin sub-line only), fonts for Persian (Vazirmatn only), voice/TTS, music sources, `core/` tools, demo files.
If a style rule cannot be honoured without breaking `§5`, `§6.1–§6.3`, `§8`, `§10–§12` or a gate, drop that rule and keep the rest.

## 7. No dead time (motion law)


7.1 **Every narration sentence starts its own visual event**: `beat(i, label, t)` at `S(i)` (allowed window −0.35 … +0.6 s).
7.2 Sub-beats on key spoken words (`Wd(i,'word')`) — something appears, moves, lights up, transforms.
7.3 **Max 2.0 s without a meaningful visual change** anywhere in the content (gate fails at 2.2 s).
7.4 The camera is ALWAYS moving (track + built-in hand-held drift). Speed ≥ 0.4 % of distance per second. NEVER a frozen camera.
7.5 Frames 0–14 (0.0–0.5 s) are the COVER (§10.0). The story's first visual event is at 0.5 s; the first word starts at 0.5–0.6 s.
7.6 Scenes are keyed to SENTENCE STARTS from alignment, not only to keywords (the earlier world-video demo failed: up to 10 s blank while waiting for a keyword).
7.7 Gates: `check` (BEAT GATE, CAMERA GATE), `preview` (pre-render motion gate), `motion` (post-render motion + flicker gate). All MUST pass.

---

## 8. Screen layout (720 × 1280, Instagram-safe)

```
y 0 ─────────────────────────────────  Instagram top UI (Reels header, camera icon)
y 165 ───────────────────────────────  ← nothing important above this line
        [ BRAND: emblem + VEXORA ]     ← top brand zone (see 8.2)
y 250 ───────────────────────────────
        3D content + diegetic labels   label box x 34–686, y 250–880
y 880 ───────────────────────────────
        (3D continues)
        [ subtitles, ≤ 2 lines ]
        [ progress bar ]
y 1055 ──────────────────────────────  ← nothing important below this line
y 1280   Instagram bottom UI (caption, audio, profile)
right column x > 636, y > 640: like/comment/share buttons → no labels, chips or text there
```

8.1 Safe-zone constants live in `lib/vx_engine.js` (`SAFE`) and `VXL.BOX`; `check` enforces them.
8.2 **Top brand (always visible during content):** emblem (≈ 44–50 px high) + «VEXORA» (Vazirmatn 900, gradient cyan → white → violet). It MUST be ALIVE: orbit ring rotating, gentle glow pulse, a shine sweep every ≈ 3.2 s. It MUST read as the page's signature, NOT as an object in the scene: frame the camera so it never overlaps a hero object's silhouette.
   - **Position (owner decision 2026-12-23): keep the v1 placement** — centred horizontally, just below the top UI (y ≈ 175–225). Keep hero objects' silhouettes clear of it by camera framing.
8.3 **Diegetic labels** (`VXL.add`): Persian keyword pinned to a 3D anchor with a dot + leader line; reveal by opacity/rise only (NO clip-path wipe — it cuts Persian glyphs; NO CSS blur). Leader points into empty space, NEVER across the hero object. **LABEL GATE (v2.1.0):** `check` samples every label across its whole solid life `[t0, t1]` (0.2 s step) and FAILS on: clamp > 40 px, anchor leaving the frame, box outside x 34–686 / y 250–880, box in the IG button column (x > 636, y > 640), overlap with the brand HUD, the active subtitle or the cover title, and **two labels overlapping on screen at the same time**. The engine hides a label whose anchor leaves the frame (no stale edge label + off-screen leader) and pushes simultaneous labels apart vertically (deterministic declutter); whatever overlap is left is reported as `LABEL OVERLAP`. A keyword sitting on busy scene edges (cables, hull, bright rim behind its box) is a WARN `LABEL BUSY BACKGROUND` → look at that frame, move `off`/anchor or add a dark backing.
8.4 **Subtitles:** full narration, Persian RTL, Vazirmatn 800, 31 px, 7 px dark stroke (paint-order) + shadow + bottom scrim. Chunks ≤ 38 characters, ≤ 2 lines, shown from the chunk's first word to the next chunk. Current word highlighted #7fe9ff, spoken words white, coming words 82 % white. Bottom edge ≤ 1055 px. Subtitles stay on top of everything, outro included.
8.5 **Progress bar:** 540 px, fills right → left (RTL), glowing head, just under the subtitles, above 1055 px; fades out in the outro.
8.6 Moving objects NEVER pass behind the brand or the subtitles; re-route them.

---

## 9. Background

9.1 NEVER a flat colour, NEVER a static gradient.
9.2 **Black base always** + 4 accent colour blobs whose centres, radii and strength drift on deterministic seeded noise (`noise1`, `rng(seed)`), vignette, ±1.5/255 dither against banding. Rendered INSIDE the 3D scene.
9.3 Dark enough for 3D to read: blob strength ≈ 0.06–0.08 linear (higher → lavender haze, forbidden).
9.4 Accents chosen per topic from the content (`META.accent`): tech/optics = cyan + violet + amber; space = violet + deep blue; medicine = teal + aqua (+ red accent); nature = green + gold; AI = cyan + magenta; energy = orange + blue. Write the choice + reason in `brief.md`.

---

## 10. Start and end

10.0 **COVER (owner decision 2026-12-23): the first 15 frames (0.5 s at 30 fps) are a cover/thumbnail.**
- Shows the video's MAIN OBJECT (the hero of the story, e.g. the CPU chip for a chip video, the phone for a camera video), rendered in the same 3D world, large, dramatic lighting, centred.
- A short Persian title (2–6 words, Vazirmatn 900, ≥ 56 px, strong contrast, max 2 lines) saying what the viewer will see, optionally a one-line subtitle; brand logo at the top as usual. No subtitles bar, no progress bar on the cover.
- Title and object sit inside the centre 720×960 area (Instagram grid crops Reels thumbnails toward ~3:4), and outside the UI zones.
- Silence or a short riser SFX on the cover; the narration starts at 0.5 s.
- At frame 15 the camera moves straight from the cover framing into the first beat (no cut, no fade to black); the title flies/fades out within ≈ 0.3 s.
- Also export the cover as `final/<slug>_cover.jpg` (720×1280, q95) for the Instagram cover picker.
10.1 **Start after the cover:** hook voice at 0.5 s, first story beat at 0.5 s. NEVER an extra intro card, logo sting, or silent opening beyond the 0.5 s cover.
10.2 **End sequence** (from OUTRO0 = CTA sentence − 0.3 s, total ≥ 3.6 s, ≈ 3.5–5 s):
- 0.00–0.95 s: the small top logo flies along an arc to the centre and grows (× ≈ 3.7); the 3D world blurs and dims.
- 0.90 s: ring burst (3 rings) + ≈ 90 seeded particles + light streak; light sweep over the emblem.
- 1.05 s «VEXORA», 1.30 s tagline «فراتر از دنیای امروز», 1.50 s **@vexora_ir_** pill.
- Chips لایک / کامنت / فالو pop EXACTLY on the narrator's words (`Wd(CTA,'لایک')` …).
- SFX: whoosh at fly-off, boom + shimmer at the burst, pop per chip.
10.3 The CTA is voiced (§4.5) AND shown. Chips stay out of the right-hand button column.

---

## 11. Voice

11.1 Gemini TTS, prebuilt **male** voice **Fenrir** (excitable). Male voices only. Persian.
11.2 Endpoint `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, header `x-goog-api-key` (Hark binds the key; outside: `GEMINI_API_KEY`).
11.3 **ONE call for the whole narration** (`$X tts $P`), cached by md5(model|voice|text). Budget 1–2 calls per video (free quota ≈ 10 req/day/model).
11.4 Model chain on 429/404/400: `gemini-3.8-flash-tts` → `gemini-2.5-flash-preview-tts` (`--model gemini-3.1-flash-tts-preview` available). 401/403 → stop and tell the user (key problem).
11.5 Style: keep `META.style` EMPTY — the default since v1.8.2; send the pure Persian narration text only. **Known trap (verified):** Gemini TTS often reads a style directive aloud in English/gibberish before the narration; Fenrir already delivers energetically on pure Persian text. `align` still trims leading junk (late first word > 0.25 s), but the first spoken words MUST be the hook (verify).
11.6 Pace: raw ≈ 2.3–2.4 words/s → `META.tempo` 1.15–1.2 (atempo, pitch kept) + pause tightening (`maxPause` 0.38 s) → ≈ 2.9 words/s. Tempo NEVER > 1.2.
11.7 Voice cloning is NOT used (needs paid tier). Fallback voice if Fenrir is unavailable: Puck (Upbeat) — and say so in the report.

---

## 12. Music and SFX

12.1 Calm royalty-free background music, ALWAYS ducked under the voice. (This differs from the lesson-video rule "no music"; it applies to VEXORA shorts only.)
12.2 Accept music ONLY when the source page states **CC0** (`$X music $P oga:<slug>` checks OpenGameArt's licence field; CC-BY / OGA-BY / GPL rejected). Otherwise `$X music $P gen` (procedural ambient, no third-party rights). Record title, author, page, licence, check date in CREDITS.
12.3 Mix: voice loudnorm −16 LUFS; music −21 dB, ducked −9 dB (80 ms attack / 450 ms release from the voice envelope), 0.4 s fade-in, 1.4 s fade-out, +2.6 dB lift under the outro; master peak ≤ −0.6 dBFS. Voice MUST stay clearly on top.
12.4 SFX from the synthesised bank (whoosh, swish, riser, boom, chime, shimmer, pop, tick, blip, zap, shutter, waves) cued on beats (`SFX.push`). Every transition and every label pop SHOULD have a matching SFX; never louder than the voice.

---

## 13. Pipeline (every stage ends in a gate)

| # | stage | commands | gate |
|---|---|---|---|
| 0 | read input, ask fundamentals (§2) | — | you can state the one idea, hook, angle |
| 1 | project + ingest | `$X new $P --slug s` · `$X ingest $P <in>` · `--as extra` per source | sources saved in `src/` |
| 2 | scenario + script + facts | `brief.md` Scenario (§4b), `narration.js`, `src/facts.md` · `$X script $P` · `$X verify $P` | **SCRIPT OK + VERIFY OK** (incl. **STYLE GATE**: `META.styleId` in `styles/index.json`) |
| 3 | brief | `brief.md`: §0 Style line (MUST: name · slug + why), §1 reference study, §2 world/stations/camera/transitions, §3 beat sheet (one row per sentence + sub-beats + label + SFX), §4 assets/licences, palette reason | complete |
| 4 | assets | `$X hdri` · `$X model` · `$X photo` · `$X img` · `$X music` · `$X ui $P aug echarts rtl hljs` (only if the video has diegetic UI, §6c) | licences recorded; only the UI libs you named are linked |
| 5 | story | `story.js`: world, camera tracks, `beat()` per sentence, labels, SFX, `VX3._cam` | — |
| 6 | voice | `$X tts $P` (1 call) · `$X align $P` | **ALIGN OK** (ratio ≥ .6), no spoken prompt left |
| 7 | QA before render | `$X look` (§6b.8) · `$X check` · `$X beatstills` · `$X preview` · `$X still $P t… --scale 1` | **CHECK OK** (**STYLE GATE**: `META.styleId` in `styles/index.json` / cover / beats / camera / **LABEL GATE: clamp over the whole life + no label overlap** / safe zones / subtitles), pre-render motion OK, every beat still LOOKED at |
| 8 | mix + render | `$X mix` · `$X chunk` (repeat → FRAMES DONE) · `$X encode` (repeat → ENCODE DONE) · `$X assemble` | sync gate, format gate |
| 9 | post-render QA | `$X motion` · `$X frames $P t…` → look at `qa/final_sheet.png` | **MOTION OK + FLICKER OK**, final frames looked at |
| 10 | deliver | `$X deliver $P` | mp4 + narration + CREDITS |

---

## 14. Render rules (Hark sandbox)

14.1 Shell calls die after ≈ 110 s; background jobs die after ≈ 1200 s → every long step is resumable with `--budget`.
14.2 **ONE render command at a time.** NEVER launch two `chunk`/`encode` calls together (2 cores; parallel calls corrupted frames — verified).
14.3 Frames JPEG q95; `encode` turns complete 300-frame blocks into segments and deletes their JPEGs.
14.4 Story changed after frames exist → delete frames of the affected range (`out/frames/NNNNNN.jpg`, frame = t × 30) AND any `out/segs/s<300k>.mp4` covering them.
14.5 NEVER let a moving object come within ≈ 0.5–0.7 units of the camera (near-plane blowout → white frames). Fade/shrink by camera distance.
14.6 FLICKER GLITCH → delete those frames + segment, re-render.
14.7 Measured speeds: on 2-core CPU SwiftShader ≈ 2.5–4 s/frame/worker (75 s video ≈ 1.5–2 h — warn user first). On the local **RTX 4070 GPU node** (`VX_GPU=1`, `VX_ANGLE=d3d11`, `VX_SS=1.5`, `VX_FAST_SS=1`, `VX_NVENC=0`, `--workers 6`), full 1.5× supersampled videos render at **~44–73 fps** (~1 min total for a 60–70 s video). Do NOT dumb down geometry, shadows, PBR maps, or shaders when rendering on the GPU node — keep visual quality high while respecting `VRAM` (~6.5 GB peak at 6 workers on 8 GB) and all QA gates.

## 14b. Remote render on the owner's GPU node — MUST (v2.0; 14b.4 added v2.0.1, raised to 60 frames/min in v2.1.0)

The 2026-12-25 field runs showed agents not naming themselves on the remote render server, not reporting file sizes, becoming lazy, and delivering videos nobody had looked at frame by frame. These rules are **MUST** (owner decision, 2026-12-26) and apply to every remote render (Pinggy session URL + token; the server queues requests FIFO and logs by agent name) and to every delivery.

**14b.1 Agent identity (MUST).** EVERY request to the remote render server — `/ping`, `/upload`, `/run`, `/job`, `/redo`, `/file` — MUST send the header `X-Agent-Name: <AgentName>` with the agent's REAL name (e.g. `Pick`, `Muse`, `hark1` …) — NEVER empty, NEVER the placeholder `Agent`. The same name MUST also be stated in the work report and status message: `agent: <AgentName>`. The bundled client reads it from `--agent <Name>` / env `VX_AGENT_NAME` and refuses to run without it (`tools/remote-render/vxr.py`); a hand-written client sets the same header on every request and puts `"agent": "<AgentName>"` in the `/run` payload.
**14b.2 Slim the zip + report exact sizes (MUST).** BEFORE uploading the render zip: delete temporary/intermediate raw audio files, duplicate `.glb` files (when the bundled `.glb.js` exists), and QA/python caches (`qa/`, `__pycache__/`, `*.pyc`, `out/`), so the zip is as small as it should be (§14.3; since v2.1.0 `vxr.py upload` does this automatically: it skips `out/`, `qa/`, `.git/`, `__pycache__/`, `*.pyc`, `*.part/*.raw/*.f32`, `final/*.mp4`, raw/intermediate audio (`audio/raw*`, `narration_<hash>.wav`, `music_src.*`, `voice_norm.wav`) and every `.glb` that has a `.glb.js` bundle, and reports the measured zip MB). The agent MUST MEASURE and state in the final report AND the live status message: the exact uploaded zip size (in MB), the exact final `mp4` size (in MB), and the render duration (start → frames/encode/assemble done). No guessed numbers — read them from the file (`ls -l` / `os.path.getsize`) and the job log (`elapsed`).
**14b.3 Anti-Laziness Gate (MUST).** An agent has NO right to skip or weaken any gate (`verify`, `script`, `look`, `check`, `preview`, `motion`) or any model optimisation (`gltfpack`/meshopt/WebP slimming, `N8AO` AO, `VXS.*` hero assets, `VXS.explode`/`ghost`, PBR maps) for speed or convenience, and NEVER writes shallow or unsourced text/en-numbers. If a gate fails, fix the cause and re-run it. Reporting a gate as passed without running and looking at it is a NEVER (§17). **STYLE GATE (§6d, v2.1.1):** skipping the mandatory 99-style choice is laziness too — every project MUST set `META.styleId` to a real slug in `styles/index.json`, record the style + reason in `brief.md §0` and apply the style's palette/light/materials to the scene; `verify`/`check` FAIL without a valid `styleId`.
**14b.4 60-frames-per-minute (1 frame per second) final review — MUST (v2.1.0; raised from 30/min on the owner's decision 2026-12-26).** BEFORE the video is delivered to the user or sent to Telegram, the agent MUST visually inspect at least **60 frames per minute — 1 frame every second** — of the FINAL `final/<slug>.mp4`, taken at different times across the whole timeline: run `$X final-check $P` (it also runs automatically inside `tools/remote-render/vxr.py get` right after the final mp4 is downloaded) and `read_file` EVERY `qa/final_check_sheet_*.jpg` it writes — each sheet holds **≤ 20 frames in a 5-column × 4-row grid** (a 60 s video = 60 frames = **3 sheets**) and every frame is stamped with its exact time (`mm:ss.s`); individual full-res frames are in `qa/final_check/`. The frame count is fixed by the owner's rule: **`N = max(15, round(duration))`** — one frame per second of video (minimum 15), spread uniformly from 0.5 s to `duration − 0.5 s` (the command also probes the file: duration, 720×1280, video + audio stream, and fails on a broken file). The agent MUST confirm on those frames: **no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame**; any problem → fix, re-render, run `final-check` again. Looking at preview/beat stills, `frames` stills, or fewer frames instead of these sheets is NOT a pass (§14b.3, §17). Report the sheets and frames looked at in §16.4.

---

## 15. Quality gates (all MUST pass; scripts are necessary, not sufficient)

| gate | passes when |
|---|---|
| facts | every quote found in sources; every content sentence covered; numbers/quantity words in claims |
| style (v2.1.1) | `verify`, `check` **STYLE GATE**: `META.styleId` present and one of the 99 slugs in `styles/index.json` (not missing, empty, `default`/`none`); the chosen style's palette/light/materials are applied in the scene (SKILL §6d) and `brief.md §0` records its name/slug + reason; old projects without `styleId` FAIL until one is chosen |
| page | no JS errors, no CUE MISSING |
| look | `look` numbers OK and every frame on the sheet scored ≥ 4 (§6b.8) |
| beats | each content sentence has a beat within −0.35…+0.6 s of its start; no gap > 2.2 s; first story event at 0.5 s (after the cover) |
| camera | composite camera moves everywhere in the content |
| labels | `check` LABEL GATE over the whole solid life `[t0, t1]`: no clamp > 40 px / anchor off-screen, box inside x 34–686 y 250–880, clear of the IG button column, brand HUD, subtitle and cover title, and **no two labels overlapping on screen at once** (engine declutters vertically; leftover overlap fails); leaders clear of hero objects; `LABEL BUSY BACKGROUND` WARN looked at (v2.1.0) |
| safe zones | brand ≥ 165 px from top; subtitles ≤ 1055 px, ≤ 2 lines; nothing in the right button column |
| motion (pre/post) | every 2-s window of the content changes (mean abs diff ≥ 2.2/255) |
| flicker | no black/white glitch frames |
| sync | voice onset within 0.4 s of first aligned word; page total = audio total |
| format | 720×1280 h264 yuv420p 30 fps, AAC, correct duration, audio not shifted |
| final review (post) | `final-check` + `read_file` every `qa/final_check_sheet_*.jpg` | ≥ 60 frames per minute = 1 frame/s of the FINAL mp4 (`max(15, round(duration))` frames, 0.5 s → duration − 0.5 s, ≤ 20 frames per 5×4 sheet) looked at; no black bars, cropped frame, unreadable text, incomplete model, frozen frame (§14b.4, v2.1.0) |

**Visual review (MUST, by looking with read_file):** every beat still, preview contact sheets, full-res stills of every label, and **≥ 60 frames per minute (1 frame/s) from the FINAL mp4 — `$X final-check $P` → look at every `qa/final_check_sheet_*.jpg` (§14b.4)**. Check: labels readable and clear of objects, Persian shaping + ZWNJ correct, nothing under Instagram UI, brand clear of the scene, no milky/washed-out close-ups, no black/white frames, meaningful surfaces facing camera, transitions read as motivated dives, outro complete.

---

## 15b. Lessons from field runs (2026-12-23, sand_to_chip review) — MUST

L1. **Hero detail gate:** every hero object has ≥ 3 real, visible details beyond its base shape (lips/rims, seams, markings, textures, small parts, wear). A plain cylinder/bucket/rod is NOT a model. Examples of failures: silicon ingot = smooth grey cylinder (needs a polished mirror surface, seed-end cone, tail cone, faint growth ridges); arc furnace = plain black tub (needs electrodes, refractory lining, glow, steel shell ribs); wire saw = two rollers (needs the wire web, guide grooves, slurry sheen).
L1b. **Model Sheet & turnaround gate (v1.8.1):** a hero is not accepted until `brief.md §1` has its Model Sheet (orthographic views/refs, every part with a real dimension (mm), `parts count`, `notShown` with reason, `photos` for colour/material/marking only, **no placeholders**), a rendered 4-view turnaround + close-up in `qa/turnaround.jpg` (every view posed with `VXS.frame`) has been looked at, and the **crop test** passes (recognizable at 10 % frame — 72×128 px — + close-up). A missing part or a placeholder primitive fails the gate.
L2. **No low-poly look:** natural materials (rock, metallurgical silicon chunks, sand) use enough geometry + displacement/normal + roughness noise; NEVER visible flat facets like an old game model.
L3. **Material truth:** a polished silicon wafer is a mirror-grey disc with rainbow/iridescent reflection, NEVER matte white. Check every hero material against the reference study before rendering.
L4. **Haze gate:** every frame of the content must keep contrast. Fail when a frame's luma standard deviation is low AND mean luma high (milky/washed-out), e.g. the 99.9999999 % purity scene and the "size of a fingernail" scene went beige/white and their text was unreadable. Fix with lower environment intensity, darker background, less bloom/fog.
L5. **Logo-zone gate:** nothing passes through the brand area (y 165–250, centred): no hanging rods, cables, light beams, particles or objects. Re-frame the camera or end the rod below the zone. (Failures: Czochralski seed rod and lithography UV beam crossed the logo.)
L6. **In-scene text readability:** diegetic numbers/words must be readable at phone size (≥ 22 px at 720 width, contrast ≥ 4.5:1); faint text on a bright scene is forbidden.
L7. **Flicker root cause:** black frames came from a bad material (silicon chunks). After any new material, render 30 test frames around its first appearance and run the flicker gate before the full render.
L8. **Render budget:** render ≈ 55–60 % of total time on CPU (91 s video ≈ 2 h). Mention time before starting; use `VX_GPU=1` where a GPU exists.
L9. **Label layout gate (v2.1.0):** a keyword label must stay attached to an on-screen anchor — when the camera moves on and the anchor leaves the frame, the engine hides the label with its dot and leader (it used to stay clamped to the frame edge with a leader line running off-screen). Since 2.1.0 `check` audits every label for its whole solid life `[t0, t1]` and FAILS on a stale/edge-clamped label (`LABEL GATE`), two labels overlapping on screen (`LABEL OVERLAP`), or a label box touching the brand HUD / subtitle / cover title / IG button column. Labels on busy scene edges (e.g. a sub-line sitting on cable strands) raise `LABEL BUSY BACKGROUND` → look at the frame and move `off`/anchor or end `t1` earlier. Real field example: undersea-cables-v17 — «ایستگاه ساحل» stayed clamped at 10.3–10.9 s and «قلاب» at 48.8–49.0 s after their anchors left the frame; «۱٫۵ میلیون کیلومتر» (00:06.6) sat on the cable strands.

---

## 16. Deliverables

16.1 `final/<slug>.mp4`.
16.1b **Final review — MUST (v2.1.0):** BEFORE delivering the video (to the user or to Telegram), run `$X final-check $P` and `read_file` EVERY `qa/final_check_sheet_*.jpg` — at least 60 frames per minute (1 frame/s) of the final mp4 (`max(15, round(duration))` frames from 0.5 s to duration − 0.5 s) — and confirm: no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame (§14b.4). Only after that send `final/<slug>.mp4`.
16.2 The full narration as ONE plain text block (in the chat message, and `final/<slug>_narration.txt`). Do **NOT** send `final/<slug>_cover.jpg` to the user unless explicitly requested.
16.2b Instagram caption in its own separate plain-text bubble/message with **no extra intro or outro text** (ready to copy). Its **first line MUST be very short** (short topic title + 1 emoji) so it does not cover the Reels video view.
16.2c YouTube Shorts caption/title (**maximum 100 characters**) in its own separate plain-text bubble/message with **no extra intro or outro text** (ready to copy).
16.3 `final/CREDITS.md`: models, HDRI, photos, music + licence, voice model + voice, font, engine, SFX, fact sources.
16.4 Report honestly: agent name (`agent: <AgentName>`, §14b.1), uploaded zip size in MB, final mp4 size in MB, render duration (§14b.2), TTS model actually used, music source/licence, duration, which gates passed, which frames were looked at (**including the `qa/final_check_sheet_*.jpg` sheets of the 60-frames-per-minute / 1-frame-per-second final review, §14b.4**), and what was NOT verified (e.g. nobody listened to the audio).

---

## 17. Absolute NEVERs (summary)

- NEVER ask for script approval; NEVER ask more than one question per message.
- NEVER invent a fact, number, spec or marking.
- NEVER use cards/slides/bullets, grey primitives, or the technical-drawing look.
- NEVER build humans, hands, faces, organs, animals, or complex vehicles from raw spheres/cylinders/boxes (or toon `lib/procedural/figure.js` / `animals.js`). Use a real GLB, macro/cutaway metaphor, silhouette/hologram, or 2.5D photo plate instead.
- NEVER use flat linear motion or lifeless single-color untextured materials on hero objects.
- NEVER leave > 2 s without visual change; NEVER freeze the camera.
- NEVER skip the 15-frame cover; NEVER an intro longer than it; NEVER skip the logo-burst CTA ending.
- NEVER a female voice; NEVER music without a verified CC0 licence (or procedural).
- NEVER text inside Instagram's UI zones; NEVER a hero object overlapping the brand.
- NEVER two render commands at once.
- NEVER call the remote render server without `X-Agent-Name: <real agent name>`; NEVER report a remote render without the measured zip size, mp4 size and render time (v2.0, §14b).
- NEVER skip a gate or model optimisation for speed or convenience (Anti-Laziness Gate, §14b.3).
- NEVER leave `META.styleId` missing, empty or `default`/`none`, and NEVER skip the 99-style choice — every video picks ONE style in `styles/index.json`, applies its palette/light and records it in `brief.md §0` (STYLE GATE, v2.1.1, §6d).
- NEVER deliver a video (to the user or to Telegram) before `$X final-check $P` and `read_file` on EVERY `qa/final_check_sheet_*.jpg` — at least 60 frames per minute = 1 frame/s of the FINAL mp4 looked at (v2.1.0, §14b.4).
- NEVER load a UI vendor lib the video does not use, NEVER turn UI panels into full-frame slides, NEVER count up a chart number (§6c / §6b.7).
- NEVER claim quality, sync or a gate you did not run and look at.
- NEVER build files before the owner says start for the current topic.

---

## 18. Engine API quick reference (details docs/03)

`S(i)`/`SE(i)` sentence start/end · `Wd(i,'frag',occ)`/`WdE` word times · `beat(i,label,t)` · `OUTRO0`, `CTA`, `TOTAL` · `VX.on(prio, fn)` (story 10, render 20, labels 30, HUD 40, subs 50, outro 60) · `VX.flash(t,t0,dur,'r,g,b')` · `VX3.world({palette,seed,strength,hdri,envIntensity,exposure,key,rimI,bloom,transmissionScale,ao})` · `X.rig(center,scale,{…})` · `VX3.cam(keys)` · `VX3._cam = t=>…` (REQUIRED) · `VX3.mat.<preset>()` · `VX3.slab/rbox/lens/tube` · `VX3.tex.canvas/noise`, `VX3.img(name)` · `VX3.contactShadow` · `VXC.cover({title,sub,shot:{p,l,fov},push,move,hero,light})` (§10.0, call last; `COVER`=0.5 s, voice at `VOICE_AT`) · `VXL.add({text,at,t0,t1,off,sub,size})` · `SFX.push({t,kind,gain})`. Randomness ONLY via `rng(seed)` / `noise1(x,seed)` — every frame is a pure function of time. **v1.7 additions (details docs/03):** `VXM` (`ease`, `beatP`, `springAt`, `impulse`, `secondary`, `orbit`, `shake`, `focusDist`, `pbr`, `glb` with deterministic `AnimationMixer`) · `VXF` (`hologram`, `xray`, `beam`, `scanPlane`, `energyFlow`, `dust`, `photoPlate`, `bloomColor`) · CLI `vx.py texture` and `vx.py geo`. **v1.8 additions (details docs/03):** `VX3.world({ao:true|{aoRadius,distanceFalloff,intensity,quality:'Performance|Low|Medium|High|Ultra',halfRes,screenSpaceRadius,color}})` → N8AO ambient occlusion pass (replaces RenderPass), live control `X.setAO({…}|false|true)` / `X.ao.configuration.*`, defaults `VX3.AO` · GLB slimming built into `vx.py model` / `assets.py import` (resize ≤ 1024 → WebP q82 → quantize → `gltfpack -cc` meshopt; `GLTFLoader` gets `MeshoptDecoder`; flags `--max-tex 512`, `--plain`, `--no-webp`, `--no-slim`) · `vx.py ui $P aug echarts tabler rtl hljs` + `VXU` (`aug`, `chart`, `grow`, `code`, `caret`, `card`/`stat`, `table`, `badge`, `screen`, `fade`) + `.vx-*` classes in `lib/vx_panels.css` (§6c). **v1.8.1 additions (details docs/03):** `VXS.explode(group,p)` (deterministic, reversible exploded view, p∈[0,1]; children along `userData.out`/`outDist` or outward from the group centre) · `VXS.ghost(group,keep,v)` (non-kept meshes → translucent ghost shell; v=0 restores the originals) · Close-when-named (named part fills 30–60 % frame height within 0.5 s of the word) + Camera Log (`brief.md §2`) · Model Sheet / `qa/turnaround.jpg` turnaround + crop test · motion budget (one spring per film). **v2.1.0 additions:** `final-check` = 60 frames/min = 1 frame/s (`max(15, round(duration))`, 5×4 sheets of ≤ 20 frames) · `VXL.measure(L, t)` returns the box, visual box, anchor state and opacity · `check` LABEL GATE (whole-life clamp, anchor off-screen, label×label / HUD / subtitle / cover / button-column overlap, busy-background WARN) · `vx_labels.js` hides off-screen-anchor labels and declutters simultaneous labels vertically.

## 19. Outside Hark
Linux/macOS, Python 3.10+, `pip install playwright numpy faster-whisper pillow beautifulsoup4 trafilatura pypdf lxml`, `python3 -m playwright install --with-deps chromium`, ffmpeg, Node 18+, `export GEMINI_API_KEY=…`. GPU: `VX_GPU=1`. Run `$X doctor` first. Node powers `gltf-transform` and `gltfpack` (both vendored under `vendor/world-video/.node/`; the meshoptimizer WASM `gltfpack` and the three `MeshoptDecoder` are bundled, so GLB slimming + decoding work offline).

Worked example: `examples/phone_camera/` («وقتی با گوشی عکس می‌گیری، داخلش چه اتفاقی می‌افته؟», 74.6 s).

