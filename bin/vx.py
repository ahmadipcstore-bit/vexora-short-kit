#!/usr/bin/env python3
"""vexora-short CLI — short, standalone, cinematic 3D Instagram videos for VEXORA (@vexora_ir_). 720×1280 · 30 fps · H.264 CRF 24 · AAC 128k.

Usage:  VX=<kit>/bin/vx.py ; python3 $VX <cmd> <proj> [opts]
  doctor                         python deps, chromium, ffmpeg, whisper, Gemini key/models, asset + music sources
  new <proj> [--slug s]          project from templates/project (+ lib, brand files, SFX)
  ingest <proj> <input> [--as extra] [--title T]   html | url | pdf | txt | '-'  → src/source.txt (+ extra_*.txt)
  verify <proj>                  FACT GATE (facts.md quotes ⊂ sources, every content sentence covered, numbers/quantity words ⊂ facts)
                                 + STYLE GATE (META.styleId = one of the 99 styles in styles/index.json — v2.1.1 MUST)
  photo <proj> polyhaven:<hdri-id> [--crop x0,y0,x1,y1] [--name n] [--w 1024]   CC0 photo (tonemapped HDRI crop) → assets/img + WV_IMG
  img <proj> <file> --name n --license L --author A --source URL                any local image → WV_IMG (licence recorded)
  hdri <proj> <polyhaven-id>     CC0 HDRI for lighting (→ vendor assets.py hdri)
  model <proj> "<query>" | polyhaven:<id> [--name n]   CC0 model (→ vendor assets.py get) — now slimmed: ≤1024 textures → WebP → quantize → gltfpack -cc (meshopt)
  ui <proj> aug echarts tabler rtl hljs | all   opt-in UI/panel libs (v1.8): copies ONLY the chosen files into lib/vendor/ui/ + inserts their
                                 <link>/<script> tags into index.html (aug=augmented-ui, echarts, tabler, rtl=Tabler RTL, hljs=highlight.js)
  styles [filter] [--category C] [--json]   99 Lemo-Opuscar visual styles: list the 15 categories (with uses) or search slug / English / Chinese / aka / keyword
  style <slug|name> [--path]      read styles/<slug>/STYLE.md (art direction only — VEXORA hard rules override, SKILL §6d)
                                 EVERY project MUST pick one: set META.styleId = '<slug>' in meta.js + the Style line in brief.md §0 (STYLE GATE, v2.1.1)
  tts <proj> [--model M] [--voice V]   ONE Gemini call for the whole narration (+ style prompt); fallback chain on quota; cached
  align <proj>                   whisper word timestamps → timing.js (VX_TIMING: per-sentence start/end + per-word times)
  check <proj>                   STYLE GATE (META.styleId = one of the 99 styles in styles/index.json — v2.1.1 MUST), page loads,
                                 no JS errors / CUE MISSING, COVER GATE (cover present, title fits, 1st word 0.5–0.61 s),
                                 BEAT GATE, CAMERA GATE, LABEL GATE (clamp ≤ 40 px across the WHOLE lifetime, anchor on screen,
                                 LABEL SIZE ≥ 22 px, label×label / label×HUD / label×subtitle / button-column overlap, busy-background WARN)
                                 + SAFE-ZONE GATE, subtitle fit
  script <proj>                    SCENARIO GATE: hook, sentence length, CTA, brief.md Scenario + visual rows
  look <proj>                      LOOK GATE: one still per sentence + burnt-out / empty-frame check → qa/look_sheet.jpg
  still <proj> t [t ...] [--scale s]     PNG stills → qa/still_<t>.png
  beatstills <proj> [--budget 100]       still at every beat (+0.45 s) → qa/beats/ + contact sheets (resumable)
  preview <proj> [--fps 2] [--scale .5] [--budget 100]   low-res preview frames (resumable) → qa/preview + PRE-RENDER MOTION,
                                 HAZE and LOGO-ZONE gates
  music <proj> oga:<opengameart-slug> | gen [--seed n] [--bpm b]   CC0 track (licence verified on the page) or procedural ambient
  mix <proj>                     voice (loudnorm) + music (ducked under the voice) + SFX cue sheet → audio/mix.wav
  chunk <proj> [--budget 100] [--workers 2]   render the next missing frames (JPEG, resumable); repeat until FRAMES DONE
  encode <proj> [--budget 100]   encode finished 300-frame segments (CRF from META, default 24, preset slow); repeat until ENCODE DONE
  assemble <proj>                concat + AAC 128k → final/<slug>.mp4 ; duration / sync / format gates
  motion <proj> [--video f]      POST-RENDER MOTION GATE on the mp4 (content area must change within every 2-s window) + FLICKER GATE (glitch frames)
                                 + HAZE GATE (milky / washed-out frames) + LOGO-ZONE GATE (scene intruding in the brand box)
  cover <proj>                   frame 0 (the 15-frame cover) → final/<slug>_cover.jpg (720×1280, JPEG q95) — also run by deliver
  frames <proj> t [t ...]        frames extracted from the FINAL mp4 → qa/final_<t>.png (+ contact sheet)
  final-check <proj> [--video f] 60-FRAMES-PER-MINUTE (1 FRAME PER SECOND) FINAL REVIEW (MUST before delivery, v2.1.0): probes
                                 final/<slug>.mp4 (health, 720×1280, audio+video, duration), extracts max(15, round(duration)) frames uniformly
                                 0.5 s → duration−0.5 s (≈ 1 frame every second), stamps each with its exact time (mm:ss.s) →
                                 qa/final_check/f_*.jpg + qa/final_check_sheet_1.jpg, _2.jpg … (≤ 20 frames per 5×4 sheet)
                                 — a 60 s video = 60 frames = 3 sheets; read_file EVERY sheet and look at every frame
  deliver <proj>                 final/<slug>_cover.jpg + final/<slug>_narration.txt + final/CREDITS.md + summary
  pack <out.zip> [--lite]        zip the kit (no frames / segments / caches; example keeps src, brief, facts, final mp4 optional);
                                 --lite: whole kit except examples/*, plus the example's text files only
Env: GEMINI_API_KEY (outside Hark), VX_GPU=1 (local GPU flags), VX_CHANNEL=chromium.
"""
import io
import sys, os, re, json, glob, time, math, shutil, base64, hashlib, asyncio, subprocess, difflib, urllib.request, urllib.error, zipfile, datetime

