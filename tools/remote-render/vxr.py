#!/usr/bin/env python3
"""Client for the user's Windows VEXORA render agent.
  vxr.py url <https://x.trycloudflare.com>      save the session URL (next to this file, in `url`)
  vxr.py ping
  vxr.py upload <local_proj_dir> [slug] [--replace]   slim zip: skips out/ qa/ final/*.mp4, .git/ __pycache__/ *.pyc,
                                                        audio/raw*, narration_<hash>.wav, music_src.*, voice_norm.wav,
                                                        *.part *.raw *.f32, .DS_Store, and every .glb that has a .glb.js bundle
  vxr.py run <slug> <cmd> [args...]              start + wait, prints log tail
  vxr.py loop <slug> <cmd> <DONE-marker> [args]  repeat until marker in log
  vxr.py redo <slug> <seg>                       delete one segment so it is re-rendered
  vxr.py get <slug> <remote_path> <local_path>
  vxr.py ls <slug> [dir]

After `get` downloads a final mp4 (…/final/<slug>.mp4) it AUTOMATICALLY runs the 60-frames-per-minute (1 frame/s) final review
(`bin/vx.py final-check <proj>` → qa/final_check_sheet_*.jpg, ≤ 20 frames per sheet) and prints the sheet paths (SKILL §14b.4, v2.1.0):
read_file EVERY sheet and look at every frame BEFORE sending the video to Telegram / the user.

Every request MUST identify the agent (SKILL §14b.1, v2.0):
  pass `--agent <AgentName>` (or `--agent=<AgentName>`) anywhere in the command line, or set env VX_AGENT_NAME.
  The real agent name (e.g. Pick, Muse, hark1) is sent as the `X-Agent-Name` header
  and in the /run payload; an empty name or the placeholder `Agent` is refused.
  The token and the session URL are read from the files `token` and `url` next to this script (never share them).
"""
import sys, os, json, time, io, glob, zipfile, subprocess, urllib.request, urllib.error
D = os.path.dirname(os.path.abspath(__file__))
AGENT = (os.environ.get('VX_AGENT_NAME') or '').strip()

# upload slimming (v2.1.0, SKILL §14b.2): the render PC only needs the project text + bundled assets. Never upload:
#   out/ qa/ (renders / QA), .git/ .cache/ __pycache__/ node_modules/ .node/ (history + caches), *.pyc *.part *.raw *.f32 *.DS_Store,
#   raw/intermediate audio (audio/raw*, narration_<hash>.wav, music_src.*, mix.wav, voice_norm.wav), and a .glb whose .glb.js bundle
#   exists (the page loads the base64 .glb.js; the binary is a duplicate).
SKIP_DIRS = {'out', 'qa', '.git', '.cache', '__pycache__', 'node_modules', '.node'}


def _zip_skip(rel, all_names=None):
    rel = rel.replace(os.sep, '/')
    parts = [x for x in rel.split('/') if x]
    if not parts: return True
    if any(x in SKIP_DIRS for x in parts[:-1]): return True
    base = parts[-1]
    if base == '.DS_Store' or base.endswith(('.pyc', '.part', '.raw', '.f32')): return True
    if len(parts) >= 2 and parts[-2] == 'audio' and (base.startswith('raw') or base.startswith('music_src.')
                                                      or base == 'voice_norm.wav'
                                                      or (base.startswith('narration_') and base.endswith('.wav'))): return True
    if len(parts) >= 2 and parts[-2] == 'final' and base.lower().endswith('.mp4'): return True
    if base.lower().endswith('.glb') and all_names is not None and (rel + '.js') in all_names: return True
    return False


def _read_secret(name):
    p = os.path.join(D, name)
    if not os.path.exists(p):
        raise SystemExit(f'vxr: missing `{name}` file next to vxr.py ({p}) — ask the owner for the session URL/token (never share them).')
    v = open(p).read().strip()
    if not v: raise SystemExit(f'vxr: `{name}` is empty ({p}).')
    return v


def set_agent(name):
    global AGENT
    AGENT = (name or '').strip()


def final_check(local_path):
    """v2.1.0 (SKILL §14b.4 / §16.1b): right after a successful download of final/<slug>.mp4, run the 60-frames-per-minute
    (1 frame/s) review of bin/vx.py final-check on that project and print the qa/final_check_sheet_*.jpg paths + MUST-read reminder."""
    p = os.path.abspath(local_path)
    if not p.lower().endswith('.mp4') or os.path.basename(os.path.dirname(p)) != 'final': return
    proj = os.path.dirname(os.path.dirname(p)); kit = os.path.dirname(os.path.dirname(D)); vx = os.path.join(kit, 'bin', 'vx.py')
    if not os.path.exists(vx): print('FINAL-CHECK skipped: bin/vx.py not found next to tools/ — run `vx.py final-check` yourself.'); return
    print('FINAL-CHECK: final mp4 downloaded — running 60 frames/min (1 frame/s) review (vx.py final-check) …', flush=True)
    try:
        rc = subprocess.run([sys.executable, vx, 'final-check', proj]).returncode
    except Exception as e:
        rc = 1; print('FINAL-CHECK could not run:', repr(e))
    sheets = sorted(glob.glob(os.path.join(proj, 'qa', 'final_check_sheet_*.jpg')))
    for s in sheets: print('FINAL-CHECK SHEET:', s)
    if rc == 0:
        print('MUST (v2.1.0, SKILL §14b.4 / §16.1b): read_file EVERY sheet above and look at every frame of the FINAL mp4 (60 frames/min = 1/s) BEFORE sending it to Telegram / the user — no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame.')
    else:
        print('FINAL-CHECK FAILED (rc=%d) — do NOT deliver this video until it passes.' % rc)


