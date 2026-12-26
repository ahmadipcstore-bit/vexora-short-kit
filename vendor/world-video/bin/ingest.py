#!/usr/bin/env python3
"""world-video ingestion + fact gate.

  python3 ingest.py ingest <proj> <input> [--title T]
        input = lesson/any .html | http(s) URL (news/article/wiki) | .pdf | .txt/.md | .docx | '-' (stdin text)
        writes <proj>/src/source.txt (clean text, headings kept as '# ', lists as '- ', tables as ' | ' rows, Q&A <details> kept),
               <proj>/src/source.json (type, title, url, author, published, fetched_at, sha256, chars),
               <proj>/src/raw.<ext> (snapshot of what was read) and <proj>/src/facts.md (claims table to fill — template if absent)
  python3 ingest.py verify <proj>
        FACT GATE: every row in src/facts.md must have a quote that appears (normalised) in src/source.txt (or in an extra
        verified source listed with its own src/extra_*.txt); every number spoken in narration.js must appear in facts.md.
        exit 0 = VERIFY OK, 2 = problems (listed).
Rules (docs/02-ingest-and-facts.md): facts only from the provided content; for URLs/news the claim must be quoted from the fetched
page; research beyond the source only when the user asks, and each extra source is ingested the same way (ingest <proj> <url> --as extra).
"""
import sys, os, re, json, hashlib, datetime, subprocess, urllib.request, unicodedata

UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) world-video-ingest/1.0'}

def norm(s):
    s = unicodedata.normalize('NFKC', s)
    for a, b in [('ي', 'ی'), ('ك', 'ک'), ('ة', 'ه'), ('ۀ', 'ه'), ('\u200c', ' '), ('\u00a0', ' '), ('–', '-'), ('—', '-'), ('’', "'"), ('“', '"'), ('”', '"')]: s = s.replace(a, b)
    s = s.translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩', '01234567890123456789'))
    return re.sub(r'\s+', ' ', s).strip().lower()

def html_to_text(html):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, 'lxml')
    for x in soup(['script', 'style', 'noscript', 'svg', 'nav', 'footer', 'header', 'form', 'iframe']): x.decompose()
    out = []
    for el in soup.body.descendants if soup.body else []:
        if getattr(el, 'name', None) in ('h1', 'h2', 'h3', 'h4'):
            out.append('\n# ' + el.get_text(' ', strip=True))
        elif getattr(el, 'name', None) == 'p' or getattr(el, 'name', None) == 'blockquote':
            t = el.get_text(' ', strip=True)
            if t: out.append(t)
        elif getattr(el, 'name', None) == 'li':
            t = el.get_text(' ', strip=True)
            if t: out.append('- ' + t)
        elif getattr(el, 'name', None) == 'tr':
            cells = [c.get_text(' ', strip=True) for c in el.find_all(['td', 'th'])]
            if any(cells): out.append(' | '.join(cells))
        elif getattr(el, 'name', None) == 'summary':
            out.append('Q: ' + el.get_text(' ', strip=True))
        elif getattr(el, 'name', None) in ('figcaption', 'caption'):
            out.append('[caption] ' + el.get_text(' ', strip=True))
        elif getattr(el, 'name', None) == 'img' and el.get('alt'):
            out.append('[image] ' + el['alt'])
    # de-duplicate nested repeats (li inside p etc.)
    res = []; seen = set()
    for l in out:
        k = norm(l)
        if k and k not in seen: res.append(l); seen.add(k)
    return '\n'.join(res)

def from_url(u):
    raw = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
    html = raw.decode('utf-8', 'replace'); meta = {'url': u}
    try:
        import trafilatura
        txt = trafilatura.extract(html, include_tables=True, include_comments=False, favor_recall=True, output_format='txt')
        md = trafilatura.extract_metadata(html)
        if md: meta.update({'title': md.title, 'author': md.author, 'published': md.date, 'site': md.sitename})
    except Exception:
        txt = None
    if not txt or len(txt) < 400: txt = html_to_text(html)
    return txt, meta, raw, 'html'

def from_pdf(p):
    r = subprocess.run(['pdftotext', '-layout', p, '-'], capture_output=True, text=True)
    txt = r.stdout
    if len(txt.strip()) < 200:
        try:
            from pypdf import PdfReader
            txt = '\n'.join((pg.extract_text() or '') for pg in PdfReader(p).pages)
        except Exception as e: txt += f'\n[pypdf failed: {e}]'
    if len(txt.strip()) < 200: print('WARN: PDF has little text — probably scanned; OCR it (or read pages as images) before writing facts')
    return txt, {'title': os.path.basename(p)}, open(p, 'rb').read(), 'pdf'

