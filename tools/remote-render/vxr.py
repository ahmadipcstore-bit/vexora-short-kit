#!/usr/bin/env python3
"""Client for the user's Windows VEXORA render agent.
  vxr.py url <https://x.trycloudflare.com>      save the session URL
  vxr.py ping
  vxr.py upload <local_proj_dir> [slug] [--replace]   (skips out/ qa/ final/*.mp4)
  vxr.py run <slug> <cmd> [args...]              start + wait, prints log tail
  vxr.py loop <slug> <cmd> <DONE-marker> [args]  repeat until marker in log
  vxr.py get <slug> <remote_path> <local_path>
  vxr.py ls <slug> [dir]
"""
import sys, os, json, time, io, zipfile, urllib.request, urllib.error
D = os.path.dirname(os.path.abspath(__file__))
TOKEN = open(f'{D}/token').read().strip()


def base():
    return open(f'{D}/url').read().strip().rstrip('/')


def req(method, path, data=None, ctype='application/json', timeout=90, raw=False):
    r = urllib.request.Request(base() + path, data=data, method=method, headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': ctype, 'User-Agent': 'vxr/1'})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as f:
            b = f.read(); return b if raw else json.loads(b)
    except urllib.error.HTTPError as e:
        b = e.read(); 
        try: return json.loads(b)
        except Exception: return {'error': f'HTTP {e.code}', 'body': b[:300].decode('utf-8', 'replace')}


def run(slug, cmd, args, quiet=False):
    for _ in range(30):
        j = req('POST', '/run', json.dumps({'proj': slug, 'cmd': cmd, 'args': args}).encode())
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
        data = buf.getvalue(); print('zip', len(data) // 1024, 'KB')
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


if __name__ == '__main__':
    main(sys.argv[1:])
