#!/usr/bin/env python3
"""Client for the user's Windows VEXORA render agent.
  vxr.py url <https://x.trycloudflare.com>      save the session URL
  vxr.py ping
  vxr.py upload <local_proj_dir> [slug] [--replace]   (skips out/ qa/ final/*.mp4)
  vxr.py run <slug> <cmd> [args...]              start + wait, prints log tail
  vxr.py loop <slug> <cmd> <DONE-marker> [args]  repeat until marker in log
  vxr.py get <slug> <remote_path> <local_path>
  vxr.py ls <slug> [dir]

After `get` downloads a final mp4 (…/final/<slug>.mp4) it AUTOMATICALLY runs the 30-frames-per-minute final review
(`bin/vx.py final-check <proj>` → qa/final_check_sheet_*.jpg) and prints the sheet paths (SKILL §14b.4, v2.0.1):
read_file EVERY sheet and look at every frame BEFORE sending the video to Telegram / the user.

Every request MUST identify the agent (SKILL §14b.1, v2.0):
  pass `--agent <AgentName>` anywhere in the command line, or set env VX_AGENT_NAME.
  The real agent name (e.g. Pick, Muse, hark1) is sent as the `X-Agent-Name` header
  and in the /run payload; an empty name or the placeholder `Agent` is refused.
"""
import sys, os, json, time, io, glob, zipfile, subprocess, urllib.request, urllib.error
D = os.path.dirname(os.path.abspath(__file__))
TOKEN = open(f'{D}/token').read().strip()
AGENT = (os.environ.get('VX_AGENT_NAME') or '').strip()


def set_agent(name):
    global AGENT
    AGENT = (name or '').strip()


def final_check(local_path):
    """v2.0.1 (SKILL §14b.4 / §16.1b): right after a successful download of final/<slug>.mp4, run the 30-frames-per-minute review
    of bin/vx.py final-check on that project and print the qa/final_check_sheet_*.jpg paths + the MUST-read reminder."""
    p = os.path.abspath(local_path)
    if not p.lower().endswith('.mp4') or os.path.basename(os.path.dirname(p)) != 'final': return
    proj = os.path.dirname(os.path.dirname(p)); kit = os.path.dirname(os.path.dirname(D)); vx = os.path.join(kit, 'bin', 'vx.py')
    print('FINAL-CHECK: final mp4 downloaded — running 30 frames/min review (vx.py final-check) …', flush=True)
    try:
        rc = subprocess.run([sys.executable, vx, 'final-check', proj]).returncode
    except Exception as e:
        rc = 1; print('FINAL-CHECK could not run:', repr(e))
    sheets = sorted(glob.glob(os.path.join(proj, 'qa', 'final_check_sheet_*.jpg')))
    for s in sheets: print('FINAL-CHECK SHEET:', s)
    if rc == 0:
        print('MUST (v2.0.1, SKILL §14b.4 / §16.1b): read_file EVERY sheet above and look at every frame of the FINAL mp4 BEFORE sending it to Telegram / the user — no black bars, no cropped frame, no unreadable text, no incomplete model, no frozen frame.')
    else:
        print('FINAL-CHECK FAILED (rc=%d) — do NOT deliver this video until it passes.' % rc)


def check_agent():
    if not AGENT or AGENT.lower() == 'agent':
        raise SystemExit('X-Agent-Name is REQUIRED: pass --agent <YourRealName> or set VX_AGENT_NAME (never empty or "Agent").')


def base():
    return open(f'{D}/url').read().strip().rstrip('/')


def req(method, path, data=None, ctype='application/json', timeout=90, raw=False):
    check_agent()
    r = urllib.request.Request(base() + path, data=data, method=method, headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': ctype, 'User-Agent': 'vxr/2', 'X-Agent-Name': AGENT})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as f:
            b = f.read(); return b if raw else json.loads(b)
    except urllib.error.HTTPError as e:
        b = e.read();
        try: return json.loads(b)
        except Exception: return {'error': f'HTTP {e.code}', 'body': b[:300].decode('utf-8', 'replace')}


def run(slug, cmd, args, quiet=False):
    check_agent()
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


def main(a):
    global AGENT
    a = list(a)
    if '--agent' in a:
        i = a.index('--agent'); set_agent(a[i + 1] if i + 1 < len(a) else ''); del a[i:i + 2]
    if not a: raise SystemExit(__doc__)
    c = a[0]
    if c == 'url': open(f'{D}/url', 'w').write(a[1]); print('saved')
    elif c == 'ping': print(req('GET', '/ping'))
    elif c == 'ls': print(json.dumps(req('GET', f'/list?proj={a[1]}&dir={a[2] if len(a) > 2 else ""}'), ensure_ascii=False, indent=1))
    elif c == 'upload':
        src = a[1]; slug = a[2] if len(a) > 2 and not a[2].startswith('--') else os.path.basename(src.rstrip('/'))
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
            for r, ds, fs in os.walk(src):
                rel = os.path.relpath(r, src)
                if rel.split(os.sep)[0] in ('out', 'qa'): continue
                for f in fs:
                    if rel == 'final' and f.endswith('.mp4'): continue
                    z.write(os.path.join(r, f), os.path.normpath(os.path.join(rel, f)).replace(os.sep, '/'))
        data = buf.getvalue(); print('zip', len(data) / 1e6, 'MB')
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


if __name__ == '__main__':
    main(sys.argv[1:])
