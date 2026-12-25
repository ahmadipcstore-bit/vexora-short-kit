#!/usr/bin/env python3
"""VEXORA render agent: lets Hark run ONLY whitelisted vx.py commands on this PC.
Listens on 127.0.0.1:8765 (reached through a Cloudflare quick tunnel). Every request needs the token in .agent_token.
"""
import os, sys, json, re, hmac, uuid, time, signal, shutil, zipfile, threading, subprocess, urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJECTS = os.path.join(ROOT, 'projects')
KIT = os.path.join(ROOT, 'vexora-short')
VX = os.path.join(KIT, 'bin', 'vx.py')
JOBDIR = os.path.join(ROOT, '.agent_jobs')
_TP = os.path.join(ROOT, '.agent_token')
if not os.path.exists(_TP):
    import secrets as _s
    open(_TP, 'w', encoding='utf-8').write(_s.token_urlsafe(32))
    print('[agent] new token written to', _TP)
TOKEN = open(_TP, encoding='utf-8').read().strip()
PORT = int(os.environ.get('VX_AGENT_PORT', '8765'))
ALLOWED = {'doctor', 'check', 'still', 'beatstills', 'preview', 'mix', 'chunk', 'encode', 'assemble', 'motion', 'cover', 'frames', 'deliver'}
ARG_RE = re.compile(r'^[-A-Za-z0-9_.=,]{1,40}$')
SLUG_RE = re.compile(r'^[A-Za-z0-9_-]{1,64}$')
MAX_UPLOAD = 1024 * 1024 * 1024
JOBS = {}
MAX_FINISHED_JOBS = 100
JOB_TTL_S = 6 * 3600
os.makedirs(PROJECTS, exist_ok=True); os.makedirs(JOBDIR, exist_ok=True)


def prune_jobs():
    now = time.time()
    finished = sorted(
        ((k, j) for k, j in JOBS.items() if not j.get('running')),
        key=lambda x: x[1].get('end', x[1].get('start', 0))
    )
    for idx, (k, j) in enumerate(finished):
        age = now - j.get('end', j.get('start', now))
        if age > JOB_TTL_S or idx < len(finished) - MAX_FINISHED_JOBS:
            JOBS.pop(k, None)


def env():
    e = dict(os.environ)
    e.update({'VX_KIT': KIT, 'PYTHONIOENCODING': 'utf-8', 'PYTHONUTF8': '1'})
    e.setdefault('VX_GPU', '1'); e.setdefault('VX_ANGLE', 'd3d11')
    return e


def inside(base, p):
    base = os.path.realpath(base); p = os.path.realpath(p)
    return p == base or p.startswith(base + os.sep)


def run_job(jid, argv):
    j = JOBS[jid]
    with open(j['log'], 'w', encoding='utf-8', errors='replace') as lf:
        try:
            pr = subprocess.Popen(argv, stdout=lf, stderr=subprocess.STDOUT, cwd=ROOT, env=env())
            j['pid'] = pr.pid; j['rc'] = pr.wait()
        except Exception as ex:
            lf.write(f'AGENT ERROR {ex!r}\n'); j['rc'] = -1
    j['end'] = time.time(); j['running'] = False