KIT = os.environ.get('VX_KIT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VEND = f'{KIT}/vendor'
sys.path.insert(0, f'{VEND}/lesson-video/bin')
import lv  # noqa: E402  vendored copy of lesson-video/bin/lv.py (helpers only: sh, dur, _onset, _norm)

W, H, FPS, SR, SEG = 720, 1280, 30, 48000, 300
COVER_S = 0.5                       # §10.0: frames 0–14 = cover; story event + first word at 0.5 s (first word ≤ 0.61 s)
FIRST_WORD_MAX = 0.61
LABEL_MIN_PX = 22                   # §15b L6
# HAZE GATE (§6.8, §15b L4), luma 0–255 of the content box y 250–880. A frame is MILKY when std < HAZE_STD and mean > HAZE_MEAN;
# the gate FAILS when milky frames last ≥ HAZE_RUN s (transition flashes are shorter). Calibrated on examples/phone_camera
# (final mp4, 746 frames @10 fps): content mean 32–222, std 10–82; the only frames with std < 24 & mean > 130 are the four
# VX.flash dives (4.8 s, 18.8 s, 43.9 s, 64.5 s), each ≤ 0.5 s → pass. A whole washed-out scene (sand_to_chip 99.9999999 %) → fail.
HAZE_MEAN, HAZE_STD, HAZE_RUN = 130.0, 24.0, 0.6
# LOGO-ZONE GATE (§8.2, §8.6, §15b L5): brand box x 180–540, y 165–250 MINUS the logo's own footprint x 233–469, y 168–236.
# Per frame: share of those pixels that are bright (> 170) AND far from the zone's median (> 60) = "intrusion"; frames whose
# zone median > 170 (white flash) are skipped (the HAZE gate owns them). FAIL when intrusion ≥ ZONE_FAIL for ≥ ZONE_RUN s,
# WARN (look at those times) when ≥ ZONE_WARN for ≥ ZONE_RUN s. Calibrated on examples/phone_camera (final mp4 @5 fps):
# longest-lasting level 0.25–0.30 (1.4–2.6 s, the phone's lit rim under the logo), single-frame peak 0.45 → FAIL 0.30 (for ≥ 0.6 s).
# WARN 0.20 lists 5 runs there (1.2 s phone rim, 6.4 s lens light rays, 11.2 s, 20.4 s, 37.0 s) = the frames to LOOK at.
# Limit: thin rods/beams (< ~20–30 % of the zone) do not reach FAIL; they show up in the WARN list → look at those frames.
ZONE = (180, 165, 540, 250); LOGO_BOX = (233, 168, 469, 236)
ZONE_BRIGHT, ZONE_DIFF, ZONE_FAIL, ZONE_WARN, ZONE_RUN = 170, 60, 0.30, 0.20, 0.6
# FINAL-CHECK (v2.1.0, §14b.4 / §16.1b): owner's decision 2026-12-26 — 30 frames/min was too sparse, so BEFORE delivery the agent MUST
# look at max(15, round(duration)) frames of the FINAL mp4 = 60 frames per minute = 1 frame per second, uniformly from 0.5 s to
# duration − 0.5 s, in review sheets of ≤ 20 frames (5 columns × 4 rows). A 60 s video = 60 frames = 3 sheets.
FINAL_CHECK_PER_MIN, FINAL_CHECK_MIN, FINAL_CHECK_SHEET_MAX = 60, 15, 20
TTS_CHAIN = ['gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts']        # user decision; gemini-3.1-flash-tts-preview via --model
MALE = lv.MALE_VOICES
sh, dur = lv.sh, lv.dur

def js(d, var, files=('meta.js', 'narration.js', 'timing.js')):
    fs = ' '.join(f"require({json.dumps(os.path.join(d, f).replace(os.sep, '/'))});" for f in files if os.path.exists(os.path.join(d, f)))
    out = subprocess.run(['node', '-e', f"global.window={{}};{fs}console.log(JSON.stringify(window.{var}||null))"], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout
    return json.loads(out or 'null')
def meta(d): return js(d, 'META') or {}
def narr(d): return js(d, 'NARR') or []
def slug(d): return meta(d).get('slug') or os.path.basename(os.path.abspath(d))

# ---------------------------------------------------------------- browser
def launch_args():
    # --disable-dev-shm-usage: in Linux containers / sandboxes /dev/shm is often 64 MB — several parallel workers crashed Chromium
    # ("Target crashed"); Chromium then uses /tmp for its shared memory instead (harmless on Windows/macOS).
    a = ['--allow-file-access-from-files', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox', '--disable-dev-shm-usage']
    if os.environ.get('VX_GPU'): a += ['--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--use-gl=angle', '--use-angle=' + os.environ.get('VX_ANGLE', 'vulkan')]
    return a
async def browser(p):
    kw = {'args': launch_args()}
    if os.environ.get('VX_CHANNEL'): kw['channel'] = os.environ['VX_CHANNEL']
    return await p.chromium.launch(**kw)
async def page(d, fn, scale=1.0):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await browser(p)
        pg = await br.new_page(viewport={'width': round(W * scale), 'height': round(H * scale)})
        errs, warns = [], []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: warns.append(m.text) if m.type in ('warning', 'error') else None)
        await pg.goto(__import__('pathlib').Path(os.path.abspath(d), 'index.html').as_uri() + f'?render&scale={scale}', timeout=180000)
        await pg.evaluate('window.READY')
        r = await fn(pg)
        await br.close()
        return r, errs, warns

# ---------------------------------------------------------------- 99 visual styles (Lemo-Opuscar, v1.9)
def _styles_index():
    p = f'{KIT}/styles/index.json'
    if not os.path.exists(p): raise SystemExit('styles: styles/index.json missing — reinstall the kit')
    return json.load(open(p, encoding='utf-8'))
def _snorm(s):
    import unicodedata
    s = unicodedata.normalize('NFKC', str(s or '')).lower()
    return re.sub(r'[\s_]+', ' ', s.replace('-', ' ')).strip()
def _style_names(st):
    return [st.get('slug', ''), st.get('en', ''), st.get('cn', '')] + list(st.get('aka') or [])
def _style_hay(st):
    return _snorm(' '.join([st.get('slug', ''), st.get('en', ''), st.get('cn', ''), st.get('category_en', ''), st.get('category_cn', ''), st.get('film', ''), st.get('line', '')] + list(st.get('aka') or []) + list(st.get('uses') or [])))
def _style_exact(idx, q):
    n = _snorm(q)
    for st in idx['styles']:
        if any(_snorm(x) == n for x in _style_names(st) if x): return st
    return None
def _style_search(idx, q, cat=None):
    toks = [t for t in _snorm(q).split() if t]
    cn = _snorm(cat) if cat else ''
    out = []
    for st in idx['styles']:
        if cn and cn not in _snorm(st.get('category_en', '') + ' ' + st.get('category_cn', '')): continue
        hay = _style_hay(st); slug = _snorm(st.get('slug', ''))
        if toks and not all(t in hay for t in toks): continue
        sc = 0
        for t in toks:
            if t in slug: sc += 12
            if t in _snorm(st.get('en', '') + ' ' + st.get('cn', '')): sc += 4
        if toks and _snorm(q) in slug: sc += 25
        out.append((sc, st))
    out.sort(key=lambda x: (-x[0], int(x[1].get('num') or 999)))
    return [st for _, st in out]
def _style_args(args):
    q, cat, flags = [], None, set()
    i = 0
    while i < len(args):
        x = args[i]
        if x == '--category' and i + 1 < len(args): cat = args[i + 1]; i += 2; continue
        if x.startswith('--category='): cat = x.split('=', 1)[1]; i += 1; continue
        if x.startswith('--'): flags.add(x); i += 1; continue
        q.append(x); i += 1
    return ' '.join(q).strip(), cat, flags
def _style_show(st, path_only=False):
    fn = os.path.join(KIT, st['file'])
    if path_only: print(fn); return True
    if not os.path.exists(fn): raise SystemExit(f'style file missing: {fn}')
    print(f"=== {st.get('en', '')} · {st['slug']}" + (f" · {st['cn']}" if st.get('cn') else '') + f" · {st.get('category_en', '')} ===")
    print(f"source: Lemo-Opuscar by Lemomo (LemoLab), CC BY-NC 4.0 — see styles/NOTICE.md · file: styles/{st['slug']}/STYLE.md")
    print('VEXORA hard rules override this style: 720×1280/30fps, continuous 3D (§6.2), Vazirmatn RTL, safe zones, 15-frame cover + logo CTA, Fenrir voice, CC0/SFX bank, vx.py gates (SKILL §6d).')
    print()
    sys.stdout.write(open(fn, encoding='utf-8').read())
    return True
def cmd_style(args):
    q, cat, flags = _style_args(args)
    if not q: print('style: name a style slug or name (e.g. `vx.py style glass-product`; list with `vx.py styles`)'); return False
    idx = _styles_index(); st = _style_exact(idx, q)
    if not st:
        hits = _style_search(idx, q, cat)
        if len(hits) == 1: st = hits[0]
        else:
            if hits:
                print(f"style: '{q}' is not an exact slug/name — did you mean:")
                for h in hits[:12]: print(f"  {h['slug']:24s} {h.get('en', '')}" + (f" · {h['cn']}" if h.get('cn') else '') + f"  [{h.get('category_en', '')}]")
                print('Run `python3 bin/vx.py style <slug>` to read one.')
            else: print(f"style: no style matches '{q}' — run `python3 bin/vx.py styles` for all 99")
            return False
    return _style_show(st, '--path' in flags)
def _style_uses(st):
    return ', '.join(st.get('uses') or [])
def _style_pick_hint():
    return ("choose ONE of the 99: `python3 bin/vx.py styles` (all 99 by 15 categories) or `python3 bin/vx.py styles <keyword>` → "
            "read it with `python3 bin/vx.py style <slug>` → set `styleId: '<slug>'` in meta.js + the Style line in brief.md §0")
def cmd_styles(args):
    q, cat, flags = _style_args(args)
    idx = _styles_index()
    if '--json' in flags:
        hits = _style_search(idx, q, cat)
        print(json.dumps({'count': len(hits), 'styles': hits}, ensure_ascii=False, indent=1)); return True
    exact = _style_exact(idx, q) if q else None
    if exact and not cat and '--list' not in flags: return _style_show(exact, '--path' in flags)
    if q and not cat:
        hits = _style_search(idx, q)
        if len(hits) == 1: return _style_show(hits[0], '--path' in flags)
        if not hits: print(f"styles: no match for '{q}' — run `python3 bin/vx.py styles` for all 99"); return False
        print(f"{len(hits)} match(es) for '{q}':")
        for st in hits:
            need = ' ✦' if st.get('needs') else ''
            uses = _style_uses(st)
            print(f"  {st['slug']:24s} {st.get('en', '')}" + (f" · {st['cn']}" if st.get('cn') else '') + f"  [{st.get('category_en', '')}]{need}" + (f" — {uses}" if uses else ''))
        print("Run `python3 bin/vx.py style <slug>` to read the full STYLE.md.")
        return True
    hits = _style_search(idx, q, cat)
    if not hits: print(f"styles: no match for filter '{q}' / category '{cat or ''}'"); return False
    total = idx.get('count', len(idx['styles']))
    stars = [st['slug'] for st in hits if st.get('needs')]
    if q or cat:
        flt = ' + '.join(([f"'{q}'"] if q else []) + ([f'category {cat!r}'] if cat else []))
        print(f"{len(hits)} of {total} Lemo-Opuscar styles · filter: {flt} · CC BY-NC 4.0 (styles/NOTICE.md)")
    else:
        print(f"{total} Lemo-Opuscar styles · {len(idx.get('categories', []))} categories · CC BY-NC 4.0 (styles/NOTICE.md)")
    print('  read one: python3 bin/vx.py style <slug>  ·  filter: vx.py styles <keyword> [--category "3D & Miniature"]  ·  vx.py styles --json')
    print('  MUST: set META.styleId = \'<slug>\' in meta.js + the Style line in brief.md §0 — vx.py check/verify STYLE GATE (SKILL §6d, v2.1.1)')
    if stars: print('  ✦ needs an image generator (not bundled): ' + ', '.join(stars))
    print()
    cats = idx.get('categories') or []
    order = [c['en'] for c in cats]
    groups = {}
    for st in hits: groups.setdefault(st.get('category_en', ''), []).append(st)
    keys = [k for k in order if k in groups] + [k for k in groups if k not in order]
    for k in keys:
        c = next((c for c in cats if c['en'] == k), {'cn': '', 'count': len(groups[k])})
        print(f"{k}" + (f" · {c['cn']}" if c.get('cn') else '') + f" ({len(groups[k])})")
        for st in groups[k]:
            need = ' ✦' if st.get('needs') else ''
            uses = _style_uses(st)
            print(f"  {st['slug']:24s} {st.get('en', '')}" + (f" · {st['cn']}" if st.get('cn') else '') + (f" — {uses}" if uses else '') + need)
        print()
    return True

# ---------------------------------------------------------------- STYLE GATE (v2.1.1, SKILL §6d MUST — no default look)
STYLE_PLACEHOLDERS = {'', 'default', 'none', 'null', 'n/a', 'na', 'tbd', '-', 'empty', 'any'}
def style_gate(d):
    """META.styleId MUST be one of the 99 styles in styles/index.json (v2.1.1: every video picks a style — SKILL §6d)."""
    m = meta(d)
    idx = _styles_index()
    ok = True
    raw = m.get('styleId')
    sid = '' if raw is None else str(raw).strip()
    if 'styleId' not in m or _snorm(sid) in {_snorm(x) for x in STYLE_PLACEHOLDERS}:
        why = ('META.styleId is missing from meta.js' if 'styleId' not in m else
               ('META.styleId is empty' if not sid else f"META.styleId = {sid!r} is a placeholder (default/none)"))
        print(f'STYLE GATE: {why} — every video MUST pick one of the 99 Lemo-Opuscar styles (SKILL §6d, v2.1.1).')
        print(f'  {_style_pick_hint()}.')
        ok = False
    else:
        st = _style_exact(idx, sid)
        if not st:
            print(f"STYLE GATE: META.styleId = {sid!r} is not in styles/index.json — it MUST be one of the 99 style slugs (e.g. glass-product, teardown, dark-keynote).")
            hits = [x for x in _style_search(idx, sid) if x['slug'] != sid][:6]
            if hits: print('  did you mean: ' + ', '.join(f"{h['slug']} ({h.get('en', '')})" for h in hits))
            print(f'  {_style_pick_hint()}.')
            ok = False
        elif not os.path.exists(os.path.join(KIT, st['file'])):
            print(f"STYLE GATE: style {st['slug']!r} is in styles/index.json but {st['file']} is missing — reinstall the kit.")
            ok = False
        else:
            if sid != st['slug']:
                print(f"style: {st['slug']} · {st.get('en', '')} · {st.get('category_en', '')} (META.styleId {sid!r} resolved to the slug {st['slug']!r} — write the slug in meta.js)")
            else:
                print(f"style: {st['slug']} · {st.get('en', '')} · {st.get('category_en', '')}")
            bf = f'{d}/brief.md'
            if os.path.exists(bf):
                txt = open(bf, encoding='utf-8').read()
                mm = re.search(r'^- Style[^\n:]*:[ \t]*(\S.*)$', txt, re.M) or re.search(r'^- Opuscar style[^\n:]*:[ \t]*(\S.*)$', txt, re.M)
                if not mm:
                    print(f"warn: brief.md §0 has no filled Style line — write «{st['slug']} — why it fits this topic» beside `- Style …:` (SKILL §6d.3)")
    return ok

# ---------------------------------------------------------------- new / sync
def ss_of(d):
    """supersampling factor: frames are rendered at ss× and downscaled to 720×1280 (META.ss or VX_SS, 1–2, default 1.5)"""
    return min(2.0, max(1.0, float(os.environ.get('VX_SS') or meta(d).get('ss') or 1.5)))
def save_down(png_b64, fn):
    from PIL import Image
    im = Image.open(io.BytesIO(base64.b64decode(png_b64))).convert('RGB')
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    im.save(fn, 'JPEG', quality=95, subsampling=0)
def _lib_ignore(src, names):
    """sync_lib copies everything under lib/ except lib/vendor/ui (opt-in: `vx.py ui <proj> …` copies only what the project uses)"""
    return ['ui'] if os.path.abspath(src) == os.path.abspath(f'{KIT}/lib/vendor') else []
def sync_lib(d):
    shutil.copytree(f'{KIT}/lib', f'{d}/lib', dirs_exist_ok=True, ignore=_lib_ignore)
    os.makedirs(f'{d}/lib/brand', exist_ok=True)
    for f in ['vexora_mark_240.png', 'vexora_full_640.png']: shutil.copy(f'{KIT}/assets/brand/{f}', f'{d}/lib/brand/{f}')

# ---------------------------------------------------------------- opt-in UI / panel libraries (v1.8)
UI_LIBS = {
    'aug': ['lib/vendor/ui/augmented-ui.min.css'],                                  # propjockey/augmented-ui 2.0.0 (BSD-2-Clause): cyber/sci-fi clipped HUD frames
    'echarts': ['lib/vendor/ui/echarts.min.js'],                                   # apache/echarts 6.1.0 (Apache-2.0): animated data charts / gauges / radar / heatmaps
    'tabler': ['lib/vendor/ui/tabler.min.css'],                                    # tabler/tabler 1.8.6 (MIT): dark dashboard cards, tables, badges (LTR)
    'rtl': ['lib/vendor/ui/tabler.rtl.min.css'],                                   # Tabler RTL variant (use INSTEAD of tabler.min.css for Persian screens)
    'hljs': ['lib/vendor/ui/highlight.min.js', 'lib/vendor/ui/github-dark.min.css'],   # highlightjs/highlight.js 11.13.0 (BSD-3-Clause): code/terminal highlighting
}
def cmd_ui(d, names):
    """copy ONLY the chosen UI libs into <proj>/lib/vendor/ui and insert their tags into index.html (idempotent)"""
    pick = []
    for n in (names or []):
        n = str(n).strip().lower()
        if n == 'all': pick += ['aug', 'echarts', 'rtl', 'hljs']
        elif n == 'tabler-rtl': pick.append('rtl')
        elif n in UI_LIBS: pick.append(n)
        else: raise SystemExit(f'ui: unknown lib {n!r} (choose from: aug, echarts, tabler, rtl, hljs, all)')
    pick = list(dict.fromkeys(pick))
    if 'rtl' in pick and 'tabler' in pick:
        print('  (rtl chosen — tabler.min.css skipped: tabler.rtl.min.css is the full RTL build)'); pick.remove('tabler')
    if not pick: raise SystemExit('ui: name at least one lib: aug, echarts, tabler, rtl, hljs, all')
    os.makedirs(f'{d}/lib/vendor/ui', exist_ok=True)
    files = []
    for n in pick: files += UI_LIBS[n]
    for rel in files: shutil.copy(f'{KIT}/{rel}', f'{d}/{rel}')
    for rel in ['lib/vx_panels.css', 'lib/vx_ui.js']:
        if os.path.exists(f'{KIT}/{rel}'): shutil.copy(f'{KIT}/{rel}', f'{d}/{rel}')
    links, scripts = [], []
    if 'aug' in pick: links.append('lib/vendor/ui/augmented-ui.min.css')     # augmented-ui must load BEFORE stylesheets that use it
    if 'tabler' in pick: links.append('lib/vendor/ui/tabler.min.css')
    if 'rtl' in pick: links.append('lib/vendor/ui/tabler.rtl.min.css')
    if 'hljs' in pick: links.append('lib/vendor/ui/github-dark.min.css')
    links.append('lib/vx_panels.css')
    if 'echarts' in pick: scripts.append('lib/vendor/ui/echarts.min.js')
    if 'hljs' in pick: scripts.append('lib/vendor/ui/highlight.min.js')
    scripts.append('lib/vx_ui.js')
    idx = f'{d}/index.html'
    html = open(idx, encoding='utf-8').read() if os.path.exists(idx) else ''
    tags = [f'<link rel="stylesheet" href="{p}">' for p in links if f'href="{p}"' not in html]
    tags += [f'<script src="{p}"></script>' for p in scripts if f'src="{p}"' not in html]
    if tags:
        block = '\n' + '\n'.join(tags) + '\n'
        if '<!-- VX-UI-TAGS -->' in html: html = html.replace('<!-- VX-UI-TAGS -->', '<!-- VX-UI-TAGS -->' + block, 1)
        elif '</head>' in html: html = html.replace('</head>', block + '</head>', 1)
        else: html = block + html
        open(idx, 'w', encoding='utf-8').write(html)
    print(f'UI OK ({len(pick)} libs: {", ".join(pick)}) → {len(files) + 2} files in {d}/lib/vendor/ui + lib/; {len(tags)} tag(s) added to index.html')
    print('  CSS:', ', '.join(links)); print('  JS :', ', '.join(scripts))
    print('  next: build panels with VXU.aug/chart/grow/code/card/table/screen (SKILL §6c, docs/03)')
    return True
def cmd_new(d, o):
    if os.path.exists(f'{d}/index.html'): raise SystemExit('project exists: ' + d)
    shutil.copytree(f'{KIT}/templates/project', d, dirs_exist_ok=True); sync_lib(d)
    for s in ['audio', 'out', 'final', 'qa', 'src', 'assets/img']: os.makedirs(f'{d}/{s}', exist_ok=True)
    m = open(f'{d}/meta.js', encoding='utf-8').read(); m = re.sub(r"slug: '[^']*'", f"slug: '{o.get('slug') or os.path.basename(d)}'", m); open(f'{d}/meta.js', 'w', encoding='utf-8').write(m)
    if not os.path.exists(f'{d}/brief.md'): shutil.copy(f'{KIT}/templates/brief.md', f'{d}/brief.md')
    if not os.path.exists(f'{d}/src/facts.md'): shutil.copy(f'{KIT}/templates/facts.md', f'{d}/src/facts.md')
    print('created', d)

# ---------------------------------------------------------------- facts gate
def fnorm(s):
    import unicodedata
    s = unicodedata.normalize('NFKC', s)
    for a, b in [('ي', 'ی'), ('ك', 'ک'), ('ة', 'ه'), ('ۀ', 'ه'), ('\u200c', ' '), ('\u00a0', ' '), ('–', '-'), ('—', '-'), ('’', "'"), ('“', '"'), ('”', '"')]: s = s.replace(a, b)
    s = s.translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'))
    return re.sub(r'\s+', ' ', s).strip().lower()
def _qnorm(s):
    import unicodedata
    s = unicodedata.normalize('NFKC', s)
    for a, b in [('ي', 'ی'), ('ك', 'ک'), ('ة', 'ه'), ('ۀ', 'ه'), ('\u00a0', ' '), ('–', '-'), ('—', '-'), ('’', "'"), ('“', '"'), ('”', '"')]: s = s.replace(a, b)
    s = s.translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'))
    return re.sub(r'\s+', ' ', s).strip().lower()
def _has_qword(text, qw):
    p = _qnorm(qw)
    return bool(re.search(r'(?<![\w\u200c])' + re.escape(p) + r'(?![\w\u200c])', text))
QWORDS = ['میلیون', 'میلیارد', 'هزار', 'درصد', 'نصف', 'نیم', 'یک‌چهارم', 'یه‌چهارم', 'چهارم', 'دو برابر', 'سه برابر', 'دوبرابر', 'ثانیه', 'سال', 'متر', 'میکرون', 'نانو']
def script_report(N, brief, cta=None):
    """SCENARIO GATE, mechanical part (SKILL §4b.8, docs/01 v2.0) → (fails, warns)"""
    plain = lambda s: re.sub('[\u064B-\u065F\u0670]', '', s)
    fails, warns = [], []
    if not N: return ['narration.js is empty'], warns
    cta = len(N) - 1 if cta is None else cta
    words = [len(s.split()) for s in N]; sec = sum(words) / 2.9
    if not 30 <= sec <= 180: fails.append(f'estimated speech {sec:.0f}s, outside 30–180s')
    hook = plain(N[0])
    if re.match(r'\s*(سلام|درود|امروز|در این ویدیو|تو این ویدیو|می.?خوایم|می.?خواهیم|بریم)', hook): fails.append('hook starts with a greeting or intro')
    # v2.0 (SKILL §4.3 / §4.6): the unit is a semantic/narrative beat, NOT a word count — no hard word limit.
    # Warnings only; the 1:1 NARR[i] <-> V<i> mapping is checked below.
    if words[0] > 24: warns.append(f'hook has {words[0]} words — a hook should land in one breath')
    for i, n in enumerate(words):
        if i == cta: continue
        if n > 30: warns.append(f'item {i}: {n} words — check that it still reads as one beat')
        elif n < 4: warns.append(f'item {i}: only {n} words')
        if re.search(r'[A-Za-z]', N[i]): fails.append(f'narration item {i} contains Latin script — write it in Persian letters for TTS (§4.6)')
        if re.search(r'(می.?باشد|گردید|نمود|می.?نماید)', plain(N[i])): warns.append(f'sentence {i}: bookish wording')
    miss = [w for w in ('لایک', 'کامنت', 'فالو', 'وکسورا') if w not in plain(N[-1])]
    if miss: fails.append('CTA (last sentence) is missing: ' + '، '.join(miss))
    def field(name):
        m = re.search(r'^- ' + re.escape(name) + r'[^:\n]*:[ \t]*(\S.*)$', brief, re.M); return m.group(1) if m else ''
    for k in ('topic type', 'shape', 'spine', 'so-what', 'H1', 'H2', 'H3', 'chosen hook', 'loop', 'mute test', 'evidence check', 'critic flaws'):
        if not field(k): fails.append(f'brief.md Scenario: «{k}» is empty')
    mt = field('mute test')
    if mt and len(mt.split()) < 10: warns.append('brief.md Scenario: «mute test» is very short (< 10 words) — describe the full sound-off process')
    cf = field('critic flaws')
    if cf and len(cf.split()) < 8: warns.append('brief.md Scenario: «critic flaws» looks thin — name at least 3 concrete flaws and how they were fixed')
    sc_raw = field('scores')
    if sc_raw:
        sc = [int(x) for x in re.findall(r'(?<!\d)[1-5](?!\d)', sc_raw)]
        if sc and min(sc) < 4: fails.append('scenario self-score below 4: rewrite the script')
    for i in range(len(N)):
        if i == cta: continue
        if not re.search(r'^\|\s*V' + str(i) + r'\s*\|[^|\n]*\S[^|\n]*\|[^|\n]*\S[^|\n]*\|[^|\n]*\S[^|\n]*\|', brief, re.M):
            fails.append(f'brief.md: no complete visual row V{i} (object + action + A→B state change)')
    return fails, warns
def cmd_script(d):
    brief = open(f'{d}/brief.md', encoding='utf-8').read() if os.path.exists(f'{d}/brief.md') else ''
    N = narr(d); fails, warns = script_report(N, brief, meta(d).get('ctaIndex'))
    for w in warns: print('warn:', w)
    for f in fails: print('FAIL:', f)
    print('SCRIPT PROBLEMS' if fails else 'SCRIPT OK', f'({len(N)} sentences, ≈{sum(len(s.split()) for s in N) / 2.9:.0f}s)'); return not fails
def cmd_verify(d):
    src = ''
    for f in sorted(glob.glob(f'{d}/src/*.txt')):
        if os.path.basename(f) == 'source.txt' or os.path.basename(f).startswith('extra_'): src += '\n' + open(f, encoding='utf-8').read()
    S = fnorm(src); ok = style_gate(d)
    rows = [[x.strip() for x in l.strip().strip('|').split('|')] for l in open(f'{d}/src/facts.md', encoding='utf-8').read().splitlines() if re.match(r'^\|\s*[FR]\d', l)]
    N = narr(d); m = meta(d); cta = m.get('ctaIndex', len(N) - 1); covered = set(); claims = ''; claims_raw = ''
    for r in rows:
        if len(r) < 4: print('BAD ROW', r); ok = False; continue
        fid, sents, claim, quote = r[0], r[1], r[2], r[3]
        for x in re.findall(r'\d+', sents): covered.add(int(x))
        claims += ' ' + fnorm(claim); claims_raw += ' ' + claim
        if fid.startswith('R'): print(f'ok {fid} (rhetorical / no factual claim)'); continue
        q = fnorm(quote.strip('"«»'))
        parts = [p.strip() for p in re.split(r'\s*(?:\.\.\.|…)\s*', q) if p.strip()]
        miss = [p for p in parts if p not in S]
        if not parts: print('EMPTY QUOTE', fid); ok = False
        elif miss: print(f'NOT IN SOURCE {fid}: {miss[0][:100]!r}'); ok = False
        else: print(f'ok {fid}')
    for i, t in enumerate(N):
        if i == cta: continue
        if i not in covered: print(f'SENTENCE {i} NOT COVERED by any facts row (add F-row with a quote, or R-row if it states no fact): {t[:60]}'); ok = False
        nt = fnorm(t)
        qt = _qnorm(t)
        claims_num = re.sub(r'(?<=\d),(?=\d{3}\b)', '', claims)
        for x in re.findall(r'\d+(?:[.,]\d+)?', nt):
            xn = re.sub(r'(?<=\d),(?=\d{3}\b)', '', x)
            if xn not in claims_num and x not in claims: print(f'NUMBER NOT IN FACTS: {x} in sentence {i}'); ok = False
        claims_q = _qnorm(claims_raw)
        for qw in QWORDS:
            if _has_qword(qt, qw) and not _has_qword(claims_q, qw) and fnorm(qw) not in claims: print(f'QUANTITY WORD NOT IN FACTS: «{qw}» in sentence {i}'); ok = False
    print('VERIFY', 'OK' if ok else 'PROBLEMS', f'({len(rows)} rows, {len(N)} sentences)'); return ok

# ---------------------------------------------------------------- images / assets
def write_img_js(d, name, path):
    b = open(path, 'rb').read(); jsf = f'{d}/assets/img/{name}.js'
    open(jsf, 'w', encoding='utf-8').write(f"(window.WV_IMG=window.WV_IMG||{{}})[{json.dumps(name)}]='{base64.b64encode(b).decode()}';\n")
    idx = f'{d}/assets/vx_index.js'; cur = []
    if os.path.exists(idx):
        mm = re.search(r'VX_ASSET_FILES=(\[.*?\]);', open(idx, encoding='utf-8').read(), re.S); cur = json.loads(mm.group(1)) if mm else []
    rel = f'assets/img/{name}.js'
    if rel not in cur: cur.append(rel)
    open(idx, 'w', encoding='utf-8').write('window.VX_ASSET_FILES=' + json.dumps(cur) + ';\n')
def add_credit(d, kind, name, entry):
    p = f'{d}/assets/vx_credits.json'; c = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    c.setdefault(kind, {})[name] = entry; json.dump(c, open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
def cmd_photo(d, ident, o):
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    if not ident.startswith('polyhaven:'): raise SystemExit('photo: use polyhaven:<hdri-id> (CC0) or `img` for a local file')
    i = ident.split(':', 1)[1]
    UA = {'User-Agent': 'Mozilla/5.0 vexora-short/1.0'}
    f = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{i}', headers=UA), timeout=40))
    url = f['tonemapped']['url']; cache = os.path.expanduser('~/.cache/vexora-short'); os.makedirs(cache, exist_ok=True)
    fn = f'{cache}/{i}_tonemapped.jpg'
    if not os.path.exists(fn):
        open(fn + '.part', 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300).read()); os.replace(fn + '.part', fn)
    im = Image.open(fn).convert('RGB'); w, h = im.size
    x0, y0, x1, y1 = [float(v) for v in (o.get('crop') or '0.5,0.3,0.8,0.6').split(',')]
    c = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    tw = int(o.get('w', 1024)); c = c.resize((tw, round(c.height * tw / c.width)), Image.LANCZOS)
    name = o.get('name') or 'photo'; out = f'{d}/assets/img/{name}.jpg'; os.makedirs(os.path.dirname(out), exist_ok=True); c.save(out, quality=92)
    write_img_js(d, name, out)
    add_credit(d, 'images', name, {'title': f'{i} (tonemapped HDRI crop)', 'author': 'Poly Haven', 'license': 'CC0-1.0', 'page': f'https://polyhaven.com/a/{i}', 'file': out})
    print('PHOTO OK', out, c.size)
def cmd_img(d, path, o):
    from PIL import Image
    name = o.get('name') or os.path.splitext(os.path.basename(path))[0]
    lic = o.get('license') or ''
    if not re.match(r'(?i)^(cc0|public.?domain|cc-by(-\d\.\d)?|own|generated)$', lic): raise SystemExit('img: --license must be CC0 / public-domain / CC-BY / own / generated')
    im = Image.open(path).convert('RGB'); out = f'{d}/assets/img/{name}.jpg'; os.makedirs(os.path.dirname(out), exist_ok=True); im.save(out, quality=92)
    write_img_js(d, name, out); add_credit(d, 'images', name, {'title': name, 'author': o.get('author', '?'), 'license': lic, 'page': o.get('source', ''), 'file': out})
    print('IMG OK', out, im.size)

# ---------------------------------------------------------------- TTS (one call) + alignment
def tts_call(text, voice, model):
    body = {'contents': [{'parts': [{'text': text}]}], 'generationConfig': {'responseModalities': ['AUDIO'],
            'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}}
    h = {'Content-Type': 'application/json'}
    if os.environ.get('GEMINI_API_KEY'): h['x-goog-api-key'] = os.environ['GEMINI_API_KEY']
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(), headers=h)
    with urllib.request.urlopen(req, timeout=600) as r: dj = json.load(r)
    part = dj['candidates'][0]['content']['parts'][0]['inlineData']
    return base64.b64decode(part['data']), part['mimeType']
def cmd_tts(d, model=None, voice=None):
    m = meta(d); N = narr(d); voice = voice or m.get('voice') or 'Fenrir'
    if voice not in MALE: raise SystemExit(f'{voice} is not a male prebuilt voice: {MALE}')
    chain = [model] if model else ([m['ttsModel']] if m.get('ttsModel') else []) + [x for x in TTS_CHAIN if x != m.get('ttsModel')]
    style = (m.get('style') or '').strip()
    body = '\n'.join(N)
    text = (style + '\n' + body) if style else body
    os.makedirs(f'{d}/audio', exist_ok=True); log = f'{d}/audio/tts_log.json'; L = json.load(open(log, encoding='utf-8')) if os.path.exists(log) else []
    for mdl in chain:
        hsh = hashlib.md5((mdl + '|' + voice + '|' + text).encode()).hexdigest()
        out = f'{d}/audio/narration_{hsh[:10]}.wav'
        if os.path.exists(out):
            shutil.copy(out, f'{d}/audio/narration.wav'); print('TTS cached', mdl, voice, f'{dur(out):.1f}s'); return True
        for att in range(3):
            try:
                print(f'TTS call: model {mdl}, voice {voice}, {len(body.split())} words (+style prompt)', flush=True)
                data, mime = tts_call(text, voice, mdl); L.append({'t': time.time(), 'model': mdl, 'voice': voice, 'ok': True})
                tmp = out + '.in'; open(tmp, 'wb').write(data)
                if 'wav' in mime.lower(): inp = ['-i', tmp]
                else:
                    r = re.search(r'rate=(\d+)', mime); inp = ['-f', 's16le', '-ar', r.group(1) if r else '24000', '-ac', '1', '-i', tmp]
                sh(['ffmpeg', '-v', 'error', '-y', *inp, '-af', lv.TRIM, '-ar', str(SR), '-ac', '1', out]); os.remove(tmp)
                shutil.copy(out, f'{d}/audio/narration.wav'); json.dump(L, open(log, 'w', encoding='utf-8'), indent=1)
                json.dump({'model': mdl, 'voice': voice, 'style': style, 'hash': hsh}, open(f'{d}/audio/tts_used.json', 'w', encoding='utf-8'), indent=1)
                print(f'TTS OK model {mdl} voice {voice} {dur(out):.1f}s'); return True
            except urllib.error.HTTPError as e:
                msg = e.read().decode('utf-8', 'replace'); L.append({'t': time.time(), 'model': mdl, 'voice': voice, 'ok': False, 'code': e.code, 'msg': msg[:300]}); json.dump(L, open(log, 'w', encoding='utf-8'), indent=1)
                if e.code in (404, 400): print(f'TTS {mdl}: HTTP {e.code} {msg[:300]} -> next model'); break
                if e.code == 429:
                    low = msg.lower()
                    if 'per day' in low or 'perday' in low or att >= 2:
                        print(f'TTS {mdl}: HTTP 429 quota exhausted {msg[:300]} -> next model'); break
                    rd = re.search(r'"retryDelay":\s*"(\d+)', msg)
                    w = int(rd.group(1)) + 3 if rd else 30
                    print(f'TTS {mdl}: HTTP 429 rate-limited, waiting {w}s ({att + 1}/3)...', flush=True); time.sleep(w); continue
                if e.code in (401, 403): raise SystemExit(f'AUTH ERROR {e.code}: bind the Gemini key (header x-goog-api-key) {msg[:200]}')
                print('TTS transient', e.code, msg[:200]); time.sleep(8 * (att + 1))
            except Exception as e:
                print('TTS error', repr(e)[:200]); time.sleep(8 * (att + 1))
    raise SystemExit('TTS FAILED on every model in the chain (quota?). Voice-less fallback: not allowed for VEXORA by default — tell the user.')

def _windows(audio, sr=16000, target=24.0):
    """split points at quiet moments near every `target` seconds (so whisper runs in resumable pieces)"""
    import numpy as np
    fr = int(.02 * sr); e = np.array([np.sqrt(np.mean(audio[i:i + fr] ** 2) + 1e-12) for i in range(0, len(audio), fr)])
    cuts = [0]; n = len(audio) / sr
    while n - cuts[-1] / sr > target * 1.4:
        c = cuts[-1] / sr + target; lo, hi = int((c - 3) / .02), int((c + 3) / .02)
        k = lo + int(np.argmin(e[lo:hi])); cuts.append(k * fr)
    cuts.append(len(audio)); return [(cuts[i], cuts[i + 1]) for i in range(len(cuts) - 1)]
def cmd_align(d, budget=95):
    import numpy as np
    from faster_whisper import WhisperModel
    t0 = time.time(); m = meta(d); N = narr(d); wav = f'{d}/audio/narration.wav'
    if not N: raise SystemExit('narration.js is empty — write window.NARR first')
    if not os.path.exists(wav): raise SystemExit('run tts first')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; clip = len(audio) / 16000
    hsh = hashlib.md5(raw).hexdigest(); cf = f'{d}/audio/whisper.json'
    C = json.load(open(cf, encoding='utf-8')) if os.path.exists(cf) else {}
    if C.get('hash') != hsh: C = {'hash': hsh, 'win': _windows(audio), 'done': {}}
    model = None
    for k, (a, b) in enumerate(C['win']):
        if str(k) in C['done']: continue
        if time.time() - t0 > budget: json.dump(C, open(cf, 'w', encoding='utf-8')); print(f'ALIGN PARTIAL {len(C["done"])}/{len(C["win"])} windows — run align again'); return False
        model = model or WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 2)
        segs, _ = model.transcribe(audio[a:b], language=m.get('lang', 'fa'), word_timestamps=True, vad_filter=False, beam_size=1, condition_on_previous_text=False)
        C['done'][str(k)] = [[w.word, round(a / 16000 + w.start, 3), round(a / 16000 + w.end, 3)] for sg in segs for w in (sg.words or [])]
        json.dump(C, open(cf, 'w', encoding='utf-8')); print(f'  window {k + 1}/{len(C["win"])} ({a / 16000:.1f}–{b / 16000:.1f}s) {len(C["done"][str(k)])} words  [{time.time() - t0:.0f}s]', flush=True)
    ac, at, ae = [], [], []
    for k in range(len(C['win'])):
        for w, ws, we in C['done'][str(k)]:
            n = lv._norm(w)
            for i, ch in enumerate(n): ac.append(ch); at.append(ws + (we - ws) * i / max(1, len(n))); ae.append(we)
    words = [(si, w) for si, s in enumerate(N) for w in s.split() if lv._norm(w)]
    R = ''.join(lv._norm(w) for _, w in words)
    sm = difflib.SequenceMatcher(None, R, ''.join(ac), autojunk=False); r2a = [None] * len(R)
    for bl in sm.get_matching_blocks():
        for j in range(bl.size): r2a[bl.a + j] = bl.b + j
    ratio = sum(x is not None for x in r2a) / max(1, len(R))
    ts, te, pos = [], [], 0
    for _, w in words:
        n = lv._norm(w); idx = [r2a[pos + j] for j in range(len(n)) if r2a[pos + j] is not None]
        # ignore isolated stray matches (single chars far away): need ≥ 40 % of the word's chars
        ok_ = len(idx) >= max(1, .4 * len(n)) and (not ts or ts[-1] is None or at[idx[0]] >= ts[-1] - .3)
        ts.append(at[idx[0]] if ok_ else None); te.append(ae[idx[-1]] if ok_ else None); pos += len(n)
    if ratio < .5:
        tot = max(1, len(R)); acc = 0; ts, te = [], []
        for _, w in words: ts.append(clip * acc / tot); acc += len(lv._norm(w)); te.append(clip * acc / tot)
    for arr in (ts, te):
        for i in range(len(arr)):
            if arr[i] is None:
                prev = next((arr[j] for j in range(i - 1, -1, -1) if arr[j] is not None), None); nxt = next((arr[j] for j in range(i + 1, len(arr)) if arr[j] is not None), None)
                arr[i] = prev if nxt is None else (nxt if prev is None else (prev + nxt) / 2)
                if arr[i] is None: arr[i] = 0.0
        for i in range(1, len(arr)): arr[i] = max(arr[i], arr[i - 1])
    # spoken style prompt / junk before the first sentence -> trim it off (Gemini TTS sometimes reads the directive aloud):
    #  (1) a leading run of ≥ 3 Latin-script words in the transcript, (2) leading matches of sentence 0 followed by a > 1.2 s jump,
    #  (3) any other leading junk: with language='fa' Whisper often TRANSLITERATES spoken English into Persian letters
    #      (e.g. «سیی، این اینورجیدیک…», so lat < 3) and short junk (< 0.8 s) slips past (1)/(2) — both are caught below by
    #      the late first matched Persian word (`first > .25 s`)
    allw = [x for k in range(len(C['win'])) for x in C['done'][str(k)]]; lat = 0; fa_start = 1e9
    for w, ws, we in allw:
        if re.search(r'[A-Za-z]', w) and not re.search(r'[\u0600-\u06FF]', w): lat += 1; lat_end = we
        elif re.search(r'[\u0600-\u06FF]', w):
            if lat >= 3: fa_start = ws; break
            lat = 0
    n0 = len([w for w in N[0].split() if lv._norm(w)])
    for i in range(min(n0 - 1, 6)):
        if ts[i + 1] - ts[i] > 1.2: ts[:i + 1] = [ts[i + 1] - .25 * (i + 1 - j) for j in range(i + 1)]
    first = ts[0]
    if lat >= 3: first = min(max(first, lat_end + .05), fa_start)   # never cut into the first Persian word
    trim = 0.0
    if first > .25:   # cut just before the first STRONG onset near the first matched Persian word (skips a breath / leading junk)
        xa = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; fr16 = 320
        en = np.array([np.sqrt(np.mean(xa[i:i + fr16] ** 2) + 1e-12) for i in range(0, len(xa), fr16)]); pk = np.percentile(en, 95)
        loud = en > .25 * pk
        if lat >= 3:   # Latin run found: wider window from the first Persian word after it
            k0 = int(max(0, first - .9) / .02); k1 = min(len(en) - 1, int((first + .3) / .02))
        else:          # transliterated / short junk: tight window right around the first matched Persian word onset
            k0 = max(0, int((first - 0.35) / 0.02)); k1 = min(len(en) - 1, int((first + 0.15) / 0.02))
        on = [k for k in range(max(1, k0), k1) if loud[k] and not loud[max(0, k - 7):k].any()]   # onsets after a ≥ .14 s quiet
        pick = [k for k in on if k * .02 <= first + .05]
        onset = pick[-1] if pick else (on[0] if on else next((k for k in range(k0, k1) if loud[k]), None))
        if onset is not None and onset <= k0 + 2 and k0 > 0 and loud[k0 - 1]:
            # the window opens mid-speech (char alignment landed late): back up to the onset after the last real pause (≥ .4 s)
            # so the cut never lands inside the first sentence
            j = k0
            while j > 0:
                if loud[j - 1]: j -= 1; continue
                p = j
                while p > 0 and not loud[p - 1]: p -= 1
                if (j - p) * .02 >= .4: onset = j; break
                j = p
        elif onset is None:
            onset = next((k for k in range(k1, min(len(en) - 1, k1 + 15)) if loud[k]), None)
        trim = max(0.0, (onset * .02 if onset is not None else first) - .08)
    if trim:
        print(f'WARN {trim:.2f}s before the first sentence was trimmed (leading silence / style prompt / junk read aloud)')
        for arr in (ts, te):
            for i in range(len(arr)): arr[i] = max(arr[i], first)
    # tighten: pauses longer than META.maxPause (default .38 s) are shortened; then META.tempo (atempo, pitch kept)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{trim:.3f}', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32)
    fr = int(.02 * SR); e = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2) + 1e-12) for i in range(0, len(x), fr)])
    quiet = e < max(1e-4, .025 * np.percentile(e, 95)); maxp = float(m.get('maxPause', .38)); keep = []; i = 0; cur = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            L = (j - i) * .02
            if L > maxp and i > 0 and j < len(quiet):
                keep.append((cur, i * .02 + maxp / 2)); cur = j * .02 - maxp / 2
            i = j
        else: i += 1
    keep.append((cur, len(x) / SR))
    parts = [x[int(a * SR):int(b * SR)].copy() for a, b in keep]; xf = int(.01 * SR)
    for pp in parts:
        if len(pp) > 2 * xf: pp[:xf] *= np.linspace(0, 1, xf); pp[-xf:] *= np.linspace(1, 0, xf)
    y = np.concatenate(parts); starts = np.cumsum([0] + [b - a for a, b in keep])
    def tmap(t):
        t = t - trim
        for (a, b), s0 in zip(keep, starts):
            if t <= b: return s0 + max(0.0, t - a)
        return starts[-1]
    tempo = float(m.get('tempo', 1.0))
    y.astype(np.float32).tofile(f'{d}/audio/_v.f32')
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f'{d}/audio/_v.f32', '-af', f'atempo={tempo:.4f}', '-ar', str(SR), '-ac', '1', f'{d}/audio/voice_src.wav'])
    os.remove(f'{d}/audio/_v.f32')
    # v1.3: the timeline starts with the 15-frame COVER (§10.0); the voice is placed at cover + META.lead (first word ≈ 0.55 s)
    cover = float(m.get('cover', COVER_S)); clip = dur(f'{d}/audio/voice_src.wav'); lead = cover + float(m.get('lead', .03)); sents = []; k = 0
    removed = (len(x) / SR) - len(y) / SR
    for si, s in enumerate(N):
        ws = []
        for w in s.split():
            if not lv._norm(w): continue
            a_ = tmap(ts[k]) / tempo; b_ = max(tmap(te[k]) / tempo, a_ + .08)
            ws.append({'w': w, 't': round(lead + a_, 3), 'e': round(lead + b_, 3)}); k += 1
        sents.append({'s': ws[0]['t'], 'e': ws[-1]['e'], 'words': ws})
    # snap each sentence start to the speech onset just before it (char-level alignment tends to land late)
    yv = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/audio/voice_src.wav', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout, np.float32)
    ev = np.array([np.sqrt(np.mean(yv[i:i + 320] ** 2) + 1e-12) for i in range(0, len(yv), 320)]); pk = np.percentile(ev, 95)
    on = [k * .02 for k in range(7, len(ev)) if ev[k] > .25 * pk and max(ev[k - 7:k - 1]) < .08 * pk]   # onset after ≥ 0.12 s of near-silence
    first_on = next((k * .02 for k in range(len(ev)) if ev[k] > .25 * pk), None)
    if first_on is not None and (not on or on[0] > first_on): on.insert(0, first_on)
    for i, sn in enumerate(sents):
        t = sn['s'] - lead; c = [o for o in on if t - .6 <= o <= t + .05]
        if c:
            nt = round(lead + max(0.0, c[0] - .03), 3)
            if (i == 0 or nt > sents[i - 1]['words'][-1]['t']) and nt < sn['words'][0]['t']: sn['words'][0]['t'] = nt; sn['s'] = nt
    for i in range(len(sents) - 1): sents[i]['e'] = min(sents[i]['e'], sents[i + 1]['s'] - .02)
    total = round(lead + clip + .6, 3)
    open(f'{d}/timing.js', 'w', encoding='utf-8').write('window.VX_TIMING=' + json.dumps({'cover': cover, 'lead': round(lead, 3), 'trim': round(trim, 3), 'tempo': tempo, 'pauses_removed': round(removed, 3), 'voice': round(clip, 3), 'ratio': round(ratio, 3), 'total': total, 'sents': sents}, ensure_ascii=False) + ';\n')
    for i, s in enumerate(sents): print(f'  S{i:02d} {s["s"]:6.2f}–{s["e"]:6.2f}  {len(s["words"]):2d} words  {N[i][:46]}')
    print(f'ALIGN {"OK" if ratio >= .6 else "LOW"} ratio {ratio:.2f}, voice {clip:.2f}s (trimmed {trim:.2f}s, pauses −{removed:.2f}s, tempo {tempo}), {len(N)} sentences, content ≈ {sents[-1]["s"]:.1f}s')
    return True

