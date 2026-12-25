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
  // ONE short directive line ending with ':' (Gemini TTS pattern «Say cheerfully: …»). Long paragraphs get READ ALOUD (happened 2026-12-23).
  style: 'Say in an energetic, excited, fast-paced and punchy voice, like a young Instagram science presenter full of wonder:',
  tempo: 1.0, maxPause: 0.38,   // voice tightening (atempo keeps pitch; long pauses shortened)
  cover: 0.5,                      // COVER (§10.0): frames 0–14 are the cover/thumbnail; story + voice start here. MUST stay 0.5
  lead: 0.03,                      // voice starts this many seconds AFTER the cover (first word ≈ 0.53–0.6 s; check gates 0.5–0.61)
  music: { gain_db: -21, duck_db: -9 },
  crf: 24,
};
