# Run `vx.py mix` WITHOUT launching Chromium: the page values it needs (SFX cue sheet, TOTAL, OUTRO0, COVER, VOICE_AT, S(0))
# come from the node dry run (audio_page.json), which executes the same story.js / vx_engine.js logic.
import sys, os, json, asyncio
KIT_ROOT = os.environ.get('VX_KIT') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(KIT_ROOT, 'bin')); import vx
d = sys.argv[1]; data = json.load(open(sys.argv[2], encoding='utf-8'))
async def fake_page(dd, fn, scale=1.0): return data, [], []
vx.page = fake_page
vx.cmd_mix(d)