# ---------------------------------------------------------------- check (gates)
# LABEL AUDIT (v2.1.0, injected into `check`): samples every label across its whole solid life [t0, t1] (0.2 s step) and reports
#   clamp > 40 px / anchor off-screen (label clamped to the frame edge), boxes outside the safe box, in the IG button column,
#   overlapping the brand HUD, the active subtitle, the cover title, or ANOTHER label on screen at the same time;
#   then reads the WebGL canvas behind each label box (labels hidden) to WARN when the keyword sits on busy scene edges.
LABEL_AUDIT_JS = r"""(() => {
  const S = window.VX_SCALE || 1, st = document.getElementById('stage').getBoundingClientRect();
  const nm = s => String(s).replace(/<[^>]+>/g, '').slice(0, 40);
  const boxOf = e => { const r = e.getBoundingClientRect(); return { x0: (r.left - st.left) / S, y0: (r.top - st.top) / S, x1: (r.right - st.left) / S, y1: (r.bottom - st.top) / S }; };
  const rectOf = (cx, cy, w, h) => ({ x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 });
  const inter = (a, b) => { if (!a || !b) return null; const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); return (ix > 2 && iy > 2) ? { ix: Math.round(ix), iy: Math.round(iy) } : null; };
  const bt = b => `${Math.round(b.x0)},${Math.round(b.y0)}–${Math.round(b.x1)},${Math.round(b.y1)}`;
  const out = { measures: [], issues: [], warnBusy: [] };
  for (const L of VXL.list) out.measures.push(VXL.measure(L, Math.max(L.t0 + .6, (L.t0 + L.t1) / 2)));
  seek(Math.min(2.5, Math.max(.6, OUTRO0 * .5)));
  const hudBoxes = [...VX.el.hud.children].map(boxOf).filter(b => b.x1 > b.x0);
  const hudUnion = hudBoxes.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }), hudBoxes[0] || { x0: 0, y0: 0, x1: 0, y1: 0 });
  out.hudBox = hudUnion;
  const coverBoxes = [];
  if (window.VXC && VXC.o) { const r0 = VXC.report(); if (r0 && r0.active) [r0.title_box, r0.sub_box].forEach((b, i) => { if (b) coverBoxes.push(Object.assign({ name: i ? 'cover-sub' : 'cover-title' }, b)); }); }
  const subEl = VX.el.subs.children[1], subWrap = VX.el.subs.children[0];
  const subsOn = () => parseFloat(getComputedStyle(subWrap).opacity || '1') > 0.05 && subEl.textContent.trim().length > 0;
  const BTN = { x0: SAFE.rightCol, y0: SAFE.rightColTop }, SB = VXL.BOX || { x0: 34, x1: 686, y0: 250, y1: 880 };
  const isOn = (L, t) => t >= L.t0 - .02 && t <= L.t1 + .4, isSolid = (L, t) => t >= L.t0 + .05 && t <= L.t1;
  const add = (kind, key, t, msg) => out.issues.push({ kind, key, t: +t.toFixed(2), msg });
  const samples = new Set();
  for (const L of VXL.list) for (let t = Math.max(COVER, L.t0); t <= L.t1 + .02; t += 0.2) samples.add(+t.toFixed(2));
  for (const t of [...samples].sort((a, b) => a - b)) {
    seek(t);
    const placed = VXL.list.filter(L => isOn(L, t)).map(L => { const m = VXL.measure(L, t); const pbox = rectOf(m.x, m.y, m.w, m.h), box = (m.vb ? { x0: m.vb.x0, y0: m.vb.y0, x1: m.vb.x1, y1: m.vb.y1 } : pbox); return { text: nm(L.text), L, m, pbox, box, vis: m.onscreen !== false && m.op > 0.25 }; });
    for (let i = 0; i < placed.length; i++) {
      const a = placed[i];
      if (isSolid(a.L, t) && a.m.op > 0.25) {
        if (a.m.clamp > 40 || a.m.onscreen === false) add('anchor', a.text, t, (a.m.onscreen === false ? `«${a.text}» anchor off-screen (${a.m.ax},${a.m.ay}); label clamped ${a.m.clamp}px at (${a.m.x},${a.m.y}) — end it earlier (t1) or keep its anchor on screen` : `«${a.text}» label pushed ${a.m.clamp}px by the safe box (anchor on screen at ${a.m.ax},${a.m.ay}, label at ${a.m.x},${a.m.y}) — change off / anchor / t1`));
        const b = a.box, pb = a.pbox;
        if (pb.x0 < SB.x0 - 1 || pb.x1 > SB.x1 + 1 || pb.y0 < SB.y0 - 1 || pb.y1 > SB.y1 + 1) add('outside', a.text, t, `«${a.text}» box ${bt(pb)} outside the label safe box x${SB.x0}–${SB.x1} y${SB.y0}–${SB.y1}`);
        if (b.x1 > BTN.x0 && b.y1 > BTN.y0) add('button', a.text, t, `«${a.text}» box ${bt(b)} enters the IG button column (x>${BTN.x0}, y>${BTN.y0})`);
        if (inter(b, hudUnion)) add('hud', a.text, t, `«${a.text}» box ${bt(b)} overlaps the brand HUD ${bt(hudUnion)}`);
        if (subsOn()) { const sb = boxOf(subEl), ov = inter(b, sb); if (ov) add('sub', a.text, t, `«${a.text}» box ${bt(b)} overlaps the subtitle box ${bt(sb)} (${ov.ix}×${ov.iy}px)`); }
        if (t < COVER + .35) for (const cb of coverBoxes) if (inter(b, cb)) add('cover', a.text + cb.name, t, `«${a.text}» box ${bt(b)} overlaps ${cb.name} ${bt(cb)}`);
        for (let j = i + 1; j < placed.length; j++) { const o = placed[j]; if (!o.vis) continue; const ov = inter(b, o.box); if (ov) add('overlap', [a.text, o.text].sort().join(' × '), t, `«${a.text}» × «${o.text}» overlap ${ov.ix}×${ov.iy}px at ${t.toFixed(1)}s (boxes ${bt(b)} / ${bt(o.box)})`); }
      }
    }
  }
  const cv = document.querySelector('#gl canvas');
  if (cv) {
    const sx = cv.width / W, sy = cv.height / H;
    for (const L of VXL.list) {
      const t = Math.max(L.t0 + .6, (L.t0 + L.t1) / 2); seek(t); const m = VXL.measure(L, t);
      VX.el.lbl.style.visibility = 'hidden';
      const x0 = Math.round((m.x - m.w / 2) * sx), y0 = Math.round((m.y - m.h / 2) * sy), gw = Math.max(8, Math.round(m.w * sx)), gh = Math.max(8, Math.round(m.h * sy));
      const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d');
      try { g.drawImage(cv, x0, y0, gw, gh, 0, 0, gw, gh); } catch (e) { VX.el.lbl.style.visibility = ''; continue; }
      const im = g.getImageData(0, 0, gw, gh).data, Lm = new Float32Array(gw * gh);
      for (let i = 0; i < gw * gh; i++) Lm[i] = 0.299 * im[i * 4] + 0.587 * im[i * 4 + 1] + 0.114 * im[i * 4 + 2];
      let mean = 0; for (const v of Lm) mean += v; mean /= Lm.length; let vr = 0; for (const v of Lm) vr += (v - mean) * (v - mean); const std = Math.sqrt(vr / Lm.length);
      let e = 0; for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (Math.max(Math.abs(Lm[i + 1] - Lm[i - 1]), Math.abs(Lm[i + gw] - Lm[i - gw])) > 35) e++; }
      VX.el.lbl.style.visibility = '';
      const edge = e / (gw * gh);
      if (edge >= 0.035 || std >= 12) out.warnBusy.push({ text: nm(L.text), t: +t.toFixed(2), edge: +edge.toFixed(3), std: +std.toFixed(1), mean: +mean.toFixed(1) });
    }
  }
  return out;
})()"""