class H(BaseHTTPRequestHandler):
    server_version = 'vx-agent/2'

    def log_message(self, fmt, *a):
        sys.stdout.write('%s %s\n' % (time.strftime('%H:%M:%S'), fmt % a))

    def send(self, code, obj=None, raw=None, ctype='application/json'):
        body = raw if raw is not None else json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code); self.send_header('Content-Type', ctype); self.send_header('Content-Length', str(len(body))); self.end_headers()
        self.wfile.write(body)

    def auth(self):
        h = self.headers.get('Authorization', '')
        ok = h.startswith('Bearer ') and hmac.compare_digest(h[7:].strip(), TOKEN)
        if not ok: self.send(401, {'error': 'unauthorized'})
        return ok

    def q(self):
        u = urllib.parse.urlparse(self.path)
        return u.path, {k: v[0] for k, v in urllib.parse.parse_qs(u.query).items()}

    def proj(self, qs):
        s = qs.get('proj', '')
        if not SLUG_RE.match(s): self.send(400, {'error': 'bad proj'}); return None
        return os.path.join(PROJECTS, s)

    def do_GET(self):
        if not self.auth(): return
        path, qs = self.q()
        if path == '/ping':
            projs = sorted(d for d in os.listdir(PROJECTS) if os.path.isdir(os.path.join(PROJECTS, d)))
            busy = [k for k, j in JOBS.items() if j['running']]
            return self.send(200, {'ok': True, 'version': 2, 'python': sys.executable, 'projects': projs, 'busy': busy, 'env': {k: env().get(k) for k in ('VX_GPU', 'VX_ANGLE')}})
        if path == '/job':
            j = JOBS.get(qs.get('id', ''))
            if not j: return self.send(404, {'error': 'no job'})
            try: tail = open(j['log'], encoding='utf-8', errors='replace').read()[-int(qs.get('tail', 6000)):]
            except Exception: tail = ''
            return self.send(200, {'id': qs['id'], 'cmd': j['cmd'], 'running': j['running'], 'rc': j.get('rc'), 'elapsed': round((j.get('end') or time.time()) - j['start'], 1), 'log': tail})
        if path == '/list':
            d = self.proj(qs)
            if not d: return
            sub = os.path.join(d, qs.get('dir', ''))
            if not inside(d, sub) or not os.path.isdir(sub): return self.send(404, {'error': 'no dir'})
            out = []
            for n in sorted(os.listdir(sub))[:5000]:
                p = os.path.join(sub, n); out.append({'name': n, 'dir': os.path.isdir(p), 'size': os.path.getsize(p) if os.path.isfile(p) else 0})
            return self.send(200, {'items': out})
        if path == '/file':
            d = self.proj(qs)
            if not d: return
            p = os.path.join(d, qs.get('path', ''))
            if not inside(d, p) or not os.path.isfile(p): return self.send(404, {'error': 'no file'})
            size = os.path.getsize(p)
            self.send_response(200); self.send_header('Content-Type', 'application/octet-stream'); self.send_header('Content-Length', str(size)); self.end_headers()
            with open(p, 'rb') as f: shutil.copyfileobj(f, self.wfile, 1 << 20)
            return
        self.send(404, {'error': 'unknown'})

    def do_PUT(self):
        if not self.auth(): return
        path, qs = self.q()
        if path != '/upload': return self.send(404, {'error': 'unknown'})
        d = self.proj(qs)
        if not d: return
        n = int(self.headers.get('Content-Length', '0'))
        if n <= 0 or n > MAX_UPLOAD: return self.send(400, {'error': 'bad size'})
        tmp = os.path.join(JOBDIR, 'up_' + uuid.uuid4().hex + '.zip')
        with open(tmp, 'wb') as f:
            left = n
            while left > 0:
                b = self.rfile.read(min(left, 1 << 20))
                if not b: break
                f.write(b); left -= len(b)
        stage = os.path.join(JOBDIR, 'stage_' + uuid.uuid4().hex)
        try:
            os.makedirs(stage, exist_ok=True); cnt = 0
            with zipfile.ZipFile(tmp) as z:
                for m in z.infolist():
                    t = os.path.join(stage, m.filename)
                    if not inside(stage, t): continue
                    if m.is_dir(): os.makedirs(t, exist_ok=True); continue
                    os.makedirs(os.path.dirname(t), exist_ok=True)
                    with z.open(m) as s, open(t, 'wb') as o: shutil.copyfileobj(s, o, 1 << 20)
                    cnt += 1
            if qs.get('replace') == '1':
                if os.path.isdir(d): shutil.rmtree(d)
                os.replace(stage, d)
            else:
                os.makedirs(d, exist_ok=True)
                shutil.copytree(stage, d, dirs_exist_ok=True)
        except Exception as ex:
            return self.send(400, {'error': f'unzip failed {ex!r}'})
        finally:
            if os.path.isdir(stage):
                shutil.rmtree(stage, ignore_errors=True)
            try: os.remove(tmp)
            except Exception: pass
        self.send(200, {'ok': True, 'files': cnt})

    def do_POST(self):
        if not self.auth(): return
        path, qs = self.q()
        n = int(self.headers.get('Content-Length', '0') or 0)
        try: body = json.loads(self.rfile.read(n) or b'{}') if n < 100000 else {}
        except Exception: body = {}
        if path == '/kill':
            j = JOBS.get(body.get('id', ''))
            if j and j['running'] and j.get('pid'):
                if os.name == 'nt':
                    subprocess.run(['taskkill', '/PID', str(j['pid']), '/T', '/F'], capture_output=True)
                else:
                    try: os.kill(j['pid'], signal.SIGTERM)
                    except ProcessLookupError: pass
            return self.send(200, {'ok': True})
        if path == '/redo':
            # delete one encoded segment (and the frames it would cover) so chunk/encode re-render it
            slug = body.get('proj', ''); seg = body.get('seg')
            if not SLUG_RE.match(slug) or not isinstance(seg, int) or seg < 0 or seg % 300: return self.send(400, {'error': 'bad args'})
            if any(j['running'] for j in JOBS.values()): return self.send(409, {'error': 'busy'})
            d = os.path.join(PROJECTS, slug); gone = []
            sp = os.path.join(d, 'out', 'segs', f's{seg:06d}.mp4')
            if os.path.isfile(sp): os.remove(sp); gone.append(os.path.basename(sp))
            for n in range(seg, seg + 300):
                fp = os.path.join(d, 'out', 'frames', f'{n:06d}.jpg')
                if os.path.isfile(fp): os.remove(fp); gone.append(os.path.basename(fp))
            fin = os.path.join(d, 'out', 'video.mp4')
            if os.path.isfile(fin): os.remove(fin); gone.append('video.mp4')
            return self.send(200, {'ok': True, 'removed': len(gone), 'sample': gone[:5]})
        if path != '/run': return self.send(404, {'error': 'unknown'})
        cmd = body.get('cmd'); args = body.get('args') or []; slug = body.get('proj', '')
        if cmd not in ALLOWED: return self.send(400, {'error': 'cmd not allowed'})
        if not SLUG_RE.match(slug): return self.send(400, {'error': 'bad proj'})
        if not isinstance(args, list) or len(args) > 20 or not all(isinstance(a, str) and ARG_RE.match(a) for a in args):
            return self.send(400, {'error': 'bad args'})
        if any(j['running'] for j in JOBS.values()): return self.send(409, {'error': 'busy'})
        d = os.path.join(PROJECTS, slug)
        if cmd != 'doctor' and not os.path.isdir(d): return self.send(404, {'error': 'no project'})
        prune_jobs()
        jid = uuid.uuid4().hex[:12]
        JOBS[jid] = {'cmd': [cmd, slug, *args], 'running': True, 'start': time.time(), 'log': os.path.join(JOBDIR, jid + '.log')}
        threading.Thread(target=run_job, args=(jid, [sys.executable, VX, cmd, d, *args]), daemon=True).start()
        self.send(200, {'id': jid})


if __name__ == '__main__':
    print(f'VEXORA agent on 127.0.0.1:{PORT}  projects: {PROJECTS}')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