def cmd_ingest(proj, inp, o):
    os.makedirs(f'{proj}/src', exist_ok=True)
    extra = o.get('as') == 'extra'
    if inp is None or not str(inp).strip():
        raise SystemExit('ingest: no input given — pass a file (.html/.pdf/.txt/.docx), an http(s) URL, or - for stdin')
    if not re.match(r'^https?://', inp) and inp != '-' and not os.path.exists(inp):
        raise SystemExit(f'ingest: input not found: {inp}')
    if re.match(r'^https?://', inp):
        txt, meta, raw, ext = from_url(inp); typ = 'url'
    elif inp == '-':
        txt = sys.stdin.read(); meta = {}; raw = txt.encode(); ext = 'txt'; typ = 'text'
        if not txt.strip(): raise SystemExit('ingest: empty stdin — pipe text into `vx.py ingest <proj> -`')
    else:
        low = inp.lower(); raw = open(inp, 'rb').read(); meta = {'file': os.path.abspath(inp)}
        if low.endswith(('.html', '.htm')):
            html = raw.decode('utf-8', 'replace'); txt = html_to_text(html); ext = 'html'; typ = 'html'
            from bs4 import BeautifulSoup; t = BeautifulSoup(html, 'lxml').title; meta['title'] = t.get_text(strip=True) if t else None
        elif low.endswith('.pdf'): txt, m2, raw, ext = from_pdf(inp); meta.update(m2); typ = 'pdf'
        elif low.endswith('.docx'):
            txt = subprocess.run(['pandoc', inp, '-t', 'plain', '--wrap=none'], capture_output=True, text=True, encoding='utf-8', errors='replace').stdout; ext = 'docx'; typ = 'docx'
        else: txt = raw.decode('utf-8', 'replace'); ext = 'txt'; typ = 'text'
    if o.get('title'): meta['title'] = o['title']
    txt = re.sub(r'\n{3,}', '\n\n', txt).strip() + '\n'
    tag = 'extra_' + hashlib.md5(inp.encode()).hexdigest()[:6] if extra else 'source'
    open(f'{proj}/src/{tag}.txt', 'w', encoding='utf-8').write(txt)
    open(f'{proj}/src/raw_{tag}.{ext}', 'wb').write(raw)
    info = dict(type=typ, input=inp, fetched_at=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M UTC'), sha256=hashlib.sha256(raw).hexdigest(), chars=len(txt), **{k: v for k, v in meta.items() if v})
    json.dump(info, open(f'{proj}/src/{tag}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    fm = f'{proj}/src/facts.md'
    if not os.path.exists(fm):
        open(fm, 'w', encoding='utf-8').write(FACTS_TEMPLATE.format(src=info.get('title') or inp, url=info.get('url') or info.get('file') or inp, date=info['fetched_at']))
    print(f"INGEST OK {typ}: {len(txt)} chars -> {proj}/src/{tag}.txt  title: {info.get('title')}  published: {info.get('published')}")
    if typ == 'url': print('NEWS/URL RULE: every claim you narrate must be quoted from this page in facts.md; run `ingest.py verify` before TTS.')

FACTS_TEMPLATE = """# Facts used in the video (the ONLY facts the narration may state)
Source: {src} — {url} (read {date})

Each row: an id, the claim as you will say it, and a VERBATIM quote from src/source.txt (or src/extra_*.txt) that proves it.
`ingest.py verify` fails if a quote is not found in the source text, or a number in narration.js is not in this file.

| id | claim (as narrated, any language) | quote from source (verbatim, original language) | numbers |
|---|---|---|---|
| F1 |  |  |  |
"""

NUM_WORDS_FA = {}

def cmd_verify(proj):
    src = ''
    for f in sorted(os.listdir(f'{proj}/src')):
        if (f == 'source.txt' or f.startswith('extra_')) and f.endswith('.txt'): src += '\n' + open(f'{proj}/src/{f}', encoding='utf-8').read()
    S = norm(src); ok = True
    rows = [l for l in open(f'{proj}/src/facts.md', encoding='utf-8').read().splitlines() if l.startswith('| F')]
    facts_nums = set()
    for r in rows:
        c = [x.strip() for x in r.strip('|').split('|')]
        if len(c) < 3 or not c[2]: print('EMPTY QUOTE', c[0]); ok = False; continue
        q = norm(c[2].strip('"«»'))
        parts = [p.strip() for p in re.split(r'\s*(?:\.\.\.|…)\s*', q) if p.strip()]
        miss = [p for p in parts if p not in S]
        if miss: print(f'NOT IN SOURCE {c[0]}: {miss[0][:90]!r}'); ok = False
        else: print(f'ok {c[0]}')
        for x in re.findall(r'\d+(?:[.,]\d+)?', norm(' '.join(c[1:]))): facts_nums.add(x.replace(',', ''))
    # numbers in narration (digits only; numbers written as words must be checked by the reviewer)
    try:
        nar = subprocess.run(['node', '-e', f"global.window={{}};require({json.dumps(os.path.join(proj, 'narration.js').replace(os.sep, '/'))});console.log(JSON.stringify(window.NARR))"], capture_output=True, text=True).stdout
        N = json.loads(nar or '{}')
    except Exception: N = {}
    for k, t in (N.items() if isinstance(N, dict) else enumerate(N)):
        for x in re.findall(r'\d+(?:[.,]\d+)?', norm(t)):
            if x.replace(',', '') not in facts_nums: print(f'NUMBER NOT IN FACTS: {x} in narration[{k}]'); ok = False
    print('VERIFY', 'OK' if ok else 'PROBLEMS', f'({len(rows)} facts)')
    return ok

if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(1)
    o = {}; rest = []; i = 0
    while i < len(a):
        if a[i].startswith('--'):
            if '=' in a[i]: k, v = a[i][2:].split('=', 1); o[k] = v; i += 1
            elif i + 1 < len(a): o[a[i][2:]] = a[i + 1]; i += 2
            else: raise SystemExit(f'ingest: --{a[i][2:]} needs a value')
        else: rest.append(a[i]); i += 1
    if len(rest) < 2: print(__doc__); sys.exit(1)
    if rest[0] == 'ingest':
        if len(rest) < 3: raise SystemExit('ingest: no input given — pass a file (.html/.pdf/.txt/.docx), an http(s) URL, or - for stdin')
        cmd_ingest(os.path.abspath(rest[1]), rest[2], o)
    elif rest[0] == 'verify': sys.exit(0 if cmd_verify(os.path.abspath(rest[1])) else 2)
    else: print(__doc__); sys.exit(1)