def cmd_check(d, quiet=False):
    style_ok = style_gate(d)
    async def f(pg):
        rep = await pg.evaluate('VX_REPORT()')
        cam = await pg.evaluate("""(()=>{const out=[];for(let t=0;t<=CONTENT_END;t+=0.1){const c=VX3.camState(t);if(c)out.push([t,c.p,c.l,c.fov]);}return out})()""")
        la = await pg.evaluate(LABEL_AUDIT_JS)
        subs = await pg.evaluate("""(()=>{const out=[];const el=VX.el.subs.children[1];for(const c of HUD.chunks){seek((c.t0+c.t1)/2);const r=el.getBoundingClientRect();out.push({t:+((c.t0+c.t1)/2).toFixed(2),top:Math.round(r.top/VX_SCALE),bottom:Math.round(r.bottom/VX_SCALE),h:Math.round(r.height/VX_SCALE),txt:el.textContent.slice(0,40)})}return out})()""")
        hud = await pg.evaluate("""(()=>{seek(Math.min(2.5, Math.max(.6, OUTRO0*.5)));const r=[...VX.el.hud.children].map(e=>e.getBoundingClientRect());return {top:Math.min(...r.map(x=>x.top))/VX_SCALE,bottom:Math.max(...r.map(x=>x.bottom))/VX_SCALE}})()""")
        return rep, cam, la, subs, hud
    (rep, cam, la, subs, hud), errs, warns = asyncio.run(page(d, f, .5))
    ok = True; N = narr(d)
    print(f"total {rep['total']:.2f}s  sentences {rep['nsent']}  outro at {rep['outro0']:.2f}s  {'(ESTIMATED timing: run tts+align)' if rep['estimated'] else ''}")
    if errs: print('JS ERRORS:', errs[:5]); ok = False
    cw = [w for w in warns if 'CUE MISSING' in w]
    if cw: print('CUE MISSING:', cw[:10]); ok = False
    other = [w for w in warns if 'CUE MISSING' not in w]
    if other: print('console:', other[:6])
    # COVER GATE (§7.5, §10.0, §10.1): 15-frame cover present, title 2–6 words / Vazirmatn 900 / ≥ 56 px / ≤ 2 lines, inside the
    # centre 720×960 (y 160–1120) and the safe zones (below the brand y ≥ 250, above y 1055, x 34–686, clear of the right button
    # column); first spoken word 0.5–0.61 s
    cv, cov = rep.get('coverInfo') or {}, float(rep.get('cover') or 0)
    if abs(cov - COVER_S) > 1e-6: print(f'COVER GATE: META.cover = {cov} s; MUST be {COVER_S} s (15 frames)'); ok = False
    if not cv.get('active'): print('COVER GATE: no cover — call VXC.cover({title, shot, …}) at the end of STORY.build()'); ok = False
    else:
        tb, sb = cv['title_box'], cv.get('sub_box')
        prob = []
        if not 2 <= cv['words'] <= 6: prob.append(f"title has {cv['words']} words (2–6)")
        if cv['size'] < 56: prob.append(f"title {cv['size']}px < 56px")
        if str(cv['weight']) != '900': prob.append(f"title weight {cv['weight']} ≠ 900")
        if cv['lines'] > 2: prob.append(f"title wraps to {cv['lines']} lines (max 2)")
        for nm, b in [('title', tb), ('subtitle', sb)]:
            if not b: continue
            if b['y0'] < 250 or b['y1'] > 1055: prob.append(f"{nm} y {b['y0']}–{b['y1']} outside 250–1055 (brand zone / IG bottom UI)")
            if b['y0'] < 160 or b['y1'] > 1120: prob.append(f"{nm} outside the centre 720×960 (y 160–1120)")
            if b['x0'] < 34 or b['x1'] > 686: prob.append(f"{nm} x {b['x0']}–{b['x1']} outside 34–686")
            if b['y1'] > 640 and b['x1'] > 636: prob.append(f"{nm} enters the IG button column (x > 636, y > 640)")
        if cv.get('sub_lines', 0) > 1: prob.append(f"subtitle wraps to {cv['sub_lines']} lines (max 1)")
        for x in prob: print('COVER GATE:', x); ok = False
        print(f"cover: «{cv['title']}» {cv['words']} words, {cv['size']:.0f}px/{cv['weight']}, {cv['lines']} line(s), box x {tb['x0']}–{tb['x1']} y {tb['y0']}–{tb['y1']}"
              + (f", sub y {sb['y0']}–{sb['y1']}" if sb else '') + f"; camera blend {cv.get('move')} s")
    fw = rep.get('firstWord')
    if fw is None or not (COVER_S - 1e-3 <= fw <= FIRST_WORD_MAX): print(f'COVER GATE: first word at {fw} s; MUST be {COVER_S}–{FIRST_WORD_MAX} s (META.lead / align)'); ok = False
    else: print(f"first word {fw:.2f}s, voice placed at {rep.get('voiceAt')}s (timeline shift {rep.get('tshift')}s)")
    # BEAT GATE: every content sentence has a visual event at its start; no gap > 2.2 s between visual events; first story event
    # at the end of the cover (0.5 s, tolerance −0.02…+0.1 s); no story event inside the cover
    B = sorted(rep['beats'], key=lambda b: b['t']); S = rep['sents']; cta = rep['cta']; end = rep['outro0']
    for i, s in enumerate(S):
        if i == cta: continue
        hit = [b for b in B if b['i'] == i and s['s'] - .35 <= b['t'] <= s['s'] + .6]
        if not hit: print(f'BEAT GATE: sentence {i} ({s["s"]:.2f}s) has no visual event at its start: {N[i][:50]}'); ok = False
    ts = [cov] + [b['t'] for b in B if cov <= b['t'] <= end] + [end]
    gaps = [(ts[k], ts[k + 1]) for k in range(len(ts) - 1) if ts[k + 1] - ts[k] > 2.2]
    for a, b in gaps: print(f'BEAT GATE: {b - a:.2f}s without a visual event ({a:.2f}–{b:.2f}s)'); ok = False
    early = [b for b in B if b['t'] < cov - .02]
    if early: print(f"BEAT GATE: {len(early)} story event(s) inside the cover (< {cov} s): {[(b['t'], b['label'][:30]) for b in early[:4]]}"); ok = False
    if not B or not (cov - .02 <= B[0]['t'] <= cov + .1): print(f"BEAT GATE: first story event at {B[0]['t'] if B else None} s; MUST be at {cov} s (right after the cover)"); ok = False
    print(f'beats: {len(B)} events, max gap {max(b - a for a, b in zip(ts, ts[1:])):.2f}s')
    # CAMERA GATE: the camera always moves (position or aim), never a frozen frame
    slow = []
    for (t0, p0, l0, f0), (t1, p1, l1, f1) in zip(cam, cam[1:]):
        dd = math.dist(p0, l0) or 1
        v = (math.dist(p0, p1) + .5 * math.dist(l0, l1)) / (t1 - t0) / dd + abs(f1 - f0) / (t1 - t0) / 30
        if v < .004: slow.append(round(t0, 1))
    if slow: print(f'CAMERA GATE: camera (almost) static at {slow[:12]}{"…" if len(slow) > 12 else ""}'); ok = False
    else: print(f'camera: moving everywhere ({len(cam)} samples)')
    # LABEL GATE (v2.1.0): mid-time clamp / size per label, then the lifetime audit over the whole solid life [t0, t1] — clamp ≤ 40 px,
    # anchor on screen, box inside the safe box, clear of the IG button column / brand HUD / active subtitle / cover title, and no two
    # labels on screen at the same time may overlap (the engine declutters vertically; anything left fails here).
    for L in la['measures']:
        flag = ''
        if L['clamp'] > 40 or L.get('onscreen') is False:
            why = 'anchor off-screen' if L.get('onscreen') is False else 'label pushed by the safe box'
            flag = f'  <-- CLAMPED {L["clamp"]}px ({why}: anchor at {L["ax"]},{L["ay"]} — re-aim the camera, change off or end the label earlier)'; ok = False
        small = [f'{k} {L[k]:.0f}px' for k in ('fs', 'sfs') if L.get(k) is not None and L[k] < LABEL_MIN_PX]
        if small: flag += f'  <-- LABEL SIZE {", ".join(small)} < {LABEL_MIN_PX}px (§15b L6)'; ok = False
        if not quiet or flag: print(f"label «{L['text']}» t={L['t']:.1f} at ({L['x']},{L['y']}) {L['w']}×{L['h']}{flag}")
    ISS_TAG = {'anchor': 'LABEL GATE', 'overlap': 'LABEL OVERLAP', 'hud': 'LABEL HUD OVERLAP', 'sub': 'LABEL SUBTITLE OVERLAP',
               'button': 'LABEL BUTTON COLUMN', 'outside': 'LABEL SAFE BOX', 'cover': 'LABEL COVER OVERLAP'}
    grouped = {}
    for x in la.get('issues', []): grouped.setdefault((x['kind'], x['key']), []).append(x)
    for (kind, key), xs in sorted(grouped.items(), key=lambda kv: kv[1][0]['t']):
        xs.sort(key=lambda z: z['t']); t0_, t1_ = xs[0]['t'], xs[-1]['t']
        span = f't={t0_:.1f}s' + (f'–{t1_:.1f}s ({len(xs)} samples)' if len(xs) > 1 else '')
        print(f"{ISS_TAG.get(kind, 'LABEL GATE')}: {xs[0]['msg']}  [{span}]"); ok = False
    for w in la.get('warnBusy', []):
        print(f"warn: LABEL BUSY BACKGROUND: «{w['text']}» at {w['t']:.1f}s sits on scene edges (edge {w['edge']:.3f}, std {w['std']:.1f}) — look at that frame or move the label off the object (off / t0–t1)")
    if la['measures'] and la.get('issues'):
        print(f"label gate: {len(la['measures'])} labels audited over their whole life (0.2 s step); {len(la['issues'])} problem sample(s)")
    elif la['measures']: print(f"label gate: {len(la['measures'])} labels OK across their whole life (0.2 s step; no clamp/overlap)")
    # SAFE ZONES: top HUD below 165 px, subtitles above 1055 px, ≤ 2 lines
    if hud['top'] < 165: print(f'SAFE ZONE: top HUD at {hud["top"]:.0f}px is under the Instagram top UI'); ok = False
    for s in subs:
        if s['bottom'] > 1055 or s['h'] > 112: print(f"SUBTITLE PROBLEM t={s['t']} bottom {s['bottom']} height {s['h']} «{s['txt']}»"); ok = False
    print(f"subtitles: {len(subs)} chunks, max height {max((s['h'] for s in subs), default=0)}px, lowest bottom {max((s['bottom'] for s in subs), default=0)}px; HUD top {hud['top']:.0f}px")
    ok = ok and style_ok
    print('CHECK', 'OK' if ok else 'PROBLEMS'); return ok

