// VEXORA short — project settings (vx.py reads this with node)
window.META = {
  slug: 'phone_camera',
  title: 'وقتی با گوشی عکس می‌گیری، داخلش چه اتفاقی می‌افته؟',                       // Persian title (logs / description); on-screen cover title: story.js VXC.cover()
  lang: 'fa',
  // topic palette over a BLACK base: [accent 1 (subtitle highlight / labels), accent 2, accent 3, accent 4]
  accent: ['#33d6ff', '#8f5bff', '#ffb547', '#1f5bff'],   // optics: electric cyan, violet (sensor sheen), warm sunlight amber, deep blue
  subHi: '#7fe9ff',
  handle: '@vexora_ir_', tagline: 'فراتر از دنیای امروز',
  cta: [['like', 'لایک'], ['comment', 'کامنت'], ['follow', 'فالو']],   // chip word must appear in the CTA sentence (popped on that word)
  voice: 'Fenrir', ttsModel: 'gemini-3.8-flash-tts',
  // ONE short directive line ending with ':' (Gemini TTS pattern «Say cheerfully: …»). Long paragraphs get READ ALOUD (happened 2026-12-23).
  style: 'Say in an energetic, excited, fast-paced and punchy voice, like a young Instagram science presenter full of wonder:',
  tempo: 1.18, maxPause: 0.38,   // voice tightening (atempo keeps pitch; long pauses shortened)
  cover: 0.5,                      // v1.3 COVER: frames 0–14 are the cover; story + voice start at 0.5 s
  lead: 0.03,                      // voice delay AFTER the cover. timing.js was aligned in v1.2 (no .cover field): the engine shifts it
                                   // by cover + lead − 0.12 = +0.41 s at load (voice at 0.53 s, first word ≈ 0.58 s) — no new TTS/align
  music: { gain_db: -21, duck_db: -9 },
  crf: 24,
};
