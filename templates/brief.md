# Brief — <topic>

## 0 · Decisions (from the content + answers; ask only what the content does not answer, one question at a time)
- topic / angle:
- audience: VEXORA followers (curious Persian-speaking, tech/science)
- length target: (30 s – 3 min, chosen from the content)
- accent palette over black (follow the chosen style's colour logic, §6d):
- Style (MUST, v2.1.1 — SKILL §6d; name · slug of ONE of the 99 styles in styles/index.json + why it fits this topic; mirror it in meta.js META.styleId): 

## 1 · Reference study + Model Sheet (MANDATORY before modelling; v1.8.1)
For every hero object: real colours (hex), materials (metal / glass / plastic / ceramic …, PBR values), proportions, distinctive details — each with a source (photo page, datasheet, Wikipedia line).

### 1a · Reference study
| object | real colours | materials (PBR) | proportions / details | source |
|---|---|---|---|---|

### 1b · Model Sheet (per hero object — SKILL §6.5)
- orthographic views / refs: (front / side / top drawing, datasheet, or 3 reference links)
- parts count: N
- notShown: (part — why it is hidden, e.g. inside the housing)
- photos: (used for colour / material / marking ONLY — never the shape source when an orthographic view exists)
- no placeholders: (confirm: every listed part is modelled or in `notShown`; no placeholder boxes/cylinders, no guessed sizes)

| # | part | real size (mm) | material / PBR | marking / note |
|---|---|---|---|---|
| 1 |  |  |  |  |

- QA before the LOOK pass: **4-view turnaround + close-up** → `qa/turnaround.jpg` (each view posed with `VXS.frame`) · **crop test**: still recognizable at 10 % frame (72×128 px) + close-up

## 2 · World + camera journey
- one continuous world; stations; motivated transitions only (light burst, dive, fly-through)
- locked checkpoints: (1) Concept + facts + Scenario → (2) Mute Test + `V0..Vn` A→B → (3) `qa/look_sheet.jpg` with ≥ 3 concrete flaws fixed before full render
- **Close-when-named (v1.8.1):** whenever the narration names a part/component, within **0.5 s** of the word (`S(i)+0.5`) frame that part to fill **30–60 % of frame height** (`VXS.frame` / `VXM.orbit` + `VXS.dof`) and show a `VXL.add` anchor on it
- **Shot hierarchy (v1.8.1):** `establish (fov 28–35) → approach → macro (fov 18–24) → reveal → pull-back`; no two consecutive stations at the same angle/distance
- **Reveal = explode or ghost + camera move:** `VXS.explode(group,p)` or `VXS.ghost(group,keep,v)` together with a camera move

### Camera log (one row per station; v1.8.1)
| station | az/el | fov | dist start→end | named part → 30–60%H @ S(i)+0.5 | ease |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## 3 · Beat sheet (one row per narration sentence; extra sub-beats so no 2-s gap)
| # | sentence (short) | t-key | visual event at sentence start | sub-beats (word cues) | label (diegetic keyword) | SFX |
|---|---|---|---|---|---|---|

## 4 · Assets + licences (also in CREDITS.md)

## Scenario (SKILL §4b — `vx.py script` reads these lines; v1.6, aligned with docs/01 v2.0)
- topic type:
- shape:
- central claim (the one statement the video proves):
- central question:
- promise (what the viewer understands by the end):
- spine (the one surprising fact):
- so-what (what everyday thing the viewer sees differently after 60 s):
- bottleneck (the hardest / limiting engineering part):
- turning point (what changes the viewer's first assumption):
- payoff (the answer that completes the promise):
- H1:
- H2:
- H3:
- chosen hook and why:
- loop (opened in sentence / closed in sentence):
- mute test (3 sentences describing what a sound-off viewer understands from V0..Vn alone):
- evidence check (name 3+ hero details + exact ~15s turn time/sentence + confirm zero decoration-only shots):
- critic flaws (separate critic pass: min 3 real weaknesses found and how each was fixed):

> One visual row per narration item: `V<i>` ↔ `window.NARR[i]` (1:1). The last item (CTA) = last row.

| V | object the viewer sees | what it does | state change (A → B) |
|---|---|---|---|
| V0 |  |  |  |

> Contrast anchor (v1.6):
> - Shallow (REJECTED): «سنسور دوربین نور را به صفر و یک تبدیل می‌کند» → a cube spins with an `ADC` label.
> - Deep (APPROVED): «نوری که از لنز می‌گذرد وارونه روی سنسور می‌افتد و قبل از رنگ، فقط تعداد فوتون را می‌شمارد» → rays refract through the lens, flip upside-down, and the color filter lifts off so the viewer sees the sensor itself is color-blind.