# ---------------------------------------------------------------- stills / preview
def cmd_still(d, ts, scale=1.0, sub='', prefix='still'):
    os.makedirs(f'{d}/qa/{sub}', exist_ok=True)
    async def f(pg):
        out = []
        for t in ts:
            await pg.evaluate(f'seek({float(t)})'); fn = f'{d}/qa/{sub}{prefix}_{float(t):06.2f}.png'; await pg.screenshot(path=fn); out.append(fn)
        return out
    r, errs, _ = asyncio.run(page(d, f, scale))
    if errs: print('JS errors', errs[:3])
    for x in r: print(x)
    return r
def sheet(files, out, cols=5, w=216):
    from PIL import Image, ImageDraw
    if not files: return
    ims = [Image.open(f).convert('RGB') for f in files]; h = round(ims[0].height * w / ims[0].width)
    rows = math.ceil(len(ims) / cols); c = Image.new('RGB', (cols * w, rows * (h + 22)), (20, 20, 24)); dr = ImageDraw.Draw(c)
    for k, (im, f) in enumerate(zip(ims, files)):
        x, y = (k % cols) * w, (k // cols) * (h + 22); c.paste(im.resize((w, h)), (x, y + 22)); dr.text((x + 4, y + 4), os.path.basename(f)[:34], fill=(230, 230, 230))
    c.save(out); print('sheet', out)
def _resumable_stills(d, times, sub, scale, budget, tag='f'):
    os.makedirs(f'{d}/qa/{sub}', exist_ok=True); t0 = time.time()
    todo = [t for t in times if not os.path.exists(f'{d}/qa/{sub}/{tag}_{t:07.2f}.jpg')]
    if todo:
        async def f(pg):
            n = 0
            for t in todo:
                if time.time() - t0 > budget: break
                await pg.evaluate(f'seek({t})'); await pg.screenshot(path=f'{d}/qa/{sub}/{tag}_{t:07.2f}.jpg', type='jpeg', quality=88); n += 1
            return n
        n, errs, _ = asyncio.run(page(d, f, scale))
        if errs: print('JS errors', errs[:3])
        print(f'{n} stills in {time.time() - t0:.0f}s')
    left = [t for t in times if not os.path.exists(f'{d}/qa/{sub}/{tag}_{t:07.2f}.jpg')]
    return left
def page_report(d):
    async def f(pg): return await pg.evaluate('VX_REPORT()')
    r, errs, _ = asyncio.run(page(d, f, .25)); return r
def cmd_beatstills(d, budget=100):
    rep = page_report(d)
    ts = sorted(set(round(min(rep['total'] - .05, b['t'] + .45), 2) for b in rep['beats'])) + [round(rep['outro0'] + x, 2) for x in (.5, 1.2, 2.4)] + [round(rep['total'] - .1, 2)]
    left = _resumable_stills(d, ts, 'beats', .5, budget)
    if left: print(f'{len(left)} beat stills left: run again'); return False
    fs = sorted(glob.glob(f'{d}/qa/beats/*.jpg'))
    for k in range(0, len(fs), 15): sheet(fs[k:k + 15], f'{d}/qa/beats_sheet_{k // 15}.png')
    print('BEATSTILLS DONE', len(fs)); return True
def motion_from_frames(frames, step, end, thr=2.2, win=2.0):
    """frames: list of (t, gray np array of the content area). A 2-s window is DEAD when the content barely changes in it."""
    import numpy as np
    bad = []; mins = []
    k = max(1, round(win / step))
    for i in range(k, len(frames)):
        t = frames[i][0]
        if t > end: break
        ch = max(float(np.mean(np.abs(frames[j][1] - frames[i - k][1]))) for j in range(i - k + 1, i + 1))
        mins.append(ch)
        if ch < thr: bad.append(round(t - win, 2))
    return bad, (min(mins) if mins else 0)
def load_gray(fn, box):
    import numpy as np
    from PIL import Image
    im = Image.open(fn).convert('L'); w, h = im.size
    return np.asarray(im.crop((0, int(box[0] * h), w, int(box[1] * h))).resize((90, 100)), float)
BOX = (250 / H, 880 / H)    # content area between logo and subtitles

# ---------------------------------------------------------------- HAZE + LOGO-ZONE gates (shared by preview and motion)
def _runs(flags, ts, step):
    """[(t_start, length_s)] of consecutive True flags (each sample covers `step` s)"""
    out, i = [], 0
    while i < len(flags):
        if flags[i]:
            j = i
            while j < len(flags) and flags[j]: j += 1
            out.append((round(ts[i], 2), round((j - i) * step, 2))); i = j
        else: i += 1
    return out
def haze_stats(gray_full):
    """gray_full: 2-D luma array of a whole frame (any scale) → (mean, std) of the content box y 250–880"""
    import numpy as np
    h = gray_full.shape[0]; c = gray_full[int(BOX[0] * h):int(BOX[1] * h)]
    return float(np.mean(c)), float(np.std(c))
def haze_gate(stats, ts, step, end, start=0.0):
    """stats: [(mean, std)] per sample. Returns (ok, milky runs, worst sample)"""
    sel = [(t, m, sd) for t, (m, sd) in zip(ts, stats) if start <= t <= end]
    flags = [m > HAZE_MEAN and sd < HAZE_STD for _, m, sd in sel]
    runs = _runs(flags, [t for t, _, _ in sel], step)
    bad = [r for r in runs if r[1] >= HAZE_RUN - 1e-6]
    worst = min(sel, key=lambda x: x[2] - (x[1] - HAZE_MEAN) / 10) if sel else None
    return not bad, bad, runs, worst
def zone_mask(w, h):
    import numpy as np
    sx, sy = w / W, h / H; m = np.zeros((h, w), bool)
    m[int(ZONE[1] * sy):int(ZONE[3] * sy), int(ZONE[0] * sx):int(ZONE[2] * sx)] = True
    m[int(LOGO_BOX[1] * sy):int(LOGO_BOX[3] * sy), int(LOGO_BOX[0] * sx):int(LOGO_BOX[2] * sx)] = False
    return m
def zone_score(gray_full, mask):
    import numpy as np
    v = gray_full[mask]; med = float(np.median(v))
    if med > ZONE_BRIGHT: return 0.0          # full-frame flash: not an intrusion (HAZE gate)
    return float(np.mean((v > ZONE_BRIGHT) & (np.abs(v - med) > ZONE_DIFF)))
def zone_gate(scores, ts, step, end, start=0.0):
    sel = [(t, x) for t, x in zip(ts, scores) if start <= t <= end]
    tt = [t for t, _ in sel]
    fail = [r for r in _runs([x >= ZONE_FAIL for _, x in sel], tt, step) if r[1] >= ZONE_RUN - 1e-6]
    warn = [r for r in _runs([x >= ZONE_WARN for _, x in sel], tt, step) if r[1] >= ZONE_RUN - 1e-6]
    top = sorted(sel, key=lambda x: -x[1])[:5]
    return not fail, fail, warn, top
def report_haze_zone(tag, stats, zs, ts, step, end):
    hok, hbad, hruns, worst = haze_gate(stats, ts, step, end)
    print(f"{tag} HAZE: milky = luma mean > {HAZE_MEAN:.0f} & std < {HAZE_STD:.0f} (content box), fail when ≥ {HAZE_RUN}s; "
          + (f"lowest-contrast sample {worst[0]:.2f}s mean {worst[1]:.0f} std {worst[2]:.1f}; " if worst else '')
          + ('OK' + (f' (short milky blips, e.g. flashes: {hruns[:8]})' if hruns else '') if hok else f'HAZE at {hbad[:12]} (start s, length s) → lower envIntensity / bloom / fog, darker background'))
    zok, zfail, zwarn, top = zone_gate(zs, ts, step, end)
    print(f"{tag} LOGO-ZONE: intrusion share in brand box x{ZONE[0]}–{ZONE[2]} y{ZONE[1]}–{ZONE[3]} (minus logo), fail ≥ {ZONE_FAIL} for ≥ {ZONE_RUN}s; "
          f"top {[(round(t, 2), round(x, 2)) for t, x in top]}; "
          + ('OK' if zok else f'INTRUSION at {zfail[:12]} → re-frame the camera / end the rod or beam below y 250')
          + (f'; LOOK AT (≥ {ZONE_WARN}): {zwarn[:12]}' if zwarn else ''))
    return hok and zok
def cmd_preview(d, fps=2.0, scale=.5, budget=100):
    rep = page_report(d); total = rep['total']
    ts = [round(i / fps, 2) for i in range(int(total * fps) + 1)]
    left = _resumable_stills(d, ts, 'preview', scale, budget, 'p')
    if left: print(f'PREVIEW: {len(left)} frames left — run again'); return False
    fs = [f'{d}/qa/preview/p_{t:07.2f}.jpg' for t in ts]
    for k in range(0, len(fs), 20): sheet(fs[k:k + 20], f'{d}/qa/preview_sheet_{k // 20}.png', cols=10, w=144)
    fr = [(t, load_gray(f, BOX)) for t, f in zip(ts, fs)]
    bad, mn = motion_from_frames(fr, 1 / fps, rep['outro0'])
    print(f'PRE-RENDER MOTION: weakest 2-s window change {mn:.2f}', 'OK' if not bad else f'DEAD windows starting at {bad}')
    import numpy as np
    from PIL import Image
    full = [np.asarray(Image.open(f).convert('L'), float) for f in fs]; msk = zone_mask(full[0].shape[1], full[0].shape[0])
    hz = report_haze_zone('PRE-RENDER', [haze_stats(g) for g in full], [zone_score(g, msk) for g in full], ts, 1 / fps, rep['outro0'])
    return not bad and hz

# ---------------------------------------------------------------- music + mix
def cmd_music(d, what, o):
    import numpy as np
    os.makedirs(f'{d}/audio', exist_ok=True)
    if what.startswith('oga:'):
        sl = what[4:]; url = f'https://opengameart.org/content/{sl}'
        from bs4 import BeautifulSoup
        html = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 vexora-short'}), timeout=40).read().decode('utf-8', 'replace')
        soup = BeautifulSoup(html, 'html.parser')
        lic_div = soup.select_one('.field-name-field-art-licenses')
        lic_txt = lic_div.get_text(' ', strip=True) if lic_div else ''
        if not re.search(r'\bCC0\b', lic_txt) or re.search(r'\b(BY|GPL|OGA)\b', lic_txt): raise SystemExit(f'LICENCE REJECTED: page says «{lic_txt.strip()}» (only CC0 accepted)')
        ext_rank = {'wav': 0, 'flac': 1, 'ogg': 2, 'mp3': 3}
        files = sorted(set(
            a['href'] for a in soup.select('a[href]')
            if re.match(r'^https://opengameart\.org/sites/default/files/(?!styles/)[^"\'<> ]+\.(?:mp3|ogg|wav|flac)$', a['href'], re.I)
            and '/audio_preview/' not in a['href']
        ), key=lambda u: (ext_rank.get(u.rsplit('.', 1)[1].lower(), 9), u))
        if not files: raise SystemExit('no audio file on the page')
        author_el = soup.select_one('.field-name-author-submitter a[href^="/users/"]')
        author = author_el['href'].rsplit('/', 1)[-1] if author_el else '?'
        title_el = soup.find('title')
        title = title_el.get_text(strip=True).split('|')[0].strip() if title_el else sl
        f = files[0]; ext = f.rsplit('.', 1)[1]; src = f'{d}/audio/music_src.{ext}'
        open(src, 'wb').write(urllib.request.urlopen(urllib.request.Request(f, headers={'User-Agent': 'Mozilla/5.0 vexora-short'}), timeout=120).read())
        sh(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ar', str(SR), '-ac', '2', f'{d}/audio/music.wav'])
        add_credit(d, 'music', 'music', {'title': title, 'author': author, 'license': 'CC0-1.0 (verified on the page: ' + lic_txt.strip() + ')', 'page': url, 'file': f, 'checked': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%MZ')})
        print(f'MUSIC OK {title} by {author} CC0 {dur(d + "/audio/music.wav"):.1f}s  ({url})')
    elif what == 'gen':
        gen_music(f'{d}/audio/music.wav', int(o.get('seed', 7)), float(o.get('bpm', 96)), float(o.get('dur', 200)))
        add_credit(d, 'music', 'music', {'title': 'procedural ambient pad (vexora-short bin/vx.py gen_music)', 'author': 'generated in code', 'license': 'no third-party rights (generated)', 'page': '', 'file': 'audio/music.wav'})
        print('MUSIC OK generated', f'{dur(d + "/audio/music.wav"):.1f}s')
    else: raise SystemExit('music: oga:<slug> or gen')
def gen_music(out, seed=7, bpm=96, length=200.0):
    """calm ambient pad + soft pulse, deterministic: Am–F–C–G, 4 bars each chord, detuned saws through a moving low-pass"""
    import numpy as np
    r = np.random.default_rng(seed); n = int(length * SR); t = np.arange(n) / SR; L = np.zeros(n); Rr = np.zeros(n)
    beat = 60 / bpm; bar = 4 * beat; prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    seg = int(2 * bar * SR)
    for k in range(0, n, seg):
        ch = prog[(k // seg) % 4]; a, b = k, min(n, k + seg + int(SR * 1.5)); tt = t[a:b] - t[a]
        env = np.minimum(1, tt / 1.2) * np.exp(-np.maximum(0, tt - 2 * bar) * 3)
        for m_ in ch + [ch[0] - 12]:
            for det in (-.07, .0, .06):
                f = hz(m_) * 2 ** (det / 12); ph = r.random() * 6.28
                s = (2 * ((f * tt + ph / 6.28) % 1) - 1) * .5 + np.sin(2 * np.pi * f * tt + ph) * .6
                pan = .5 + .35 * np.sin(ph)
                L[a:b] += s * env * (1 - pan) * .06; Rr[a:b] += s * env * pan * .06
    def lpf(x, fc=1100.0):   # zero-phase 2nd-order low-pass in the frequency domain (no scipy needed)
        X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))
    L, Rr = lpf(L), lpf(Rr)
    # soft pulse: sub kick on beats 1 and 3, shaker 16ths very low
    for k in range(int(length / beat)):
        i = int(k * beat * SR)
        if k % 2 == 0:
            tt = np.arange(int(.35 * SR)) / SR; kk = np.sin(2 * np.pi * (48 + 60 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9) * .22
            L[i:i + len(kk)] += kk[:max(0, n - i)]; Rr[i:i + len(kk)] += kk[:max(0, n - i)]
        for q in range(4):
            j = i + int(q * beat / 4 * SR); tt = np.arange(int(.05 * SR)) / SR; hs = r.standard_normal(len(tt)) * np.exp(-tt * 90) * (.018 if q % 2 else .01)
            hs = np.diff(np.concatenate([[0], hs])); L[j:j + len(hs)] += hs[:max(0, n - j)] * .8; Rr[j:j + len(hs)] += hs[:max(0, n - j)]
    x = np.stack([L, Rr], 1); x /= np.max(np.abs(x)) + 1e-9; x *= .8
    (x * 32767).astype(np.int16).tofile(out + '.raw')
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', out + '.raw', out]); os.remove(out + '.raw')

def ensure_sfx():
    import numpy as np
    out = f'{KIT}/assets/sfx'; os.makedirs(out, exist_ok=True); r = np.random.default_rng(11); t = lambda s: np.arange(int(s * SR)) / SR
    def save(name, x):
        p = f'{out}/{name}.wav'
        if os.path.exists(p): return
        x = np.clip(x / (np.max(np.abs(x)) + 1e-9) * .9, -1, 1); (x * 32767).astype(np.int16).tofile(p + '.raw')
        sh(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', p + '.raw', p]); os.remove(p + '.raw')
    x = t(.09); n = r.standard_normal(len(x)); save('shutter', np.concatenate([n[:len(x) // 3] * np.exp(-x[:len(x) // 3] * 160), np.zeros(int(.03 * SR)), n[:len(x) // 2] * np.exp(-x[:len(x) // 2] * 110) * .8]))
    x = t(.12); save('blip', np.sin(2 * np.pi * (1500 + 900 * x / .12) * x) * np.exp(-x * 30))
    x = t(1.2); save('shimmer', sum(np.sin(2 * np.pi * f * x + r.random() * 6) * np.exp(-x * 2.6) for f in (1318, 1760, 2093, 2637)) * np.minimum(1, x / .02))
    x = t(.7); n = r.standard_normal(len(x)); k = np.cumsum(n); k -= np.convolve(k, np.ones(300) / 300, 'same'); save('zap', k * np.sin(np.pi * x / .7) ** 3)
    return sorted(glob.glob(f'{out}/*.wav'))
GAIN = {'whoosh': .30, 'pop': .30, 'tick': .20, 'boom': .40, 'chime': .20, 'riser': .22, 'waves': .06, 'swish': .20, 'shutter': .45, 'blip': .16, 'shimmer': .16, 'zap': .2}

def cmd_mix(d):
    import numpy as np
    ensure_sfx()
    async def f(pg): return await pg.evaluate("({sfx:window.SFX||[],total:TOTAL,outro0:OUTRO0,cover:COVER,voiceAt:VOICE_AT,s0:S(0)})")
    r, errs, _ = asyncio.run(page(d, f, .25))
    if errs: raise SystemExit('JS errors: ' + str(errs))
    m = meta(d); tm = js(d, 'VX_TIMING'); total = r['total']; n = int(total * SR)
    rd = lambda p, ch=1: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True).stdout, np.float32)
    # voice: loudnorm alone, placed at VOICE_AT = cover + META.lead (the page computes it; old timing.js is shifted by the engine).
    # The first COVER seconds (15 frames) hold no voice and no music: silence + the cover riser tail only (§10.0).
    sh(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/audio/voice_src.wav', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), '-ac', '1', f'{d}/audio/voice_norm.wav'])
    vat = float(r['voiceAt']); cov = float(r.get('cover') or 0)
    v0 = rd(f'{d}/audio/voice_norm.wav'); lead = int(vat * SR); v = np.zeros(n, np.float32); seg = v0[:max(0, n - lead)]; v[lead:lead + len(seg)] = seg
    # music: skip leading silence, loop with crossfade, gain, duck under the voice
    mus = np.zeros((n, 2), np.float32); mc = m.get('music') or {}
    if os.path.exists(f'{d}/audio/music.wav'):
        x = rd(f'{d}/audio/music.wav', 2).reshape(-1, 2)
        e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(2400) / 2400, 'same')); st = int(np.argmax(e > .02 * e.max())); x = x[st + int(float(mc.get('offset', 0)) * SR):]
        xf = int(1.5 * SR)
        while len(x) < n + xf:
            y = x[-xf:] * np.linspace(1, 0, xf)[:, None] + x[:xf] * np.linspace(0, 1, xf)[:, None]; x = np.concatenate([x[:-xf], y, x[xf:]])
        x = x[:n].copy(); x /= (np.sqrt(np.mean(x ** 2)) + 1e-9)          # unit RMS, then gain in dB
        g = 10 ** (float(mc.get('gain_db', -21)) / 20)
        env = np.sqrt(np.convolve(v ** 2, np.ones(int(.05 * SR)) / int(.05 * SR), 'same')); act = (env > .02).astype(np.float32)
        # attack 80 ms, release 450 ms smoothing of the duck
        sm_ = np.zeros_like(act); a_, r_ = np.exp(-1 / (.08 * SR)), np.exp(-1 / (.45 * SR)); acc = 0.0
        step = 64
        for i in range(0, n, step):
            target = act[i:i + step].max(); co = a_ if target > acc else r_; acc = target + (acc - target) * co ** step; sm_[i:i + step] = acc
        duck = 10 ** (float(mc.get('duck_db', -9)) * sm_ / 20)
        fade = np.ones(n, np.float32); c0 = int(cov * SR); fi = int(.4 * SR); fo = int(1.4 * SR)
        fade[:c0] = 0; fade[c0:c0 + fi] = np.linspace(0, 1, len(fade[c0:c0 + fi])); fade[-fo:] = np.linspace(1, 0, fo)   # music starts after the cover
        o0 = int(r['outro0'] * SR); lift = np.ones(n, np.float32); lift[o0:] = 1.35          # music rises a little under the outro
        mus = x * (g * duck * fade * lift)[:, None]
    else: print('WARN no audio/music.wav: run `music` (CC0 track or gen)')
    # SFX cue sheet from the page
    sfx = np.zeros(n, np.float32); bank = {}
    for ev in r['sfx']:
        k = ev['kind']
        if k not in bank:
            p = f'{d}/assets/sfx/{k}.wav' if os.path.exists(f'{d}/assets/sfx/{k}.wav') else f'{KIT}/assets/sfx/{k}.wav'
            if not os.path.exists(p): print('WARN unknown sfx', k); continue
            bank[k] = rd(p)
        s = bank[k] * GAIN.get(k, .2) * float(ev.get('gain', 1))
        if ev['t'] < 0: s = s[int(-ev['t'] * SR):]          # cue before 0 s (cover riser ending at COVER): play only its tail
        i = int(max(0, ev['t']) * SR); sg = s[:max(0, n - i)]; sfx[i:i + len(sg)] += sg
    mix = mus + (v + sfx)[:, None]
    pk = np.max(np.abs(mix)); mix *= min(1.0, .93 / (pk + 1e-9))
    mix.astype(np.float32).tofile(f'{d}/audio/mix.f32')
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', f'{d}/audio/mix.f32', '-c:a', 'pcm_s16le', f'{d}/audio/mix.wav']); os.remove(f'{d}/audio/mix.f32')
    on = lv._onset(f'{d}/audio/voice_norm.wav') + vat; exp = float(r['s0'])
    print(f"sfx {len(r['sfx'])} events; music {'yes' if mus.any() else 'NO'}; voice onset {on:.2f}s vs first word {exp:.2f}s")
    if abs(on - exp) > .4: raise SystemExit('SYNC ERROR: voice onset vs alignment differ by %.2fs' % (on - exp))
    print('MIX OK', f'{dur(d + "/audio/mix.wav"):.2f}s (page total {total:.2f}s)')

# ---------------------------------------------------------------- chunked render
async def _work(d, frames, deadline):
    from playwright.async_api import async_playwright
    fdir = f'{d}/out/frames'; os.makedirs(fdir, exist_ok=True); done = 0; t0 = time.time()
    async with async_playwright() as p:
        ss = ss_of(d); br = await browser(p); pg = await br.new_page(viewport={'width': round(W * ss), 'height': round(H * ss)})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(__import__('pathlib').Path(os.path.abspath(d), 'index.html').as_uri() + f'?render&scale={ss}', timeout=180000); await pg.evaluate('window.READY')
        cdp = await pg.context.new_cdp_session(pg)
        for n in frames:
            if time.time() > deadline: break
            fn = f'{fdir}/{n:06d}.jpg'
            if os.path.exists(fn): continue
            await pg.evaluate(f'seek({n / FPS})')
            if abs(ss - 1.0) < 1e-6 or os.environ.get('VX_FAST_SS') == '1':
                r = await cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 95})
                open(fn + '.tmp', 'wb').write(base64.b64decode(r['data']))
            else:
                r = await cdp.send('Page.captureScreenshot', {'format': 'png'})
                save_down(r['data'], fn + '.tmp')
            os.replace(fn + '.tmp', fn); done += 1
        await br.close()
    el = time.time() - t0
    print(f'worker: {done} frames in {el:.0f}s ({el / max(1, done):.2f} s/frame incl. load) errors: {errs[:2]}', flush=True)
def total_frames(d):
    p = f'{d}/out/plan.json'
    if not os.path.exists(p):
        rep = page_report(d); os.makedirs(f'{d}/out', exist_ok=True); json.dump({'total': rep['total']}, open(p, 'w', encoding='utf-8'))
    return int(round(json.load(open(p, encoding='utf-8'))['total'] * FPS))
def missing(d, F):
    fdir, sdir = f'{d}/out/frames', f'{d}/out/segs'
    have = set(int(x[:-4]) for x in os.listdir(fdir) if x.endswith('.jpg')) if os.path.exists(fdir) else set(); enc = set()
    for s in glob.glob(f'{sdir}/s*.mp4'):
        a = int(os.path.basename(s)[1:7]); enc |= set(range(a, min(F, a + SEG)))
    return [n for n in range(F) if n not in have and n not in enc]
def cmd_chunk(d, budget=100, workers=2):
    t0 = time.time(); F = total_frames(d); miss = missing(d, F)
    if not miss: print(f'FRAMES DONE {F}'); return True
    k = max(1, min(workers, len(miss))); deadline = t0 + budget
    parts = [[n for j, n in enumerate(miss) if (j // 6) % k == i] for i in range(k)]
    procs = []
    for i, prt in enumerate(parts):
        lf = f'{d}/out/_w{i}.json'; json.dump(prt, open(lf, 'w', encoding='utf-8')); procs.append(subprocess.Popen([sys.executable, __file__, '_work', d, lf, str(deadline)]))
    for p in procs: p.wait()
    left = missing(d, F); print(f'{F - len(left)}/{F} frames ready, {len(left)} left ({time.time() - t0:.0f}s)')
    if not left: print('FRAMES DONE')
    return not left
def cmd_encode(d, budget=100):
    t0 = time.time(); F = total_frames(d); fdir, sdir = f'{d}/out/frames', f'{d}/out/segs'; os.makedirs(sdir, exist_ok=True); todo = 0
    crf = str(meta(d).get('crf', 24))
    for a in range(0, F, SEG):
        b = min(F, a + SEG); out = f'{sdir}/s{a:06d}.mp4'
        if os.path.exists(out): continue
        if not all(os.path.exists(f'{fdir}/{n:06d}.jpg') for n in range(a, b)) or time.time() - t0 > budget - 45: todo += 1; continue
        _vf = 'scale=720:1280:flags=lanczos:in_range=full:out_range=tv,format=yuv420p' if os.environ.get('VX_FAST_SS') == '1' else 'scale=in_range=full:out_range=tv'
        _vcodec = ['-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', crf, '-b:v', '0', '-pix_fmt', 'yuv420p', '-color_range', 'tv'] if os.environ.get('VX_NVENC') == '1' else ['-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-color_range', 'tv']
        sh(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-start_number', str(a), '-i', f'{fdir}/%06d.jpg', '-frames:v', str(b - a),
            '-vf', _vf, *_vcodec, '-r', str(FPS), out + '.tmp.mp4'])
        nf = int(sh(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out + '.tmp.mp4']).strip().strip(','))
        if nf != b - a: raise SystemExit(f'segment {a}: {nf} frames, expected {b - a}')
        os.replace(out + '.tmp.mp4', out)
        if not os.environ.get('VX_KEEP_FRAMES'):
            for n in range(a, b): os.remove(f'{fdir}/{n:06d}.jpg')
        print('encoded', os.path.basename(out), nf, 'frames', flush=True)
    print('ENCODE DONE' if not todo else f'{todo} segment(s) still need frames/encoding'); return not todo
def cmd_assemble(d):
    F = total_frames(d); s = slug(d); sdir = f'{d}/out/segs'; os.makedirs(f'{d}/final', exist_ok=True)
    segs = [f'{sdir}/s{a:06d}.mp4' for a in range(0, F, SEG)]; miss = [x for x in segs if not os.path.exists(x)]
    if miss: raise SystemExit(f'missing segments {miss[:4]}')
    open(f'{d}/out/list.txt', 'w', encoding='utf-8').write(''.join(f"file '{os.path.abspath(x)}'\n" for x in segs))
    sh(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{d}/out/list.txt', '-c', 'copy', f'{d}/out/video.mp4'])
    out = f'{d}/final/{s}.mp4'
    import tempfile
    _fd, _tmp_final = tempfile.mkstemp(prefix=f'_vx_{s}_', suffix='.mp4'); os.close(_fd)
    try:
        sh(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/out/video.mp4', '-i', f'{d}/audio/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', str(SR),
            '-shortest', '-movflags', '+faststart', _tmp_final])
        shutil.move(_tmp_final, out); os.chmod(out, 0o644)   # mkstemp creates 0600 — the delivered mp4 must be world-readable
    except Exception:
        if os.path.exists(_tmp_final): os.remove(_tmp_final)
        raise
    pr = json.loads(sh(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', out]))
    v = [x for x in pr['streams'] if x['codec_type'] == 'video'][0]; a = [x for x in pr['streams'] if x['codec_type'] == 'audio'][0]
    od = float(pr['format']['duration']); exp = F / FPS
    print(f"final {od:.2f}s (expected {exp:.2f}s) video {v['codec_name']} {v['width']}x{v['height']} {v['pix_fmt']} {v['r_frame_rate']} | audio {a['codec_name']} {a['sample_rate']} Hz {int(a.get('bit_rate', 0)) // 1000} kb/s")
    bad = []
    if (v['width'], v['height']) != (W, H): bad.append('size')
    if v['codec_name'] != 'h264' or v['pix_fmt'] != 'yuv420p' or v['r_frame_rate'] != '30/1': bad.append('video format')
    if a['codec_name'] != 'aac': bad.append('audio codec')
    if od < exp - .3: bad.append('short')
    on_f, on_m = lv._onset(out), lv._onset(f'{d}/audio/mix.wav')
    print(f'audio onset final {on_f:.2f}s vs mix {on_m:.2f}s')
    if abs(on_f - on_m) > .1: bad.append('audio shifted by mux')
    if bad: raise SystemExit('ASSEMBLE PROBLEMS: ' + ', '.join(bad))
    print('ASSEMBLE OK', out, f'{os.path.getsize(out) / 1e6:.1f} MB')
def cmd_motion(d, video=None):
    import numpy as np
    video = video or f'{d}/final/{slug(d)}.mp4'; rep_end = None
    try: rep_end = page_report(d)['outro0']
    except Exception: pass
    fps = 10; w, h = 90, 160
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps={fps},scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(float)
    y0, y1 = int(BOX[0] * h), int(BOX[1] * h)
    fr = [(i / fps, arr[i, y0:y1]) for i in range(len(arr))]
    end = rep_end if rep_end else len(arr) / fps
    bad, mn = motion_from_frames(fr, 1 / fps, end)
    act = [float(np.mean(np.abs(fr[i][1] - fr[i - 5][1]))) for i in range(5, len(fr)) if fr[i][0] <= end]
    print(f'POST-RENDER MOTION ({video}): weakest 2-s window {mn:.2f}; 0.5-s change median {np.median(act):.2f}, min {min(act):.2f}')
    print('MOTION', 'OK' if not bad else f'DEAD windows from {bad[:12]}')
    # FLICKER GATE (every frame): short runs (≤ 8 frames) that jump > 40/255 away from two similar bracketing frames = render glitch
    # (black/white frames from a lost WebGL context, a stateful worker, an object crossing the camera's near plane). Flashes ramp, so they pass.
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'scale=36:64,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    a2 = np.frombuffer(raw, np.uint8).reshape(-1, 64, 36).astype(float); v = a2[:, int(BOX[0] * 64):int(BOX[1] * 64)].mean(axis=(1, 2)); glitch = []
    for i in range(1, len(v) - 1):
        for L in range(1, 9):
            j = i + L
            if j >= len(v): break
            if abs(v[i - 1] - v[j]) < 20 and all(abs(v[k] - v[i - 1]) > 40 and abs(v[k] - v[j]) > 40 for k in range(i, j)): glitch.append((i, L)); break
    print('FLICKER', 'OK' if not glitch else 'GLITCH frames (start, len): ' + str(glitch[:20]) + ' → delete out/frames of those ranges, re-render (segments: delete s<300·k>.mp4)')
    # HAZE (content box, 10 fps, 180×320) + LOGO-ZONE (full-res crop of the brand box, 5 fps)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=10,scale=180:320,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    a3 = np.frombuffer(raw, np.uint8).reshape(-1, 320, 180).astype(float); ts3 = [i / 10 for i in range(len(a3))]
    hstats = [haze_stats(g) for g in a3]
    x0, y0, x1, y1 = ZONE
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps=5,format=gray,crop={x1 - x0}:{y1 - y0}:{x0}:{y0}', '-f', 'rawvideo', '-'], capture_output=True).stdout
    a4 = np.frombuffer(raw, np.uint8).reshape(-1, y1 - y0, x1 - x0).astype(float); ts4 = [i / 5 for i in range(len(a4))]
    zm = zone_mask(W, H)[y0:y1, x0:x1]
    zsc = [zone_score(g, zm) for g in a4]
    hok, hbad, hruns, worst = haze_gate(hstats, ts3, .1, end)
    zok, zfail, zwarn, top = zone_gate(zsc, ts4, .2, end)
    print(f"POST-RENDER HAZE: lowest-contrast {worst[0]:.1f}s mean {worst[1]:.0f} std {worst[2]:.1f}; " + ('OK' + (f' (short milky blips: {hruns[:8]})' if hruns else '') if hok else f'HAZE at {hbad[:12]} (start s, length s)'))
    print(f"POST-RENDER LOGO-ZONE: top {[(round(t, 1), round(x, 2)) for t, x in top]}; " + ('OK' if zok else f'INTRUSION at {zfail[:12]}') + (f'; LOOK AT (≥ {ZONE_WARN}): {zwarn[:12]}' if zwarn else ''))
    return not bad and not glitch and hok and zok
def cmd_frames(d, ts):
    out = []; os.makedirs(f'{d}/qa', exist_ok=True); video = f'{d}/final/{slug(d)}.mp4'
    for t in ts:
        fn = f'{d}/qa/final_{float(t):06.2f}.png'
        sh(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', video, '-frames:v', '1', '-vf', 'format=yuvj444p', '-update', '1', fn]); out.append(fn)
    sheet(out, f'{d}/qa/final_sheet.png', cols=min(5, len(out)), w=240); return out

# ---------------------------------------------------------------- final-check (v2.1.0): 60 frames per minute (1 frame/s) of the FINAL mp4 — MUST before delivery
def _fmt_t(t):
    t = round(float(t), 1); m = int(t // 60)
    return f'{m:02d}:{t - 60 * m:04.1f}'
def final_check_count(duration):
    """Owner's rule (SKILL §14b.4 / §16.1b, v2.1.0): max(15, round(duration)) — 1 frame per second (60 frames per minute)."""
    return max(FINAL_CHECK_MIN, int(math.floor(duration + 0.5)))
def final_check_times(duration, n):
    """n times spread uniformly from 0.5 s to duration − 0.5 s (never the cover frame 0, never the last frame)."""
    a, b = 0.5, max(0.5, duration - 0.5)
    ts = [round(a + (b - a) * i / (n - 1), 2) for i in range(n)] if n > 1 else [round(a, 2)]
    out = []
    for t in ts:
        if not out or t - out[-1] >= 0.05: out.append(t)
    return out
def _fc_font(sz):
    from PIL import ImageFont
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
              'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf']:
        if os.path.exists(p):
            try: return ImageFont.truetype(p, sz)
            except Exception: pass
    try: return ImageFont.load_default(size=sz)
    except Exception: return ImageFont.load_default()
def probe_final(video, proj=None):
    """ffprobe the final mp4: healthy file = duration > 0, 720×1280 video stream + audio stream."""
    if not video or not os.path.exists(video):
        hint = f'{proj}/final/*.mp4' if proj else 'pass --video <path to the final mp4>'
        raise SystemExit(f'FINAL-CHECK PROBLEMS: video not found ({hint})')
    if os.path.getsize(video) < 10000: raise SystemExit(f'FINAL-CHECK PROBLEMS: file too small / empty: {video}')
    try: pr = json.loads(sh(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', video]))
    except SystemExit: raise SystemExit(f'FINAL-CHECK PROBLEMS: ffprobe cannot read {video} (broken or truncated file)')
    v = [s for s in pr.get('streams', []) if s.get('codec_type') == 'video']
    a = [s for s in pr.get('streams', []) if s.get('codec_type') == 'audio']
    bad = []
    if not v: bad.append('no video stream')
    if not a: bad.append('no audio stream')
    if v and (int(v[0].get('width') or 0), int(v[0].get('height') or 0)) != (W, H): bad.append(f"size {v[0].get('width')}x{v[0].get('height')} ≠ {W}x{H}")
    try: D = float(pr['format']['duration'])
    except Exception: D = 0.0
    if D <= 0: bad.append('no duration')
    if bad: raise SystemExit('FINAL-CHECK PROBLEMS: ' + ', '.join(bad) + f' ({video})')
    return {'duration': D, 'width': int(v[0]['width']), 'height': int(v[0]['height']), 'vcodec': v[0].get('codec_name'), 'pix_fmt': v[0].get('pix_fmt'),
            'fps': v[0].get('r_frame_rate'), 'acodec': a[0].get('codec_name'), 'mb': os.path.getsize(video) / 1e6}
def run_final_check(d, video=None):
    """60-frames-per-minute (1 frame/s) review of the FINAL mp4: max(15, round(duration)) frames, uniformly 0.5 s → duration−0.5 s,
    each stamped with its exact time → qa/final_check/f_*.jpg + review sheets qa/final_check_sheet_<n>.jpg (≤ 20 frames each, 5×4)."""
    from PIL import Image, ImageDraw
    try: s = slug(d)
    except Exception: s = None          # node missing / no meta.js: fall through to the single final/*.mp4
    video = video or (f'{d}/final/{s}.mp4' if s else None)
    if not video or not os.path.exists(video):
        cand = sorted(glob.glob(f'{d}/final/*.mp4'))
        if len(cand) == 1: video = cand[0]
    info = probe_final(video, d); D = info['duration']
    n = final_check_count(D); ts = final_check_times(D, n)
    qa = f'{d}/qa'; fdir = f'{qa}/final_check'; os.makedirs(fdir, exist_ok=True)
    for old in glob.glob(f'{qa}/final_check_sheet_*.jpg') + glob.glob(f'{fdir}/f_*.jpg'): os.remove(old)
    fnt = _fc_font(36); fnt_bar = _fc_font(24); fnt_head = _fc_font(26)
    files = []
    for i, t in enumerate(ts):
        fn = f'{fdir}/f_{i + 1:02d}_{t:07.2f}.jpg'; ok = False
        for tt in (t, max(0.0, t - 0.4), max(0.0, t - 1.0)):
            r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(tt), '-i', video, '-frames:v', '1', '-q:v', '2', '-update', '1', fn], capture_output=True, text=True)
            if r.returncode == 0 and os.path.exists(fn) and os.path.getsize(fn) > 1000: ok = True; break
        if not ok: raise SystemExit(f'FINAL-CHECK: frame extraction failed at {_fmt_t(t)} ({video})')
        im = Image.open(fn).convert('RGB'); dr = ImageDraw.Draw(im, 'RGBA'); lab = _fmt_t(t)
        bb = dr.textbbox((0, 0), lab, font=fnt); bw, bh = bb[2] - bb[0], bb[3] - bb[1]
        dr.rectangle((0, 0, bw + 22, bh + 18), fill=(0, 0, 0, 195)); dr.text((11, 9), lab, font=fnt, fill=(255, 255, 255, 255))
        im.save(fn, quality=92); files.append((t, fn))
    N = len(files)
    # frozen-pair hint: mean |Δ|/255 of the content box (y 250–880) between consecutive review frames (~1 s apart)
    import numpy as np
    prev = None; prev_t = None; diffs = []
    y0, y1 = int(BOX[0] * 160), int(BOX[1] * 160)
    for (t, fn) in files:
        g = np.asarray(Image.open(fn).convert('L').resize((90, 160)), float)[y0:y1]
        if prev is not None: diffs.append((float(np.mean(np.abs(g - prev))), prev_t, t))
        prev = g; prev_t = t
    # review sheets: 5 columns × 4 rows = ≤ 20 frames per sheet (a 60 s video = 60 frames = 3 sheets; 66 s = 66 frames = 4 sheets)
    sizes = [FINAL_CHECK_SHEET_MAX] * (N // FINAL_CHECK_SHEET_MAX) + ([N % FINAL_CHECK_SHEET_MAX] if N % FINAL_CHECK_SHEET_MAX else [])
    tw, th, bar, head, cols = 360, round(360 * H / W), 34, 50, 5
    sheets, k = [], 0
    for si, cnt in enumerate(sizes):
        chunk = files[k:k + cnt]; k += cnt
        c = min(cols, len(chunk)); rows = math.ceil(len(chunk) / c)
        cv = Image.new('RGB', (c * tw, head + rows * (th + bar)), (16, 16, 20)); dr = ImageDraw.Draw(cv)
        dr.text((10, 12), f'FINAL-CHECK sheet {si + 1}/{len(sizes)} — {os.path.basename(video)} — {D:.2f} s — {N} frames ({FINAL_CHECK_PER_MIN}/min = 1/s) — '
                         f'#{k - len(chunk) + 1}–#{k} · {_fmt_t(chunk[0][0])} → {_fmt_t(chunk[-1][0])}', font=fnt_head, fill=(235, 235, 240))
        for j, (t, fn) in enumerate(chunk):
            x, y = (j % c) * tw, head + (j // c) * (th + bar)
            im = Image.open(fn).convert('RGB').resize((tw, th), Image.LANCZOS)
            cv.paste(im, (x, y + bar)); dr.rectangle((x, y, x + tw, y + bar), fill=(30, 32, 40))
            dr.text((x + 8, y + 5), f'#{k - len(chunk) + 1 + j}  {_fmt_t(t)}', font=fnt_bar, fill=(255, 255, 255))
        out = f'{qa}/final_check_sheet_{si + 1}.jpg'; cv.save(out, quality=90, subsampling=0); sheets.append((out, k - len(chunk) + 1, k, chunk[0][0], chunk[-1][0]))
    print(f"FINAL-CHECK {video}: {D:.2f} s · {info['width']}x{info['height']} {info['vcodec']} {info['pix_fmt']} {info['fps']} · audio {info['acodec']} · {info['mb']:.1f} MB")
    print(f'FINAL-CHECK frames: max({FINAL_CHECK_MIN}, round({D:.2f})) = {N} frames, uniformly {_fmt_t(ts[0])} → {_fmt_t(ts[-1])} (every {(ts[-1] - ts[0]) / max(1, N - 1):.2f} s)')
    if diffs:
        worst = sorted(diffs)[0]
        print('FINAL-CHECK adjacent-frame change (content box, mean |Δ|/255): min %.2f at %s → %s; median %.2f%s' % (
            worst[0], _fmt_t(worst[1]), _fmt_t(worst[2]), float(np.median([x[0] for x in diffs])),
            '  ← POSSIBLE FROZEN/STATIC — look at those frames' if worst[0] < 1.2 else ''))
    print(f'FINAL-CHECK SHEETS ({len(sheets)}) — read_file EVERY sheet and look at every frame:')
    for out, a, b, t0, t1 in sheets: print(f'  {out}   #{a}–#{b} · {_fmt_t(t0)} → {_fmt_t(t1)}')
    print(f'  full-res frames: {fdir}/f_*.jpg')
    print('FINAL-CHECK OK — MUST look at every frame before delivering (no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame; SKILL §14b.4 / §16.1b)')
    return True
def cmd_final_check(d, video=None):
    return run_final_check(d, video)

# ---------------------------------------------------------------- credits / deliver
def credits(d):
    lines = ['# Credits — ' + slug(d), '']
    m = json.load(open(f'{d}/assets/manifest.json', encoding='utf-8')) if os.path.exists(f'{d}/assets/manifest.json') else {}
    for kind in ['models', 'hdri', 'textures']:
        for n, a in (m.get(kind) or {}).items(): lines.append(f"- {kind[:-1] if kind != 'hdri' else 'HDRI'} **{n}**: \"{a.get('title', n)}\" by {a.get('author', '?')} — {a.get('license')} — {a.get('page', '')}")
    c = json.load(open(f'{d}/assets/vx_credits.json', encoding='utf-8')) if os.path.exists(f'{d}/assets/vx_credits.json') else {}
    for kind, items in c.items():
        for n, a in items.items(): lines.append(f"- {kind[:-1] if kind.endswith('s') else kind} **{n}**: \"{a.get('title')}\" by {a.get('author')} — {a.get('license')} — {a.get('page', '')}")
    tu = json.load(open(f'{d}/audio/tts_used.json', encoding='utf-8')) if os.path.exists(f'{d}/audio/tts_used.json') else {}
    if tu: lines.append(f"- voice: Google Gemini TTS, model `{tu['model']}`, prebuilt voice `{tu['voice']}` (synthetic narration)")
    libs = ['- 3D engine: three.js r170 (MIT)']
    if os.path.exists(f'{d}/lib/vendor/n8ao/N8AO.js'): libs.append('- ambient occlusion: N8AO 2.1.2 (CC0-1.0, N8python/n8ao)')
    uif = f'{d}/lib/vendor/ui'
    if os.path.isdir(uif):
        have = set(os.listdir(uif))
        for label, fn in [('augmented-ui 2.0.0 (BSD-2-Clause)', 'augmented-ui.min.css'), ('Apache ECharts 6.1.0 (Apache-2.0)', 'echarts.min.js'),
                          ('Tabler 1.8.6 (MIT)', 'tabler.min.css'), ('Tabler 1.8.6 RTL (MIT)', 'tabler.rtl.min.css'),
                          ('highlight.js 11.13.0 (BSD-3-Clause)', 'highlight.min.js')]:
            if fn in have: libs.append('- UI library: ' + label)
    lines += ['- font: Vazirmatn (SIL Open Font License 1.1) — https://github.com/rastikerdar/vazirmatn'] + libs + [
              '- SFX: synthesized in code (vexora-short bin/vx.py / world-video bank) — no third-party rights', '- logo: VEXORA (owner\'s own brand asset)', '',
              '## Fact sources', '']
    for f in sorted(glob.glob(f'{d}/src/*.json')):
        try: j = json.load(open(f, encoding='utf-8')); lines.append(f"- {j.get('title') or ''} — {j.get('url') or j.get('path') or j.get('input') or j.get('file') or ''} (read {j.get('fetched_at', '')})")
        except Exception: pass
    open(f'{d}/CREDITS.md', 'w', encoding='utf-8').write('\n'.join(lines) + '\n'); return f'{d}/CREDITS.md'
LOOK_JS = "SENT.map((s,i)=>[i, Math.min(TOTAL, s.s + (s.e - s.s) * .7)]).filter(x=>x[0]!==CTA)"
def look_stats(gray):
    """gray: 2-D luma of a 720×1280 frame → (burnt-out share, textured-tile share) inside the content box y 250–880"""
    import numpy as np
    c = gray[250:880, 34:686].astype(np.float32); burnt = float((c > 246).mean())
    h, w = (c.shape[0] // 16) * 16, (c.shape[1] // 16) * 16
    t = c[:h, :w].reshape(h // 16, 16, w // 16, 16).std(axis=(1, 3))
    return burnt, float((t > 7).mean())
def cmd_look(d):
    """LOOK GATE: one full still per sentence → qa/look_sheet.jpg; fails on burnt-out or near-empty frames"""
    import numpy as np
    from PIL import Image
    os.makedirs(f'{d}/qa/look', exist_ok=True)
    async def f(pg):
        out = []
        for i, t in await pg.evaluate(LOOK_JS):
            await pg.evaluate(f'seek({t})'); fn = f'{d}/qa/look/{i:02d}.png'; await pg.screenshot(path=fn); out.append((i, fn))
        return out
    shots, errs, _ = asyncio.run(page(d, f, 1.0)); bad = []
    for i, fn in shots:
        burnt, detail = look_stats(np.asarray(Image.open(fn).convert('L')))
        why = ([f'burnt-out {burnt:.0%}'] if burnt > .06 else []) + ([f'empty/flat: detail {detail:.0%}'] if detail < .10 else [])
        if why: bad.append((i, why))
    sheet([fn for _, fn in shots], f'{d}/qa/look_sheet.jpg', cols=4, w=360)
    for i, why in bad: print(f'  sentence {i}: ' + ', '.join(why))
    if errs: print('JS errors:', errs[:3])
    print('LOOK FAIL' if bad or errs else 'LOOK NUMBERS OK', f'→ now OPEN {d}/qa/look_sheet.jpg and score every frame (SKILL §6b)')
    return not (bad or errs)
def cmd_cover(d):
    """§10.0 / §16.2b: frame 0 (the cover) rendered by the page at full size → final/<slug>_cover.jpg, 720×1280, JPEG q95"""
    s = slug(d); os.makedirs(f'{d}/final', exist_ok=True); out = f'{d}/final/{s}_cover.jpg'
    async def f(pg):
        info = await pg.evaluate('VXC.report()')
        await pg.evaluate('seek(0)'); cdp = await pg.context.new_cdp_session(pg)
        r = await cdp.send('Page.captureScreenshot', {'format': 'png'})
        save_down(r['data'], out); return info
    info, errs, _ = asyncio.run(page(d, f, ss_of(d)))
    if errs: raise SystemExit('JS errors: ' + str(errs[:3]))
    if not (info or {}).get('active'): raise SystemExit('COVER MISSING: call VXC.cover({...}) in story.js (§10.0)')
    from PIL import Image
    sz = Image.open(out).size
    if sz != (W, H): raise SystemExit(f'cover is {sz}, expected {(W, H)}')
    print('COVER OK', out, sz, f"«{info['title']}»"); return out
def cmd_deliver(d):
    s = slug(d); N = narr(d); os.makedirs(f'{d}/final', exist_ok=True)
    cmd_cover(d)
    open(f'{d}/final/{s}_narration.txt', 'w', encoding='utf-8').write(' '.join(N) + '\n')
    cr = credits(d); shutil.copy(cr, f'{d}/final/CREDITS.md')
    print('DELIVER', f'{d}/final/{s}.mp4', f'{d}/final/{s}_cover.jpg', f'{d}/final/{s}_narration.txt', f'{d}/final/CREDITS.md')
LITE_EXAMPLE_FILES = ['meta.js', 'narration.js', 'brief.md', 'story.js', 'index.html', 'prep_textures.py', 'timing.js', 'CREDITS.md', 'src/facts.md']
def _pack_skip(rel, audio_skip=False):
    """paths never written into a pack: git history, caches, renders/QA, raw audio, remote-render secrets"""
    parts = rel.replace(os.sep, '/').split('/')
    if any(x in ('out', 'qa', '.cache', '.git', '__pycache__', 'node_modules', '.node') for x in parts): return True
    if len(parts) >= 3 and parts[-3] == 'tools' and parts[-2] == 'remote-render' and (parts[-1] in ('token', 'url') or parts[-1].startswith('.agent_token')): return True
    base = parts[-1]
    if base.endswith(('.part', '.raw', '.f32', '.pyc')) or base == '.DS_Store': return True
    if audio_skip and len(parts) >= 2 and parts[-2] == 'audio':
        if base.startswith('raw') or base in ('mix.wav', 'voice_norm.wav') or base.startswith('music_src.'): return True
        if base.startswith('narration_') and base.endswith('.wav'): return True
    return False
def cmd_pack_lite(out):
    """whole kit except examples/*, plus each example's text files (no audio, assets, frames, renders)"""
    os.makedirs(os.path.dirname(out), exist_ok=True); n = 0; base = os.path.dirname(KIT)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(KIT):
            dirs[:] = sorted(d for d in dirs if d not in ('.git', '__pycache__', 'node_modules', '.cache'))
            rr = os.path.relpath(root, KIT).replace(os.sep, '/')
            if rr == 'examples' or rr.startswith('examples/'): continue
            for f in files:
                p = os.path.join(root, f); rel = os.path.relpath(p, base)
                if _pack_skip(rel): continue
                z.write(p, rel); n += 1
        for ex in sorted(glob.glob(f'{KIT}/examples/*/')):
            for f in LITE_EXAMPLE_FILES:
                p = os.path.join(ex, f)
                if os.path.exists(p): z.write(p, os.path.relpath(p, base)); n += 1
    print('PACK LITE OK', out, n, 'files', f'{os.path.getsize(out) / 1e6:.1f} MB')
def cmd_pack(out, with_video=False):
    # never ship the git history, caches, raw audio or the remote-render secrets (token / url / .agent_token) inside a pack
    os.makedirs(os.path.dirname(out), exist_ok=True); n = 0
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(KIT):
            dirs[:] = sorted(d for d in dirs if d not in ('.git', '__pycache__', 'node_modules', '.cache'))
            for f in files:
                p = os.path.join(root, f); rel = os.path.relpath(p, os.path.dirname(KIT))
                if _pack_skip(rel, True): continue
                if rel.endswith('.mp4') and not with_video: continue
                z.write(p, rel); n += 1
    print('PACK OK', out, n, 'files', f'{os.path.getsize(out) / 1e6:.1f} MB')


def cmd_doctor():
    ok = True
    for mod in ['playwright', 'numpy', 'faster_whisper', 'PIL', 'bs4', 'trafilatura', 'pypdf']:
        try: __import__(mod); print('ok', mod)
        except Exception: print('MISSING', mod); ok = False
    for b in ['ffmpeg', 'ffprobe', 'node']: print('ok' if shutil.which(b) else 'MISSING', b); ok = ok and bool(shutil.which(b))
    try:   # vendored gltf-transform (glTF slimming) + gltfpack (meshoptimizer) — reported here as INSTALL.md promises
        import importlib.util
        sp = importlib.util.spec_from_file_location('wv_assets', f'{VEND}/world-video/bin/assets.py')
        am = importlib.util.module_from_spec(sp); sp.loader.exec_module(am)
        gt, gp = am.gt_bin(), am.gltfpack_bin()
        lbl = lambda b: (os.path.relpath(b[1], KIT) if len(b) > 1 and os.path.basename(b[0]).lower().startswith('node') and os.path.exists(b[1]) else os.path.basename(b[0]))
        print(('ok ' if gt else 'MISSING ') + 'gltf-transform' + (f' ({lbl(gt)})' if gt else '')); ok = ok and bool(gt)
        print(('ok ' if gp else 'MISSING ') + 'gltfpack' + (f' ({lbl(gp)})' if gp else '')); ok = ok and bool(gp)
    except Exception as e: print('MISSING gltf-transform/gltfpack', repr(e)[:120]); ok = False
    try:
        h = {'x-goog-api-key': os.environ['GEMINI_API_KEY']} if os.environ.get('GEMINI_API_KEY') else {}
        ms = json.load(urllib.request.urlopen(urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models', headers=h), timeout=30))
        print('gemini tts models:', [x['name'].split('/')[-1] for x in ms.get('models', []) if 'tts' in x['name']])
    except Exception as e: print('GEMINI problem', repr(e)[:160]); ok = False
    for name, u in [('polyhaven', 'https://api.polyhaven.com/types'), ('opengameart', 'https://opengameart.org/')]:
        try: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=15); print('ok', name)
        except Exception as e: print('unreachable', name, repr(e)[:80])
    print('sfx:', [os.path.basename(x) for x in ensure_sfx()])
    print('DOCTOR', 'OK' if ok else 'PROBLEMS'); return ok

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    c = a[0]
    if c == '_work': asyncio.run(_work(os.path.abspath(a[1]), json.load(open(a[2], encoding='utf-8')), float(a[3]))); sys.exit(0)
    if c == 'doctor': sys.exit(0 if cmd_doctor() else 2)
    if c == 'styles': sys.exit(0 if cmd_styles(a[1:]) else 2)
    if c == 'style': sys.exit(0 if cmd_style(a[1:]) else 2)
    if c == 'pack':
        (cmd_pack_lite(os.path.abspath(a[1])) if '--lite' in a else cmd_pack(os.path.abspath(a[1]), '--with-video' in a)); sys.exit(0)
    if len(a) < 2: print(__doc__); sys.exit(1)
    d = os.path.abspath(a[1])
    def opt(k, df=None):
        for i, x in enumerate(a):
            if x == k and i + 1 < len(a): return a[i + 1]
            if x.startswith(k + '='): return x.split('=', 1)[1]
        return df
    o = {k[2:]: a[i + 1] for i, k in enumerate(a) if k.startswith('--') and i + 1 < len(a)}
    pos = [x for i, x in enumerate(a[2:]) if not x.startswith('--') and not (i > 0 and a[2:][i - 1].startswith('--'))]
    if c == 'new': cmd_new(d, o)
    elif c == 'synclib': sync_lib(d); print('lib synced')
    elif c == 'ingest': sys.exit(subprocess.run([sys.executable, f'{VEND}/world-video/bin/ingest.py', 'ingest', d, *a[2:]]).returncode)
    elif c == 'script': sys.exit(0 if cmd_script(d) else 2)
    elif c == 'verify': sys.exit(0 if cmd_verify(d) else 2)
    elif c == 'photo': cmd_photo(d, pos[0], o)
    elif c == 'img': cmd_img(d, pos[0], o)
    elif c == 'hdri': sys.exit(subprocess.run([sys.executable, f'{VEND}/world-video/bin/assets.py', 'hdri', d, *a[2:]]).returncode)
    elif c == 'texture': sys.exit(subprocess.run([sys.executable, f'{VEND}/world-video/bin/assets.py', 'texture', d, *a[2:]]).returncode)
    elif c == 'geo': sys.exit(subprocess.run([sys.executable, f'{VEND}/world-video/bin/assets.py', 'geo', d, *a[2:]]).returncode)
    elif c == 'model': sys.exit(subprocess.run([sys.executable, f'{VEND}/world-video/bin/assets.py', 'get', d, *a[2:]]).returncode)
    elif c == 'ui': cmd_ui(d, pos)
    elif c == 'tts': cmd_tts(d, opt('--model'), opt('--voice'))
    elif c == 'align': sys.exit(0 if cmd_align(d, float(opt('--budget', 95))) else 1)
    elif c == 'look': sys.exit(0 if cmd_look(d) else 2)
    elif c == 'check': sys.exit(0 if cmd_check(d, '--quiet' in a) else 2)
    elif c == 'still': cmd_still(d, pos, float(opt('--scale', 1)))
    elif c == 'beatstills': sys.exit(0 if cmd_beatstills(d, float(opt('--budget', 100))) else 1)
    elif c == 'preview': sys.exit(0 if cmd_preview(d, float(opt('--fps', 2)), float(opt('--scale', .5)), float(opt('--budget', 100))) else 1)
    elif c == 'music': cmd_music(d, pos[0], o)
    elif c == 'mix': cmd_mix(d)
    elif c == 'chunk': sys.exit(0 if cmd_chunk(d, float(opt('--budget', 100)), int(opt('--workers', 2))) else 1)
    elif c == 'encode': sys.exit(0 if cmd_encode(d, float(opt('--budget', 100))) else 1)
    elif c == 'assemble': cmd_assemble(d)
    elif c == 'motion': sys.exit(0 if cmd_motion(d, opt('--video')) else 2)
    elif c == 'frames': cmd_frames(d, pos)
    elif c == 'final-check': sys.exit(0 if cmd_final_check(d, opt('--video')) else 2)
    elif c == 'deliver': cmd_deliver(d)
    elif c == 'cover': cmd_cover(d)
    else: print(__doc__); sys.exit(1)