def check_agent():
    if not AGENT or AGENT.lower() == 'agent':
        raise SystemExit('X-Agent-Name is REQUIRED: pass --agent <YourRealName> or set VX_AGENT_NAME (never empty or "Agent").')


def base():
    return _read_secret('url').rstrip('/')


def req(method, path, data=None, ctype='application/json', timeout=90, raw=False):
    check_agent()
    r = urllib.request.Request(base() + path, data=data, method=method, headers={'Authorization': 'Bearer ' + _read_secret('token'), 'Content-Type': ctype, 'User-Agent': 'vxr/2', 'X-Agent-Name': AGENT})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as f:
            b = f.read(); return b if raw else json.loads(b)
    except urllib.error.HTTPError as e:
        b = e.read()
        try: return json.loads(b)
        except Exception: return {'error': f'HTTP {e.code}', 'body': b[:300].decode('utf-8', 'replace')}


def run(slug, cmd, args, quiet=False):
    check_agent()
    j = {}
    for _ in range(30):
        j = req('POST', '/run', json.dumps({'proj': slug, 'cmd': cmd, 'args': args, 'agent': AGENT}).encode())
        if j.get('error') == 'busy': time.sleep(10); continue
        break
    if 'id' not in j: print('RUN FAILED', j); return None
    jid = j['id']
    while True:
        time.sleep(5)
        s = req('GET', f'/job?id={jid}&tail=4000')
        if s.get('error'): print('poll', s); time.sleep(5); continue
        if not s['running']:
            if not quiet: print(s['log'])
            print(f"[{cmd}] rc={s['rc']} {s['elapsed']}s"); return s


def make_upload_zip(src, slug=None):
    """slim zip of a project dir for the render PC (see _zip_skip). Returns (bytes, count, skipped list)."""
    paths = []
    for r, ds, fs in os.walk(src):
        ds[:] = sorted(d for d in ds if d not in SKIP_DIRS)
        for f in fs:
            paths.append(os.path.relpath(os.path.join(r, f), src).replace(os.sep, '/'))
    names = set(paths)
    buf = io.BytesIO(); n = 0; skipped = []
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel in sorted(paths):
            if _zip_skip(rel, names): skipped.append(rel); continue
            z.write(os.path.join(src, rel), rel); n += 1
    return buf.getvalue(), n, skipped


def main(a):
    global AGENT
    a = list(a)
    keep = []; i = 0
    while i < len(a):
        if a[i] == '--agent': set_agent(a[i + 1] if i + 1 < len(a) else ''); i += 2; continue
        if a[i].startswith('--agent='): set_agent(a[i].split('=', 1)[1]); i += 1; continue
        keep.append(a[i]); i += 1
    a = keep
    if not a: raise SystemExit(__doc__)
    c = a[0]
    if c == 'url': open(f'{D}/url', 'w').write(a[1].strip()); print('saved')
    elif c == 'ping': print(req('GET', '/ping'))
    elif c == 'ls': print(json.dumps(req('GET', f'/list?proj={a[1]}&dir={a[2] if len(a) > 2 else ""}'), ensure_ascii=False, indent=1))
    elif c == 'upload':
        src = a[1]; rest = [x for x in a[2:] if not x.startswith('--')]
        if not os.path.isdir(src): raise SystemExit(f'vxr upload: not a project directory: {src}')
        slug = rest[0] if rest else os.path.basename(src.rstrip('/'))
        data, n, skipped = make_upload_zip(src)
        print(f'zip {len(data) / 1e6:.2f} MB ({n} files; {len(skipped)} skipped: out/qa/.git/__pycache__/raw audio/duplicate .glb …)')
        print(req('PUT', f'/upload?proj={slug}' + ('&replace=1' if '--replace' in a else ''), data, 'application/zip', timeout=600))
    elif c == 'run': run(a[1], a[2], a[3:])
    elif c == 'redo': print(req('POST', '/redo', json.dumps({'proj': a[1], 'seg': int(a[2])}).encode()))
    elif c == 'loop':
        slug, cmd, mark = a[1], a[2], a[3]
        for i in range(100):
            s = run(slug, cmd, a[4:], quiet=True)
            if s is None: break
            print(s['log'][-400:])
            if mark in s['log']: break
    elif c == 'get':
        b = req('GET', f'/file?proj={a[1]}&path={urllib.request.quote(a[2])}', raw=True, timeout=600)
        if isinstance(b, dict): print(b); return
        os.makedirs(os.path.dirname(os.path.abspath(a[3])), exist_ok=True); open(a[3], 'wb').write(b); print('got', a[3], len(b))
        final_check(a[3])
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
