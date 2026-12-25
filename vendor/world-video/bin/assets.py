#!/usr/bin/env python3
"""world-video asset sourcing: free CC0 / permissive 3D models, HDRIs, textures, map data.

RULE (user decision 2026-12-22): when the agent has internet it MUST try free CC0/permissive models first;
only if offline or nothing suitable is found does it fall back to procedural code (lib/procedural).

Usage:  A=/workspace/tools/world-video/bin/assets.py
  python3 $A doctor                              connectivity per source + gltf-transform availability (installs it if npm works)
  python3 $A search "<query>" [--source s1,s2] [--limit 8]
                                                 candidates with license; sources: polyhaven, nasa, khronos, smithsonian,
                                                 sketchfab (needs SKETCHFAB_TOKEN to download), polypizza (needs POLYPIZZA_KEY)
  python3 $A get <proj> "<query>" [--name n] [--source ...] [--pick 0] [--res 1k] [--max-tex 1024] [--compress]
  python3 $A get <proj> polyhaven:<id> | khronos:<Name> | nasa:<page-url> | smithsonian:<glb-url> | url:<glb-url> --license CC0 --author A
                                                 download -> verify license -> GLB (+embedded textures, resized) -> centred
                                                 -> SLIM (v1.8): textures <= --max-tex, WebP q82, quantize, gltfpack -cc (meshopt)
                                                    -> project/assets/models/<name>.glb + <name>.glb.js (base64, loads on file://)
                                                 -> assets/manifest.json + CREDITS.md (attribution)
                                                 slimming flags: --max-tex 512 (tiny models), --plain (quantize only, no meshopt),
                                                    --no-webp (keep PNG/JPEG), --no-slim (raw: old behaviour)
  python3 $A import <proj> <file.glb|.gltf|.zip> --license CC0 --author "Kenney" --source <url> [--name n]
                                                 manual packs (Kenney, Quaternius: their sites block scripted downloads)
  python3 $A hdri <proj> <polyhaven-hdri-id|query> [--res 1k]      -> assets/hdri/<id>.hdr + .hdr.js
  python3 $A texture <proj> <polyhaven-texture-id|query> [--res 1k] -> assets/textures/<id>_{diff,nor,rough}.jpg
  python3 $A geo <proj> [--scale 110m]           Natural Earth land + coastline (public domain) -> assets/geo/land.js (window.GEO_LAND)
  python3 $A list <proj>                         manifest summary
Exit codes: 0 ok, 2 nothing suitable (fall back to procedural), 3 offline, 4 license rejected.
"""
import sys, os, json, re, io, time, shutil, hashlib, base64, zipfile, subprocess, urllib.request, urllib.parse, urllib.error, datetime

WV = os.environ.get('WV_KIT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.environ.get('WV_CACHE') or os.path.expanduser('~/.cache/world-video')
UA = {'User-Agent': 'world-video-assets/1.0 (+educational video toolkit)'}
ALLOW = {'CC0-1.0', 'CC0', 'PUBLIC-DOMAIN', 'NASA-MEDIA-GUIDELINES', 'CC-BY-4.0', 'CC-BY-3.0', 'CC-BY', 'MIT'}
NEEDS_CREDIT = {'CC-BY-4.0', 'CC-BY-3.0', 'CC-BY', 'MIT'}
REJECT_HINT = 'NC (non-commercial), ND (no derivatives), SA (share-alike) and "all rights reserved" are rejected; pass --allow-sa to accept CC-BY-SA explicitly'

# ------------------------------------------------------------------ http
def http(url, data=None, headers=None, timeout=40, raw=False):
    h = dict(UA); h.update(headers or {})
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
    return b if raw else json.loads(b.decode('utf-8', 'replace'))

def http_text(url, timeout=40):
    return http(url, raw=True, timeout=timeout).decode('utf-8', 'replace')

def fetch_cached(url, sub, name=None, timeout=120):
    os.makedirs(f'{CACHE}/{sub}', exist_ok=True)
    fn = f'{CACHE}/{sub}/' + (name or hashlib.md5(url.encode()).hexdigest()[:12] + '_' + os.path.basename(urllib.parse.urlparse(url).path)[-60:])
    if os.path.exists(fn) and os.path.getsize(fn) > 0: return fn
    b = http(url, raw=True, timeout=timeout)
    open(fn + '.part', 'wb').write(b); os.replace(fn + '.part', fn)
    return fn

def online(url='https://api.polyhaven.com/types', timeout=8):
    try: urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout); return True
    except urllib.error.HTTPError: return True     # reachable, just an HTTP error
    except Exception: return False

def words(q): return [w for w in re.split(r'[^a-z0-9]+', q.lower()) if w]

def score(q, *fields):
    ws = words(q); txt = ' '.join(str(f) for f in fields).lower(); s = 0
    for w in ws:
        if re.search(r'\b' + re.escape(w), txt): s += 2
        elif w in txt: s += 1
    return s / max(1, 2 * len(ws))

# ------------------------------------------------------------------ sources: search -> list of candidates
# candidate = {source,id,title,license,author,page,files?,score}
_ph = {}
def ph_list(t):
    if t not in _ph: _ph[t] = http(f'https://api.polyhaven.com/assets?t={t}', timeout=60)
    return _ph[t]

