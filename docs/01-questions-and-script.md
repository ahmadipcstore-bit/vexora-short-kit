# 01 · Questions + the Persian script

## Questions (hard rule 4)
- Read the input completely first. Then ask **only** what the content does not answer and what changes the video fundamentally.
- **One question per message**, numbered options YOU propose from the content, the recommended one marked «(پیشنهاد من)».
- Never ask: script approval, length, format, voice, music, palette, layout — decided by the user once for all (SKILL.md).
- Good questions (only when really open):
  - the input holds several stories / angles → «کدام زاویه؟ ۱) … (پیشنهاد من) ۲) … ۳) …»
  - a bare topic with no material and several reasonable scopes → «تمرکز روی کدام؟ …»
  - the content contradicts itself or a fetched source → which to trust
- If nothing is open: build directly and say in one line what angle you chose.

## Writing the script (the agent writes it; no approval round)
- Persian, colloquial-energetic (Instagram, «می‌شه»، «اون»، «یه»), short sentences, ≈10–17 words each.
- **Sentence 1 = hook**, audible in the first second: a surprising claim, a question, or “you do X every day, but …”. No greeting, no title.
- One idea per sentence; each sentence must be *showable* (it gets its own visual event).
- Every factual sentence is backed by a facts.md row; rhetorical sentences get an R-row. Numbers / quantity words (میلیون، نصف،
  یه‌چهارم، درصد …) must appear in the facts claim column (`verify` checks).
- Keep Latin terms in Persian spelling for TTS (آی‌اس‌پی، اچ‌دی‌آر، جِی‌پِگ) — on screen you may show the Latin form as a label sub-line.
- Pronunciation help: diacritics on unusual names (بِیِر، وِکسورا).
- Close with a one-line payoff, then the CTA sentence (last array item), e.g.
  «اگه برات جالب بود لایک کن، نظرت رو کامنت کن و وِکسورا رو فالو کن!» — chip words لایک / کامنت / فالو must occur in it.
- Length: pick from the content (≈30 s – 3 min). Rough guide after tempo/tightening: words ≈ 2.9 × seconds.

## Depth & Concept Gates (v1.6 — required before TTS / Three.js)
- **3 locked checkpoints:** Do not rush sources + script + `brief.md` + `story.js` in one burst. Stop and inspect at:
  1. **Concept:** `src/facts.md` + `spine` + `so-what` + 3 hooks (`H1–H3`).
  2. **Mute Test:** `V0..Vn` table with `A → B` state changes + sound-off summary.
  3. **Visual Frame:** `qa/look_sheet.jpg` after `$X look` (name ≥ 3 real visual flaws before full render).
- **So-What filter:** Write what everyday thing the viewer sees differently after 60 s. If the answer is only “they learn about X”, the concept is too shallow — re-angle it.
- **Mute Test:** Describe in 3 sentences what a viewer understands from `V0..Vn` alone *with sound off*. If the pictures only decorate the narration, rewrite the beats.
- **State change (`A → B`):** Every visual row `V<i>` MUST change the state of the object (cutaway opens, layer peels off, scale jumps, cause triggers effect) — never just spin an object while explaining.
- **Binary evidence check (replaces 1–5 self-scoring):** Cite concrete facts (3+ hero details beyond base primitives, exact ~15 s turn sentence/time, zero decoration-only shots).
- **Separate critic pass:** Switch roles to a strict editor who cannot write code. List ≥ 3 concrete weaknesses in the script/visuals and record how each was fixed in `brief.md` (`critic flaws`).
- **Contrast anchor:**
  - *Shallow (REJECTED):* «سنسور دوربین نور را به صفر و یک تبدیل می‌کند» → a cube spins with an `ADC` label.
  - *Deep (APPROVED):* «نوری که از لنز می‌گذرد وارونه روی سنسور می‌افتد و قبل از رنگ، فقط تعداد فوتون را می‌شمارد» → rays refract, flip upside-down, and the color filter lifts off so the viewer sees the sensor is color-blind.
