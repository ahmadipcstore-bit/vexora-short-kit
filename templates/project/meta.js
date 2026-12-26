// VEXORA short — project settings (vx.py reads this with node)
window.META = {
  slug: 'my_short',
  title: '',                       // Persian title (logs / description). The on-screen cover title is set in story.js VXC.cover()
  lang: 'fa',
  // topic palette over a BLACK base: [accent 1 (subtitle highlight / labels), accent 2, accent 3, accent 4]
  accent: ['#38d8ff', '#8b5cff', '#ff4fa3', '#2b6bff'],
  subHi: '#7fe9ff',
  handle: '@vexora_ir_', tagline: 'فراتر از دنیای امروز',
  cta: [['like', 'لایک'], ['comment', 'کامنت'], ['follow', 'فالو']],   // chip word must appear in the CTA sentence (popped on that word)
  voice: 'Fenrir', ttsModel: 'gemini-3.8-flash-tts',
  // KEEP EMPTY (v1.8.2): Gemini TTS often READS a style directive aloud in English/gibberish before the Persian text;
  // Fenrir already delivers energetically on pure Persian text. Set one short «Say … :» line only if truly needed (align trims it).
  style: '',
  // MUST (v2.1.1, SKILL §6d): one of the 99 Lemo-Opuscar visual styles — run `python3 bin/vx.py styles` (all 99 by the 15 categories),
  // read the chosen one with `python3 bin/vx.py style <slug>`, then put its slug here (e.g. 'glass-product', 'teardown', 'dark-keynote')
  // and record the same slug + why it fits the topic in brief.md §0 Style line. There is NO default look.
  // vx.py check and vx.py verify FAIL (STYLE GATE) when styleId is missing, empty, default/none, or not a slug in styles/index.json.
  styleId: '',
  tempo: 1.0, maxPause: 0.38,   // voice tightening (atempo keeps pitch; long pauses shortened)
  cover: 0.5,                      // COVER (§10.0): frames 0–14 are the cover/thumbnail; story + voice start here. MUST stay 0.5
  lead: 0.03,                      // voice starts this many seconds AFTER the cover (first word ≈ 0.53–0.6 s; check gates 0.5–0.61)
  music: { gain_db: -21, duck_db: -9 },
  crf: 24,
};