def s_polyhaven(q, t='models'):
    out = []
    for k, v in ph_list(t).items():
        sc = score(q, k.replace('_', ' '), v.get('name', ''), ' '.join(v.get('tags', [])), ' '.join(v.get('categories', [])))
        if sc > 0: out.append({'source': 'polyhaven', 'id': k, 'title': v.get('name', k), 'license': 'CC0-1.0',
                               'author': ', '.join(v.get('authors', {}).keys()), 'page': f'https://polyhaven.com/a/{k}',
                               'score': sc + (.05 if words(q)[0] in k.lower() else 0), 'polycount': v.get('polycount')})
    return sorted(out, key=lambda c: -c['score'])

_kh = None
def s_khronos(q):
    global _kh
    if _kh is None: _kh = http('https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/model-index.json')
    out = []
    for m in _kh:
        if 'test' in ' '.join(m.get('tags', [])).lower() and 'Test' in m['name']: continue
        sc = score(q, m['name'], m.get('label', ''))
        if sc > 0 and 'glTF-Binary' in m.get('variants', {}):
            out.append({'source': 'khronos', 'id': m['name'], 'title': m.get('label', m['name']), 'license': '?', 'author': '?',
                        'page': f"https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/{m['name']}", 'score': sc,
                        'glb': f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/{m['name']}/glTF-Binary/{urllib.parse.quote(m['variants']['glTF-Binary'])}"})
    return sorted(out, key=lambda c: -c['score'])

def s_nasa(q):
    res = http(f'https://science.nasa.gov/wp-json/wp/v2/search?search={urllib.parse.quote(q)}&per_page=40', timeout=40)
    out = []
    for x in res:
        u = x.get('url', '')
        if '/3d-resources/' in u and u.rstrip('/').split('/')[-1] != '3d-resources':
            out.append({'source': 'nasa', 'id': u, 'title': x.get('title', ''), 'license': 'NASA-MEDIA-GUIDELINES', 'author': 'NASA',
                        'page': u, 'score': score(q, x.get('title', ''), u)})
    return sorted(out, key=lambda c: -c['score'])

def s_smithsonian(q):
    d = http(f'https://3d-api.si.edu/api/v1.0/content/file/search?q={urllib.parse.quote(q)}&model_type=glb&quality=Medium', timeout=40)
    out = []; seen = set()
    for r in d.get('rows', []):
        c = r['content']
        if c.get('quality') != 'Medium' or c['model_url'] in seen: continue
        seen.add(c['model_url'])
        out.append({'source': 'smithsonian', 'id': c['uri'], 'title': r['title'], 'license': '?', 'author': 'Smithsonian Institution',
                    'page': 'https://3d.si.edu/object/3d/' + c['model_url'].split(':')[-1], 'score': score(q, r['title']), 'glb': c['uri']})
    return out

def s_sketchfab(q):
    d = http(f'https://api.sketchfab.com/v3/search?type=models&q={urllib.parse.quote(q)}&downloadable=true&count=24', timeout=40)
    out = []
    for m in d.get('results', []):
        lic = (m.get('license') or {}).get('label', '') if isinstance(m.get('license'), dict) else str(m.get('license'))
        L = {'CC0 Public Domain': 'CC0-1.0', 'CC Attribution': 'CC-BY-4.0'}.get(lic, lic or '?')
        out.append({'source': 'sketchfab', 'id': m['uid'], 'title': m['name'], 'license': L, 'author': (m.get('user') or {}).get('displayName', '?'),
                    'page': m.get('viewerUrl'), 'score': score(q, m['name'], ' '.join(t['name'] for t in m.get('tags', [])))})
    return sorted(out, key=lambda c: -c['score'])

def s_polypizza(q):
    key = os.environ.get('POLYPIZZA_KEY')
    if not key: raise RuntimeError('POLYPIZZA_KEY not set (Poly Pizza API needs a free key; the website blocks scripts)')
    d = http(f'https://api.poly.pizza/v1.1/search/{urllib.parse.quote(q)}?Limit=24', headers={'x-auth-token': key})
    out = []
    for m in d.get('results', []):
        lic = m.get('Licence') or m.get('License') or '?'
        L = 'CC0-1.0' if 'CC0' in lic or 'Public' in lic else ('CC-BY-3.0' if 'CC-BY' in lic or 'Attribution' in lic else lic)
        out.append({'source': 'polypizza', 'id': m.get('ID'), 'title': m.get('Title'), 'license': L, 'author': (m.get('Creator') or {}).get('Username', '?'),
                    'page': f"https://poly.pizza/m/{m.get('ID')}", 'score': score(q, m.get('Title', ''), ' '.join(m.get('Tags', []))), 'glb': m.get('Download')})
    return out

SOURCES = {'polyhaven': s_polyhaven, 'nasa': s_nasa, 'khronos': s_khronos, 'smithsonian': s_smithsonian, 'sketchfab': s_sketchfab, 'polypizza': s_polypizza}
DEFAULT_ORDER = ['polyhaven', 'polypizza', 'nasa', 'khronos', 'sketchfab', 'smithsonian']

def search(q, sources=None, limit=8, quiet=False):
    allc = []; notes = []
    for s in (sources or DEFAULT_ORDER):
        try:
            c = SOURCES[s](q); allc += c[:limit]; notes.append(f'{s}: {len(c)}')
        except Exception as e:
            notes.append(f'{s}: unavailable ({str(e)[:90]})')
    if not quiet: print('  sources ->', '; '.join(notes))
    return allc, notes

# ------------------------------------------------------------------ license verification
def lic_norm(s):
    s = (s or '').upper().replace(' ', '-')
    if 'CC0' in s or 'PUBLIC-DOMAIN' in s: return 'CC0-1.0'
    return s

def verify_license(c, allow_sa=False):
    """fills c['license'], c['author'] from the source when possible; returns (ok, reason)"""
    src = c['source']
    try:
        if src == 'khronos':
            md = http(f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/{c['id']}/metadata.json")
            legal = md.get('legal', [])
            spdx = sorted({l.get('spdx') or l.get('license') for l in legal})
            c['license'] = ' + '.join(spdx); c['author'] = '; '.join(f"{l.get('artist')} ({l.get('what')}, {l.get('spdx')})" for l in legal)
            bad = [s for s in spdx if lic_norm(s) not in ALLOW and not (allow_sa and 'SA' in s)]
            return (not bad, 'ok' if not bad else f'license {bad} not allowed')
        if src == 'smithsonian':
            key = os.environ.get('SI_API_KEY')
            if not key: return (False, 'Smithsonian 3D packages say "(c) Smithsonian, all rights reserved" unless the Open Access API marks the object CC0; set SI_API_KEY (free api.data.gov key) to verify')
            title = c['title']; d = http(f"https://api.si.edu/openaccess/api/v1.0/search?q={urllib.parse.quote(title)}&api_key={key}&rows=5")
            for r in d.get('response', {}).get('rows', []):
                acc = (((r.get('content') or {}).get('descriptiveNonRepeating') or {}).get('metadata_usage') or {}).get('access')
                if acc == 'CC0' and score(title, r.get('title', '')) > .6:
                    c['license'] = 'CC0-1.0'; c['page'] = (r.get('content') or {}).get('descriptiveNonRepeating', {}).get('record_link', c['page']); return (True, 'ok')
            return (False, 'Smithsonian object not marked CC0 in Open Access')
        if src == 'sketchfab':
            L = c['license']
            if L in ('CC0-1.0', 'CC-BY-4.0'): return (True, 'ok')
            return (False, f'sketchfab license {L!r} not allowed (only CC0 / CC Attribution)')
        if src == 'nasa':
            return (True, 'ok')     # NASA media usage guidelines: not copyrighted in the US unless noted; no endorsement; credit NASA
        L = lic_norm(c.get('license'))
        if L in ALLOW or (allow_sa and 'SA' in L): c['license'] = L; return (True, 'ok')
        return (False, f'license {c.get("license")!r} not allowed. ' + REJECT_HINT)
    except Exception as e:
        return (False, f'license check failed: {str(e)[:150]}')

# ------------------------------------------------------------------ gltf-transform
def _win_cmd(exe, *args):
    """build argv; on Windows .cmd/.bat wrappers must run through `cmd /c`"""
    if isinstance(exe, (list, tuple)):
        exe, args = exe[0], tuple(exe[1:]) + args
    if os.name == 'nt' and exe.lower().endswith(('.cmd', '.bat')):
        return ['cmd', '/c', exe, *args]
    return [exe, *args]

def _node_cli(cli):
    node = shutil.which('node')
    return [node, cli] if (node and os.path.exists(cli)) else None

def gt_bin():
    """command prefix (list[str]) that runs gltf-transform, or None — vendored .bin wrapper, PATH binary, else `node cli.js`"""
    cands = []
    if os.name == 'nt': cands.append(f'{WV}/.node/node_modules/.bin/gltf-transform.cmd')
    cands += [f'{WV}/.node/node_modules/.bin/gltf-transform', shutil.which('gltf-transform') or '']
    for p in cands:
        if p and os.path.exists(p) and (os.name == 'nt' or os.access(p, os.X_OK)): return [p]
    return _node_cli(f'{WV}/.node/node_modules/@gltf-transform/cli/bin/cli.js')   # no exec bit (git checkout on Linux/macOS)

def gt_install():
    if gt_bin(): return gt_bin()
    npm = shutil.which('npm')
    if not npm: return None
    print('  installing @gltf-transform/cli into', f'{WV}/.node', flush=True)
    subprocess.run(_win_cmd(npm, 'install', '--prefix', f'{WV}/.node', '@gltf-transform/cli@4', '--no-audit', '--no-fund'), capture_output=True, timeout=300)
    return gt_bin()

def gt(*args):
    b = gt_bin()
    r = subprocess.run(_win_cmd(b, *args), capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=300)
    if r.returncode: raise RuntimeError('gltf-transform ' + ' '.join(args[:2]) + ': ' + (r.stderr or r.stdout)[-400:])
    return r.stdout

# ---- gltfpack (zeux/meshoptimizer): meshopt + quantization + node/animation compaction, ~2-6x smaller GLBs ----------
def gltfpack_bin():
    """command prefix (list[str]) that runs gltfpack, or None. Order: $GLTFPACK binary -> PATH `gltfpack` native binary ->
    vendored npm WASM build in {WV}/.node/node_modules/gltfpack (.bin wrapper, or cli.js run with node when no exec bit)."""
    env = os.environ.get('GLTFPACK')
    if env and os.path.exists(env): return [env]
    w = shutil.which('gltfpack')
    if w: return [w]
    binp = f'{WV}/.node/node_modules/.bin'
    cands = ([f'{binp}/gltfpack.cmd'] if os.name == 'nt' else [f'{binp}/gltfpack'])
    for p in cands:
        if os.path.exists(p) and (os.name == 'nt' or os.access(p, os.X_OK)): return [p]
    return _node_cli(f'{WV}/.node/node_modules/gltfpack/cli.js')

def gltfpack_install():
    """best effort: npm install gltfpack@1 (WASM build, ~340 KB) into {WV}/.node; returns command prefix or None"""
    if gltfpack_bin(): return gltfpack_bin()
    npm = shutil.which('npm')
    if not npm: return None
    print('  installing gltfpack (meshoptimizer) into', f'{WV}/.node', flush=True)
    try:
        subprocess.run(_win_cmd(npm, 'install', '--prefix', f'{WV}/.node', 'gltfpack@1', '--no-audit', '--no-fund'), capture_output=True, timeout=180)
    except Exception as e:
        print('  (gltfpack install skipped:', str(e)[:100], ')')
    return gltfpack_bin()

def gltfpack_run(*args, timeout=300):
    pre = gltfpack_bin()
    if not pre: raise RuntimeError('gltfpack not available')
    r = subprocess.run(_win_cmd(pre, *args), capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout)
    if r.returncode: raise RuntimeError('gltfpack ' + ' '.join(args[:4]) + ': ' + (r.stderr or r.stdout)[-400:])
    return r.stdout

def _slim_opts(o):
    """CLI flags -> (compress(meshopt), slim, webp). Default: full slimming with meshopt."""
    return (not o.get('plain'), not o.get('no-slim'), not o.get('no-webp'))

def gt_inspect(glb):
    try:
        out = gt('inspect', glb, '--format', 'csv')
    except Exception:
        return {}
    info = {'raw': out[-1500:]}
    m = re.findall(r'(\d[\d,]*)\s*(?:tris|triangles)', out)
    return info

def normalize(src, dst, max_tex=1024, compress=True, slim=True, webp=True):
    """any glTF/GLB (draco / meshopt ok) -> slim, self-contained GLB, centred above y=0 (v1.8):
         1. gltf-transform: copy (decode Draco/meshopt, pack external textures) -> resize <= max_tex -> dedup -> prune -> center
         2. WebP q82 textures (EXT_texture_webp; three r170 GLTFLoader reads it) — usually the biggest win (4K PNG -> ~100 KB)
         3. gltfpack (meshoptimizer): quantize + weld + merge + resample + -cc meshopt when compress=True, plain quantize when False.
            -cc output needs MeshoptDecoder in the page: lib/vx_three.js sets `loader.setMeshoptDecoder(MeshoptDecoder)` since v1.8.
            No gltfpack -> gltf-transform meshopt (compress=True) or quantize (False). No gltf-transform -> raw copy (warning).
       slim=False -> raw copy (only .gltf still packed with gltf-transform copy). Returns path written."""
    tmp = dst + '.tmp.glb'
    if os.path.exists(tmp): os.remove(tmp)
    if not gt_bin():
        if src.endswith('.gltf'): raise RuntimeError('gltf-transform missing: cannot pack a .gltf; install Node + npm')
        shutil.copy(src, dst); print('  WARN gltf-transform missing: GLB copied as-is (Draco/meshopt files will NOT load)'); return dst
    gt('copy', src, tmp)                                       # decodes Draco/meshopt, packs external textures
    if slim:
        try: gt('resize', tmp, tmp, '--width', str(max_tex), '--height', str(max_tex))
        except Exception as e: print('  (texture resize skipped:', str(e)[:80], ')')
        if webp:
            wtmp = tmp + '.webp.glb'
            try:
                if os.path.exists(wtmp): os.remove(wtmp)
                gt('webp', tmp, wtmp, '--quality', '82')
                if os.path.exists(wtmp) and 0 < os.path.getsize(wtmp) < os.path.getsize(tmp): os.replace(wtmp, tmp)
                elif os.path.exists(wtmp): os.remove(wtmp)
            except Exception as e:
                if os.path.exists(wtmp): os.remove(wtmp)
                print('  (webp textures skipped:', str(e)[:80], ')')
    gt('dedup', tmp, tmp); gt('prune', tmp, tmp)
    try: gt('center', tmp, tmp, '--pivot', 'below')
    except Exception as e: print('  (center skipped:', str(e)[:80], ')')
    if slim:
        gp = gltfpack_bin(); packed = False
        if gp:
            out = dst + '.tmp.pack.glb'
            try:
                if os.path.exists(out): os.remove(out)
                gltfpack_run('-i', tmp, '-o', out, '-kn', *(['-cc'] if compress else []))
                if os.path.exists(out) and 0 < os.path.getsize(out) < os.path.getsize(tmp):
                    print(f'  gltfpack {"-cc (meshopt)" if compress else "quantize"}: {os.path.getsize(tmp)/1e6:.2f} MB -> {os.path.getsize(out)/1e6:.2f} MB')
                    os.replace(out, tmp); packed = True
                elif os.path.exists(out): os.remove(out)
            except Exception as e:
                if os.path.exists(out): os.remove(out)
                print('  (gltfpack skipped:', str(e)[:100], ')')
        if not packed:
            try: gt('meshopt' if compress else 'quantize', tmp, tmp)
            except Exception as e: print('  (' + ('meshopt' if compress else 'quantize') + ' skipped:', str(e)[:80], ')')
    os.replace(tmp, dst); return dst

def _m4_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]

def _m4_trs(n):
    if 'matrix' in n:
        m = n['matrix']; return [[m[c * 4 + r] for c in range(4)] for r in range(4)]        # column-major -> row-major
    t = n.get('translation', [0, 0, 0]); s = n.get('scale', [1, 1, 1]); q = n.get('rotation')
    if q:
        x, y, z, w = q
        r = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
             [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
             [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    else:
        r = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    return [[r[0][0] * s[0], r[0][1] * s[1], r[0][2] * s[2], t[0]],
            [r[1][0] * s[0], r[1][1] * s[1], r[1][2] * s[2], t[1]],
            [r[2][0] * s[0], r[2][1] * s[1], r[2][2] * s[2], t[2]],
            [0, 0, 0, 1]]

def _acc_unit(a):
    """normalized integer accessor -> -1..1 / 0..1 factor (KHR_mesh_quantization keeps raw ints + node scale, so usually 1)"""
    if not a.get('normalized'): return 1.0
    return {5120: 1 / 127.0, 5121: 1 / 255.0, 5122: 1 / 32767.0, 5123: 1 / 65535.0}.get(a.get('componentType'), 1.0)

def bbox_of(glb):
    """world-space bounding box from the GLB's POSITION accessors (min/max) through the real node transforms
    (translation/rotation/scale/matrix, handles KHR_mesh_quantization output from gltfpack + EXT_meshopt_compression)."""
    b = open(glb, 'rb').read()
    if b[:4] != b'glTF': return None
    ln = int.from_bytes(b[12:16], 'little'); js = json.loads(b[20:20 + ln])
    nodes = js.get('nodes', []); meshes = js.get('meshes', [])
    mn = [1e18] * 3; mx = [-1e18] * 3; seen = [0]
    I = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    def visit(ni, parent, depth=0):
        if depth > 64 or ni >= len(nodes): return
        n = nodes[ni]; M = _m4_mul(parent, _m4_trs(n))
        if 'mesh' in n and n['mesh'] < len(meshes):
            for p in meshes[n['mesh']].get('primitives', []):
                if 'POSITION' not in p.get('attributes', {}): continue
                a = js['accessors'][p['attributes']['POSITION']]
                if 'min' not in a or 'max' not in a: continue
                k = _acc_unit(a); lo = [v * k for v in a['min']]; hi = [v * k for v in a['max']]
                for c in range(8):
                    x = [hi[0] if c & 1 else lo[0], hi[1] if c & 2 else lo[1], hi[2] if c & 4 else lo[2], 1.0]
                    w = [sum(M[r][j] * x[j] for j in range(4)) for r in range(3)]
                    for i in range(3): mn[i] = min(mn[i], w[i]); mx[i] = max(mx[i], w[i])
                seen[0] += 1
        for ch in n.get('children', []): visit(ch, M, depth + 1)
    roots = []
    if js.get('scenes'):
        for sc in js['scenes']: roots += sc.get('nodes', [])
    if not roots: roots = list(range(len(nodes)))
    for r in roots: visit(r, I)
    if not seen[0]: return None
    return {'min': [round(v, 4) for v in mn], 'max': [round(v, 4) for v in mx],
            'meshes': len(meshes), 'materials': len(js.get('materials', [])), 'textures': len(js.get('images', [])),
            'animations': len(js.get('animations', []))}

# ------------------------------------------------------------------ download per source -> local glb/gltf path
def dl_polyhaven_model(c, res='1k'):
    files = http(f"https://api.polyhaven.com/files/{c['id']}")
    g = files.get('gltf', {})
    r = res if res in g else (sorted(g.keys(), key=lambda k: int(k[:-1]))[0] if g else None)
    if not r: raise RuntimeError('no glTF files for ' + c['id'])
    e = g[r]['gltf']; root = f"{CACHE}/polyhaven/{c['id']}_{r}"
    os.makedirs(root, exist_ok=True)
    main = f"{root}/{os.path.basename(urllib.parse.urlparse(e['url']).path)}"
    if not os.path.exists(main): open(main, 'wb').write(http(e['url'], raw=True, timeout=120))
    for rel, inc in (e.get('include') or {}).items():
        p = f'{root}/{rel}'; os.makedirs(os.path.dirname(p), exist_ok=True)
        if not os.path.exists(p): open(p, 'wb').write(http(inc['url'], raw=True, timeout=180))
    return main

def dl_nasa(c):
    html = http_text(c['page'])
    links = sorted(set(re.findall(r'https://[^"\'\s]+?\.glb', html)))
    if not links: raise RuntimeError('no .glb link on ' + c['page'])
    return fetch_cached(links[0], 'nasa')

def dl_sketchfab(c):
    tok = os.environ.get('SKETCHFAB_TOKEN')
    if not tok: raise RuntimeError('SKETCHFAB_TOKEN not set (Sketchfab downloads need an API token)')
    d = http(f"https://api.sketchfab.com/v3/models/{c['id']}/download", headers={'Authorization': 'Token ' + tok})
    u = (d.get('glb') or {}).get('url')
    if u: return fetch_cached(u, 'sketchfab', c['id'] + '.glb')
    u = d['gltf']['url']; z = fetch_cached(u, 'sketchfab', c['id'] + '.zip'); return unzip_model(z)

def unzip_model(z):
    root = z + '_x'
    if not os.path.exists(root):
        with zipfile.ZipFile(z) as f: f.extractall(root)
    cands = [os.path.join(dp, fn) for dp, _, fns in os.walk(root) for fn in fns if fn.lower().endswith(('.glb', '.gltf'))]
    if not cands: raise RuntimeError('zip has no .glb/.gltf (FBX/OBJ: convert in Blender first)')
    return sorted(cands, key=lambda p: (not p.endswith('.glb'), len(p)))[0]

def download(c, res='1k'):
    s = c['source']
    if s == 'polyhaven': return dl_polyhaven_model(c, res)
    if s == 'nasa': return dl_nasa(c)
    if s == 'sketchfab': return dl_sketchfab(c)
    if c.get('glb'): return fetch_cached(c['glb'], s)
    raise RuntimeError('no download path for ' + s)

# ------------------------------------------------------------------ project bookkeeping
def manifest(proj):
    p = f'{proj}/assets/manifest.json'
    return json.load(open(p)) if os.path.exists(p) else {'models': {}, 'hdri': {}, 'textures': {}, 'geo': {}}

def save_manifest(proj, m):
    os.makedirs(f'{proj}/assets', exist_ok=True)
    json.dump(m, open(f'{proj}/assets/manifest.json', 'w'), indent=1, ensure_ascii=False)
    # credits
    lines = ['# Credits (generated by world-video bin/assets.py — keep with the video; put CC-BY lines in the video description/outro)', '']
    for kind in ['models', 'hdri', 'textures', 'geo']:
        for n, a in m.get(kind, {}).items():
            need = any(x in a.get('license', '') for x in ['BY', 'MIT', 'NASA'])
            lines.append(f"- **{n}** ({kind[:-1] if kind != 'geo' else 'map data'}): \"{a.get('title', n)}\" by {a.get('author', '?')} — {a.get('license')} — {a.get('page', '')}"
                         + ('  ← attribution REQUIRED' if need else ''))
    open(f'{proj}/CREDITS.md', 'w').write('\n'.join(lines) + '\n')
    # page-side index: which base64 asset scripts to load + credit lines the outro can show (CC-BY etc. REQUIRED, CC0 optional)
    files = [a['js'] for a in m.get('models', {}).values() if a.get('js')] + [a['file'] + '.js' for a in m.get('hdri', {}).values()]
    files += [a['file'] for a in m.get('geo', {}).values()]
    cred = [f"{a.get('title')} — {a.get('author')} ({a.get('license')})" for k in ['models', 'hdri', 'textures'] for a in m.get(k, {}).values()]
    open(f'{proj}/assets/index.js', 'w').write('window.WV_ASSET_FILES=' + json.dumps(files) + ';\nwindow.WV_CREDITS=' + json.dumps(cred, ensure_ascii=False) + ';\n')

def write_js(path, var, name, b):
    open(path + '.js', 'w').write(f"(window.{var}=window.{var}||{{}})[{json.dumps(name)}]='{base64.b64encode(b).decode()}';\n")

def safe_name(s): return re.sub(r'[^a-z0-9_]+', '_', s.lower()).strip('_')[:40] or 'model'

def install_model(proj, c, src, name, max_tex, compress=True, slim=True, webp=True):
    os.makedirs(f'{proj}/assets/models', exist_ok=True)
    dst = f'{proj}/assets/models/{name}.glb'
    src_bytes = os.path.getsize(src) if os.path.exists(src) else 0
    normalize(src, dst, max_tex, compress, slim, webp)
    bb = bbox_of(dst)
    write_js(dst, 'WV_GLB', name, open(dst, 'rb').read())
    m = manifest(proj)
    m['models'][name] = {k: c.get(k) for k in ['source', 'id', 'title', 'license', 'author', 'page']}
    ob = os.path.getsize(dst)
    m['models'][name].update({'file': f'assets/models/{name}.glb', 'js': f'assets/models/{name}.glb.js', 'bytes': ob,
                              'source_bytes': src_bytes, 'slim': bool(slim), 'meshopt': bool(slim and compress), 'webp': bool(slim and webp),
                              'bbox': bb, 'fetched': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'compressed': bool(compress)})
    save_manifest(proj, m)
    saving = f' (from {src_bytes/1e6:.2f} MB, -{100 - 100*ob/max(1,src_bytes):.0f}%)' if src_bytes and slim else ''
    print(f"GOT {name}: {c['source']}:{c['id']} '{c.get('title')}' {c['license']} by {c.get('author')} -> {dst} ({ob/1e6:.2f} MB{saving}) bbox {bb and bb['min']}..{bb and bb['max']}")
    if ob > 8e6: print(f"  WARN {name}.glb is {ob/1e6:.1f} MB -> {ob*4/3/1e6:.1f} MB as .glb.js (base64). Re-run with --max-tex 512 or pick a lighter model.")
    return dst

# ------------------------------------------------------------------ commands
def cmd_doctor():
    ok = True
    checks = [('polyhaven', 'https://api.polyhaven.com/types'), ('nasa', 'https://science.nasa.gov/wp-json/wp/v2/types'),
              ('khronos', 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/model-index.json'),
              ('smithsonian', 'https://3d-api.si.edu/api/v1.0/content/file/search?q=test'), ('sketchfab', 'https://api.sketchfab.com/v3/search?type=models&q=tree&count=1'),
              ('naturalearth', 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson'),
              ('polypizza', 'https://api.poly.pizza/v1.1/search/tree')]
    any_on = False
    for n, u in checks:
        try:
            h = {'x-auth-token': os.environ['POLYPIZZA_KEY']} if n == 'polypizza' and os.environ.get('POLYPIZZA_KEY') else {}
            urllib.request.urlopen(urllib.request.Request(u, headers={**UA, **h}), timeout=15); print(f'ok    {n}'); any_on = True
        except urllib.error.HTTPError as e: print(f'HTTP {e.code} {n}' + ('  (needs POLYPIZZA_KEY)' if n == 'polypizza' else '')); any_on = True
        except Exception as e: print(f'DOWN  {n} {str(e)[:60]}')
    for k in ['SKETCHFAB_TOKEN', 'POLYPIZZA_KEY', 'SI_API_KEY']: print(f"env   {k}: {'set' if os.environ.get(k) else 'not set'}")
    b = gt_install(); print('gltf-transform:', ' '.join(b) if b else 'MISSING (GLBs copied as-is; Draco files will not load)')
    gp = gltfpack_install(); print('gltfpack (meshoptimizer):', ' '.join(gp) if gp else 'MISSING (fallback: gltf-transform quantize/meshopt)')
    print('ONLINE' if any_on else 'OFFLINE -> use procedural fallback (lib/procedural)')
    return 0 if any_on else 3

def parse_opts(a):
    o = {}; rest = []; i = 0
    while i < len(a):
        if a[i].startswith('--'):
            k = a[i][2:]
            if k in ('compress', 'allow-sa', 'dry', 'no-slim', 'no-webp', 'plain'): o[k] = True; i += 1
            else: o[k] = a[i + 1]; i += 2
        else: rest.append(a[i]); i += 1
    return rest, o

def cmd_search(q, o):
    if not online(): print('OFFLINE'); return 3
    srcs = o.get('source', '').split(',') if o.get('source') else None
    cands, _ = search(q, srcs, int(o.get('limit', 8)))
    cands.sort(key=lambda c: -c['score'])
    for i, c in enumerate(cands[:int(o.get('limit', 8)) * 2]):
        print(f"{i:2d} {c['score']:.2f} {c['source']:<11} {str(c['id'])[:48]:<48} {c['license']:<22} {c['title'][:40]}")
    return 0 if cands else 2

def cmd_get(proj, q, o):
    os.makedirs(proj, exist_ok=True)
    if not online(): print('OFFLINE -> procedural fallback'); return 3
    gt_install()
    name = o.get('name'); res = o.get('res', '1k'); mt = int(o.get('max-tex', 1024))
    if re.match(r'^(polyhaven|khronos|nasa|smithsonian|sketchfab|polypizza|url):', q):
        s, ident = q.split(':', 1)
        c = {'source': s, 'id': ident, 'title': o.get('title', ident), 'license': o.get('license', '?'), 'author': o.get('author', '?'), 'page': o.get('page', ident), 'score': 1}
        if s == 'polyhaven':
            v = ph_list('models').get(ident) or {}
            c.update(title=v.get('name', ident), license='CC0-1.0', author=', '.join(v.get('authors', {}).keys()), page=f'https://polyhaven.com/a/{ident}')
        elif s == 'khronos':
            c['glb'] = next((x['glb'] for x in s_khronos(ident) if x['id'] == ident), None)
            c['page'] = f'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/{ident}'
        elif s in ('smithsonian', 'url'):
            c['glb'] = ident
        elif s == 'nasa':
            c.update(page=ident, author='NASA', license='NASA-MEDIA-GUIDELINES')
        cands = [c]
    else:
        srcs = o.get('source', '').split(',') if o.get('source') else None
        cands, _ = search(q, srcs, 8)
        cands = [c for c in cands if c['score'] >= float(o.get('min-score', .5))]
        cands.sort(key=lambda c: (-c['score'], DEFAULT_ORDER.index(c['source']) if c['source'] in DEFAULT_ORDER else 9))
        if not cands: print('NOTHING SUITABLE for', repr(q), '-> procedural fallback'); return 2
    pick = int(o.get('pick', -1))
    order = [cands[pick]] if pick >= 0 else cands[:6]
    for c in order:
        ok, why = verify_license(c, o.get('allow-sa'))
        if not ok: print('  skip', c['source'], c['id'], '-', why); continue
        if o.get('dry'): print('  would get', c); return 0
        try:
            src = download(c, res)
            return 0 if install_model(proj, c, src, name or safe_name(c.get('title') or str(c['id'])), mt, *_slim_opts(o)) else 1
        except Exception as e:
            print('  failed', c['source'], c['id'], '-', str(e)[:200])
    print('NOTHING USABLE for', repr(q), '-> procedural fallback'); return 2

def cmd_import(proj, f, o):
    lic = lic_norm(o.get('license'))
    if lic not in ALLOW and not (o.get('allow-sa') and 'SA' in lic): print('LICENSE REJECTED', lic, REJECT_HINT); return 4
    src = unzip_model(f) if f.lower().endswith('.zip') else f
    c = {'source': 'import', 'id': os.path.basename(f), 'title': o.get('title', os.path.basename(src)), 'license': lic, 'author': o.get('author', '?'), 'page': o.get('source', '')}
    gt_install(); install_model(proj, c, src, o.get('name') or safe_name(os.path.splitext(os.path.basename(src))[0]), int(o.get('max-tex', 1024)), *_slim_opts(o)); return 0

def ph_pick(q, t):
    L = ph_list(t)
    if q in L: return q
    c = s_polyhaven(q, t)
    return c[0]['id'] if c else None

def cmd_hdri(proj, q, o):
    if not online(): print('OFFLINE'); return 3
    i = ph_pick(q, 'hdris')
    if not i: print('NOTHING SUITABLE'); return 2
    res = o.get('res', '1k'); f = http(f'https://api.polyhaven.com/files/{i}')['hdri']
    r = res if res in f else sorted(f, key=lambda k: int(k[:-1]))[0]
    src = fetch_cached(f[r]['hdr']['url'], 'polyhaven_hdri')
    os.makedirs(f'{proj}/assets/hdri', exist_ok=True); dst = f'{proj}/assets/hdri/{i}.hdr'; shutil.copy(src, dst)
    write_js(dst, 'WV_HDR', i, open(dst, 'rb').read())
    v = ph_list('hdris')[i]; m = manifest(proj)
    m['hdri'][i] = {'source': 'polyhaven', 'id': i, 'title': v.get('name'), 'license': 'CC0-1.0', 'author': ', '.join(v.get('authors', {})), 'page': f'https://polyhaven.com/a/{i}', 'file': f'assets/hdri/{i}.hdr'}
    save_manifest(proj, m); print('GOT HDRI', i, dst); return 0

def cmd_texture(proj, q, o):
    if not online(): print('OFFLINE'); return 3
    i = ph_pick(q, 'textures')
    if not i: print('NOTHING SUITABLE'); return 2
    res = o.get('res', '1k'); f = http(f'https://api.polyhaven.com/files/{i}')
    os.makedirs(f'{proj}/assets/textures', exist_ok=True); got = []
    for key, short in [('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')]:
        if key in f:
            e = f[key].get(res) or next(iter(f[key].values()))
            u = (e.get('jpg') or e.get('png'))['url']; src = fetch_cached(u, 'polyhaven_tex')
            dst = f'{proj}/assets/textures/{i}_{short}{os.path.splitext(u)[1]}'; shutil.copy(src, dst)
            write_js(dst, 'WV_IMG', f'{i}_{short}', open(dst, 'rb').read()); got.append(dst)
    v = ph_list('textures')[i]; m = manifest(proj)
    m['textures'][i] = {'source': 'polyhaven', 'id': i, 'title': v.get('name'), 'license': 'CC0-1.0', 'author': ', '.join(v.get('authors', {})), 'page': f'https://polyhaven.com/a/{i}', 'files': got}
    save_manifest(proj, m); print('GOT TEXTURE', i, got); return 0

def cmd_geo(proj, o):
    sc = o.get('scale', '110m'); os.makedirs(f'{proj}/assets/geo', exist_ok=True)
    out = {}
    for layer in ['land', 'coastline']:
        u = f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_{sc}_{layer}.geojson'
        try: g = json.load(open(fetch_cached(u, 'naturalearth')))
        except Exception as e: print('geo download failed:', str(e)[:120], '-> globe uses its stylized fallback'); return 3
        rings = []
        for ft in g['features']:
            geom = ft['geometry']; t = geom['type']; cs = geom['coordinates']
            polys = [cs] if t in ('Polygon', 'LineString') else cs
            for p in polys:
                rr = p if t in ('Polygon', 'MultiPolygon') else [p]
                for ring in rr: rings.append([[round(x, 2), round(y, 2)] for x, y in ring])
        out[layer] = rings
    open(f'{proj}/assets/geo/land.js', 'w').write('window.GEO_LAND=' + json.dumps(out['land'], separators=(',', ':')) + ';\nwindow.GEO_COAST=' + json.dumps(out['coastline'], separators=(',', ':')) + ';\n')
    m = manifest(proj); m['geo']['naturalearth_' + sc] = {'source': 'naturalearth', 'id': sc, 'title': f'Natural Earth {sc} land + coastline', 'license': 'PUBLIC-DOMAIN', 'author': 'Natural Earth', 'page': 'https://www.naturalearthdata.com/', 'file': 'assets/geo/land.js'}
    save_manifest(proj, m); print('GEO OK', f'{proj}/assets/geo/land.js', len(out['land']), 'land rings', len(out['coastline']), 'coast lines'); return 0

def cmd_list(proj):
    m = manifest(proj)
    for k in m:
        for n, a in m[k].items(): print(f"{k:<9} {n:<24} {a.get('license'):<22} {a.get('source')}:{str(a.get('id'))[:40]} {a.get('bytes', '')}")
    return 0

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    c = a[0]; rest, o = parse_opts(a[1:])
    if c == 'doctor': sys.exit(cmd_doctor())
    if c == 'search': sys.exit(cmd_search(' '.join(rest), o))
    if c == 'get': sys.exit(cmd_get(os.path.abspath(rest[0]), ' '.join(rest[1:]), o))
    if c == 'import': sys.exit(cmd_import(os.path.abspath(rest[0]), rest[1], o))
    if c == 'hdri': sys.exit(cmd_hdri(os.path.abspath(rest[0]), ' '.join(rest[1:]), o))
    if c == 'texture': sys.exit(cmd_texture(os.path.abspath(rest[0]), ' '.join(rest[1:]), o))
    if c == 'geo': sys.exit(cmd_geo(os.path.abspath(rest[0]), o))
    if c == 'list': sys.exit(cmd_list(os.path.abspath(rest[0])))
    print(__doc__); sys.exit(1)
