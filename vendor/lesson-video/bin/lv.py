#!/usr/bin/env python3
"""Lesson-video pipeline CLI.  Usage:  python3 /workspace/tools/lesson-video/bin/lv.py <cmd> <project_dir> [opts]

Commands (run in this order):
  new <dir>                 copy the template into a new project dir
  check <dir>               load page, list scenes, report JS errors / missing cues / missing narration
  tts <dir> [--voice V]     Gemini TTS per scene -> audio/<id>.wav (cached; male voices only)
  timing <dir>              per-scene durations from the audio + whisper word cues -> timing.js, voice.wav
  mix <dir>                 loudnorm voice (own pass) + SFX in numpy -> mix.wav ; verifies voice offset
  plan <dir> [--jobs N]     timeline.json + jobs.json (frame ranges) and prints render batches
  render <dir> <job ids..>  render jobs (sequential); run 2 batches in parallel background shells
  assemble <dir>            concat jobs + mux mix.wav -> final/<slug>.mp4, verifies duration + sync
  reels <dir>               one mp4 per chapter -> final/<slug>_reels.zip
  qa <dir>                  contact sheets of every scene -> qa/sheet_*.jpg
  package <dir>             project zip (source + audio + final) -> final/<slug>_project.zip

Extra commands:
  doctor                    check/install python deps, chromium, ffmpeg, node; checks Gemini key reachability
  uservoice <dir> <audio>   use the user's own recorded narration instead of TTS: split it per scene -> audio/<id>.wav
                            (then run timing, check, mix, plan, render ... exactly as after tts)
  still <dir> <t> [t ...]   PNG frames at absolute seconds -> qa/still_<t>.png (for spot checks / showing the user)
  motion <dir> [--thr 6]     dead-time gate: flags content scenes whose 2nd half barely moves (run after timing, before render)
  renderall <dir> [--par N] plan + render every job with N parallel workers (default 2) + assemble
  all <dir>                 check -> tts -> timing -> check -> mix -> qa -> renderall -> reels -> package (stops on first failure)
"""
import sys, os, json, re, subprocess, shutil, hashlib, base64, time, difflib, asyncio, glob, urllib.request, urllib.error

KIT = os.environ.get('LV_KIT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30; SR = 48000
LEAD = 0.35      # scene starts this long before its speech
GAP = 0.45       # silence after speech before the next scene
GAP_CHAP = 0.6
TAIL = 2.5       # after the last scene's speech
MALE_VOICES = ['Charon','Orus','Fenrir','Puck','Enceladus','Iapetus','Algieba','Algenib','Rasalgethi',
               'Alnilam','Schedar','Achird','Zubenelgenubi','Sadachbia','Sadaltager','Umbriel']
TTS_MODELS = ['gemini-3.8-flash-tts','gemini-3.1-flash-tts-preview','gemini-2.5-flash-preview-tts']  # free tier ~10 requests/day per model per key; pro TTS has no free quota

def sh(cmd, **kw):
    r = subprocess.run(cmd, shell=isinstance(cmd,str), capture_output=True, text=True, **kw)
    if r.returncode: print(r.stdout[-3000:], r.stderr[-3000:]); raise SystemExit(f'FAILED: {cmd}')
    return r.stdout

def dur(path):
    return float(sh(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',path]).strip())

def js_obj(d, var):
    """read window.<var> from a js file in project dir via node"""
    files = ' '.join(f"require('{d}/{f}');" for f in ['meta.js','narration.js'] if os.path.exists(f'{d}/{f}'))
    out = subprocess.run(['node','-e',f"global.window={{}};{files}console.log(JSON.stringify(window.{var}||null))"],capture_output=True,text=True).stdout
    return json.loads(out)

def slug(d):
    m = js_obj(d,'META') or {}
    return m.get('slug') or os.path.basename(os.path.abspath(d))

# ---------------------------------------------------------------- page helpers
async def _page(d, fn):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--allow-file-access-from-files'])
        pg = await br.new_page(viewport={'width':1080,'height':1920})
        errs = []; warns = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: warns.append(m.text) if m.type in ('warning','error') else None)
        await pg.goto(f'file://{os.path.abspath(d)}/index.html?render'); await pg.evaluate('window.READY')
        r = await fn(pg)
        await br.close()
        return r, errs, warns

def scenes_of(d):
    async def f(pg): return await pg.evaluate("({sc:SCENES.map(s=>({id:s.id,chap:s.chap,start:s.start,dur:s.dur})),total:TOTAL})")
    r, errs, warns = asyncio.run(_page(d, f))
    return r, errs, warns

# ---------------------------------------------------------------- commands
def cmd_new(d):
    if os.path.exists(d) and os.listdir(d): raise SystemExit('dir not empty: '+d)
    shutil.copytree(f'{KIT}/template', d, dirs_exist_ok=True)
    for sub in ['audio','out','final','qa','src']: os.makedirs(f'{d}/{sub}', exist_ok=True)
    print('created', d)

def cmd_check(d):
    r, errs, warns = scenes_of(d)
    N = js_obj(d,'NARR') or {}
    print(f"{len(r['sc'])} scenes, total {r['total']:.1f}s")
    for s in r['sc']:
        w = len((N.get(s['id']) or '').split())
        print(f"  {s['id']:<14} chap {s['chap']}  start {s['start']:7.2f}  dur {s['dur']:6.2f}  words {w}")
    ids = [s['id'] for s in r['sc']]
    miss = [i for i in ids if i!='intro' and not N.get(i)]
    extra = [k for k in N if k not in ids]
    if r['sc'][0]['id']!='intro': print('WARN first scene must be intro')
    if miss: print('WARN scenes without narration:', miss)
    if extra: print('WARN narration keys without scene:', extra)
    if errs: print('JS ERRORS:', errs)
    cw = [w for w in warns if 'CUE MISSING' in w]
    if cw: print('CUE MISSING:', cw)
    ok = not errs and not cw and not extra and r['sc'][0]['id']=='intro'
    print('CHECK', 'OK' if ok else 'PROBLEMS'); return ok

def _tts_call(text, voice, model):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
    body = {'contents':[{'parts':[{'text':text}]}],'generationConfig':{'responseModalities':['AUDIO'],
            'speechConfig':{'voiceConfig':{'prebuiltVoiceConfig':{'voiceName':voice}}}}}
    _h={'Content-Type':'application/json'}
    if os.environ.get('GEMINI_API_KEY'): _h['x-goog-api-key']=os.environ['GEMINI_API_KEY']  # outside Hark
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=_h)
    with urllib.request.urlopen(req, timeout=600) as r: d = json.load(r)
    part = d['candidates'][0]['content']['parts'][0]['inlineData']
    return base64.b64decode(part['data']), part['mimeType']

def _decode_to_wav(data, mime, out):
    tmp = out + '.in'
    open(tmp,'wb').write(data)
    if 'wav' in mime.lower(): inp = ['-i', tmp]
    else:
        m = re.search(r'rate=(\d+)', mime); rate = int(m.group(1)) if m else 24000
        inp = ['-f','s16le','-ar',str(rate),'-ac','1','-i',tmp]
    sh(['ffmpeg','-v','error','-y',*inp,'-ar',str(SR),'-ac','1',out]); os.remove(tmp)

TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'

def _tts_retry(text, voice, model, tag):
    for attempt in range(12):
        try:
            return _tts_call(text, voice, model)
        except urllib.error.HTTPError as e:
            msg = e.read().decode()
            if e.code == 429:
                if 'per day' in msg.lower() or 'perday' in msg.lower() or attempt >= 10:
                    print('QUOTA_EXHAUSTED', tag, model, msg[:700]); sys.exit(3)
                rd = re.search(r'"retryDelay":\s*"(\d+)', msg)
                w = int(rd.group(1))+3 if rd else 65
                print('rate-limited', tag, f'wait {w}s', flush=True); time.sleep(w); continue
            if e.code in (401,403): print('AUTH ERROR', e.code, msg[:400]); sys.exit(4)
            print('retry', tag, e.code, msg[:200], flush=True); time.sleep(5*(attempt+1))
        except Exception as e:
            print('retry', tag, repr(e)[:200], flush=True); time.sleep(5*(attempt+1))
    raise SystemExit('TTS failed for '+tag)

def _split_batch(wav, ids, texts, outdir):
    """split one batch recording into per-scene clips using whisper alignment + energy minimum"""
    import numpy as np
    from faster_whisper import WhisperModel
    model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 2)
    raw = subprocess.run(['ffmpeg','-v','error','-i',wav,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    audio = np.frombuffer(raw,np.int16).astype(np.float32)/32768
    segs,_ = model.transcribe(audio, language='fa', word_timestamps=True, vad_filter=False, beam_size=1)
    ac=[]; ats=[]; ate=[]
    for sg in segs:
        for w in (sg.words or []):
            n=_norm(w.word)
            for ch in n: ac.append(ch); ats.append(w.start); ate.append(w.end)
    R=''; rid=[]
    for k,t in enumerate(texts):
        n=_norm(t); R+=n; rid+=[k]*len(n)
    sm = difflib.SequenceMatcher(None, R, ''.join(ac), autojunk=False)
    r2a=[None]*len(R)
    for b in sm.get_matching_blocks():
        for j in range(b.size): r2a[b.a+j]=b.b+j
    ratio=sum(x is not None for x in r2a)/max(1,len(R))
    total=len(audio)/16000
    env = np.array([np.sqrt(np.mean(audio[i:i+320]**2)+1e-12) for i in range(0,len(audio),320)])  # 20 ms frames
    cuts=[0.0]
    for k in range(len(texts)-1):
        endk=[ate[r2a[i]] for i in range(len(R)) if rid[i]==k and r2a[i] is not None]
        stn=[ats[r2a[i]] for i in range(len(R)) if rid[i]==k+1 and r2a[i] is not None]
        if endk and stn:
            a,b=max(endk[-8:]),min(stn[:8])
            if b<a: a,b=b,a
        else:
            c=sum(len(_norm(t)) for t in texts[:k+1])/max(1,len(R))*total; a,b=c-0.4,c+0.4
        a=max(a-0.15,cuts[-1]+0.2); b=min(b+0.15,total)
        fa_,fb=int(a/0.02),max(int(a/0.02)+1,int(b/0.02))
        i=fa_+int(np.argmin(env[fa_:fb])) if fb>fa_ else fa_
        cuts.append(i*0.02)
    cuts.append(total)
    for k,sid in enumerate(ids):
        sh(['ffmpeg','-v','error','-y','-ss',f'{cuts[k]:.3f}','-to',f'{cuts[k+1]:.3f}','-i',wav,'-af',TRIM,'-ar',str(SR),'-ac','1',f'{outdir}/{sid}.wav'])
    return ratio, cuts

def cmd_tts(d, voice=None, model=None, words=380):
    """Batches consecutive scenes into few TTS calls (free tier allows ~10 requests/day/model/key), then splits."""
    meta = js_obj(d,'META') or {}
    voice = voice or meta.get('voice') or 'Charon'
    model = model or meta.get('ttsModel') or TTS_MODELS[0]
    if voice not in MALE_VOICES: raise SystemExit(f'voice {voice} is not in the male list: {MALE_VOICES}')
    N = js_obj(d,'NARR'); r,_,_ = scenes_of(d)
    os.makedirs(f'{d}/audio/batch', exist_ok=True)
    items=[(s['id'],(N.get(s['id']) or '').strip()) for s in r['sc']]
    items=[x for x in items if x[1]]
    batches=[]; cur=[]; cw=0
    for sid,t in items:
        w=len(t.split())
        if cur and cw+w>words: batches.append(cur); cur=[]; cw=0
        cur.append((sid,t)); cw+=w
    if cur: batches.append(cur)
    print(f'{len(items)} scenes -> {len(batches)} TTS calls (model {model}, voice {voice})', flush=True)
    for bi,b in enumerate(batches):
        ids=[x[0] for x in b]; texts=[x[1] for x in b]
        h=hashlib.md5((model+'|'+voice+'|'+'\n'.join(ids)+'|'+'\n\n'.join(texts)).encode()).hexdigest()
        bw=f'{d}/audio/batch/b{bi:02d}.wav'; hf=f'{d}/audio/batch/b{bi:02d}.hash'
        if os.path.exists(hf) and open(hf).read()==h and all(os.path.exists(f'{d}/audio/{i}.wav') for i in ids): continue
        if not (os.path.exists(bw) and os.path.exists(hf+'.raw') and open(hf+'.raw').read()==h):
            data,mime=_tts_retry('\n\n'.join(texts), voice, model, f'batch{bi}')
            _decode_to_wav(data, mime, bw); open(hf+'.raw','w').write(h)
        ratio,cuts=_split_batch(bw, ids, texts, f'{d}/audio')
        open(hf,'w').write(h)
        print(f'batch {bi}: {len(ids)} scenes, {dur(bw):.1f}s, align {ratio:.2f} ::', ' '.join(f'{i}={dur(d+"/audio/"+i+".wav"):.1f}' for i in ids), flush=True)
        if ratio<0.6: print('WARN low alignment in batch',bi,'- check cuts')
    print('TTS OK voice', voice, 'model', model)

def _norm(s):
    for a,b in [('ي','ی'),('ك','ک'),('ة','ه'),('ۀ','ه'),('أ','ا'),('إ','ا'),('آ','ا'),('ٔ','')]: s=s.replace(a,b)
    s = s.translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹','0123456789'))
    return re.sub(r'[^\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC0-9a-zA-Z]','',s)

def _word_times(model, wav, text):
    """local word start times (s, from clip start) for each space-separated word of text"""
    import numpy as np
    raw = subprocess.run(['ffmpeg','-v','error','-i',wav,'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    audio = np.frombuffer(raw,np.int16).astype(np.float32)/32768
    clip = len(audio)/16000
    segs,_ = model.transcribe(audio, language='fa', word_timestamps=True, vad_filter=False, beam_size=1)
    ac=[]; at=[]
    for sg in segs:
        for w in (sg.words or []):
            n=_norm(w.word)
            for i,ch in enumerate(n): ac.append(ch); at.append(w.start+(w.end-w.start)*i/max(1,len(n)))
    words = [w for w in text.split() if w]
    R = ''.join(_norm(w) for w in words)
    sm = difflib.SequenceMatcher(None, R, ''.join(ac), autojunk=False)
    r2a = [None]*len(R)
    for b in sm.get_matching_blocks():
        for j in range(b.size): r2a[b.a+j] = b.b+j
    ratio = sum(x is not None for x in r2a)/max(1,len(R))
    tl=[]; pos=0
    for w in words:
        n=_norm(w); t=None
        for j in range(len(n)):
            if r2a[pos+j] is not None: t=at[r2a[pos+j]]; break
        tl.append(t); pos+=len(n)
    if ratio < 0.5:   # fallback: proportional to characters
        tot=max(1,len(R)); acc=0; tl=[]
        for w in words: tl.append(clip*acc/tot); acc+=len(_norm(w))
    for i in range(len(tl)):
        if tl[i] is None:
            prev=next((tl[j] for j in range(i-1,-1,-1) if tl[j] is not None),None)
            nxt=next((tl[j] for j in range(i+1,len(tl)) if tl[j] is not None),None)
            tl[i]=prev if nxt is None else (nxt if prev is None else (prev+nxt)/2)
    for i in range(1,len(tl)):
        if tl[i]<tl[i-1]: tl[i]=tl[i-1]
    return [round(min(t,clip),3) for t in tl], ratio

def cmd_timing(d):
    import numpy as np
    from faster_whisper import WhisperModel
    meta = js_obj(d,'META') or {}; DELAY = float(meta.get('delay',6))
    N = js_obj(d,'NARR'); r,_,_ = scenes_of(d)
    model = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 2)
    durs={}; wordt={}; place=[]; t = 0.0; report=[]
    sc = r['sc']
    for k,s in enumerate(sc):
        sid=s['id']; wav=f'{d}/audio/{sid}.wav'
        if sid=='intro':
            durs[sid]=round(DELAY-LEAD,3); t+=durs[sid]; continue
        if not os.path.exists(wav):
            raise SystemExit('missing audio for '+sid+' (run tts)')
        L = dur(wav)
        gap = TAIL if k==len(sc)-1 else (GAP_CHAP if re.match(r'ch\d+$',sid) else GAP)
        mind = 3.4 if re.match(r'ch\d+$',sid) else 3.0
        durs[sid]=round(max(mind, LEAD+L+gap),3)
        wt, ratio = _word_times(model, wav, N[sid])
        wordt[sid]=[round(LEAD+x,3) for x in wt]
        place.append((sid, t+LEAD, wav)); report.append((sid, round(L,2), round(ratio,2)))
        t+=durs[sid]
    open(f'{d}/timing.js','w').write('window.SCENE_DURS='+json.dumps(durs)+';\nwindow.SCENE_WORDT='+json.dumps(wordt)+';\n')
    # voice track (raw, not normalised) placed sample-exact
    total=t; buf=np.zeros(int(total*SR)+SR, np.float32)
    for sid,st,wav in place:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',wav,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
        i=int(round(st*SR)); buf[i:i+len(x)]+=x
    buf=buf[:int(total*SR)]
    buf.tofile(f'{d}/audio/voice_raw.f32')
    sh(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',f'{d}/audio/voice_raw.f32','-c:a','pcm_s16le',f'{d}/audio/voice_raw.wav'])
    os.remove(f'{d}/audio/voice_raw.f32')
    json.dump({'place':[(a,round(b,3)) for a,b,_ in place],'total':round(total,3),'delay':DELAY},open(f'{d}/audio/place.json','w'))
    for x in report: print('  ',x, 'LOW MATCH (proportional cues)' if x[2]<0.5 else '')
    print(f'TIMING OK total {total:.2f}s, first voice at {place[0][1]:.2f}s')

def _onset(path, thr=-40):
    out = subprocess.run(['ffmpeg','-v','info','-i',path,'-af',f'silencedetect=n={thr}dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
    m = re.search(r'silence_end: ([\d.]+)', out)
    return float(m.group(1)) if m and re.search(r'silence_start: 0(\.0+)?\b', out) else 0.0

def cmd_mix(d):
    import numpy as np
    pl = json.load(open(f'{d}/audio/place.json'))
    # 1) loudnorm the voice in its OWN pass (never inside the amix graph)
    sh(['ffmpeg','-v','error','-y','-i',f'{d}/audio/voice_raw.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar',str(SR),'-ac','1',f'{d}/audio/voice.wav'])
    rd = lambda p: np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)
    v = rd(f'{d}/audio/voice.wav'); n=int(pl['total']*SR)
    v = np.pad(v,(0,max(0,n-len(v))))[:n].copy()
    wh = rd(f'{KIT}/assets/whoosh.wav')*0.22; pop = rd(f'{KIT}/assets/pop.wav')*0.30
    r,_,_ = scenes_of(d)
    for s in r['sc'][1:]:
        i=int(max(0,(s['start']-0.30))*SR); seg=wh[:max(0,n-i)]; v[i:i+len(seg)]+=seg
        if re.match(r'ch\d+$',s['id']):
            i=int((s['start']+0.25)*SR); seg=pop[:max(0,n-i)]; v[i:i+len(seg)]+=seg
    v=np.clip(v,-0.99,0.99)
    v.astype(np.float32).tofile(f'{d}/audio/mix.f32')
    sh(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',f'{d}/audio/mix.f32','-ac','2','-c:a','pcm_s16le',f'{d}/audio/mix.wav'])
    os.remove(f'{d}/audio/mix.f32')
    on = _onset(f'{d}/audio/voice.wav'); exp = pl['place'][0][1]
    print(f'voice onset {on:.2f}s expected {exp:.2f}s')
    if abs(on-exp)>0.4: raise SystemExit('SYNC ERROR: voice onset off by %.2fs'%(on-exp))
    if abs(r['total']-pl['total'])>0.05: raise SystemExit(f"TIMELINE MISMATCH page {r['total']:.2f} vs audio {pl['total']:.2f}: re-run timing")
    print('MIX OK', f'{dur(d+"/audio/mix.wav"):.2f}s')

def cmd_plan(d, jobs=None):
    r,errs,_ = scenes_of(d)
    if errs: raise SystemExit('JS errors: '+str(errs))
    json.dump({'scenes':r['sc'],'total':r['total']},open(f'{d}/timeline.json','w'),ensure_ascii=False,indent=1)
    F=int(round(r['total']*FPS)); size=2400   # ~5 min per job at ~8 fps
    nj = jobs or max(2,-(-F//size))
    b=[round(F*i/nj) for i in range(nj+1)]
    J=[[b[i],b[i+1]] for i in range(nj)]
    json.dump(J,open(f'{d}/jobs.json','w'))
    # batches for two parallel background shells, each <= ~15 min
    A=list(range(0,nj,2)); B=list(range(1,nj,2))
    per=3; batches=[]
    for k in range(0,max(len(A),len(B)),per): batches.append((A[k:k+per],B[k:k+per]))
    print(f'{F} frames, {nj} jobs of ~{F//nj} frames')
    for i,(a,bb) in enumerate(batches): print(f'  round {i+1}: shell1 render {" ".join(map(str,a))} | shell2 render {" ".join(map(str,bb))}')

async def _render(d, a, b, out):
    from playwright.async_api import async_playwright
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',
        '-vf','scale=in_range=full:out_range=tv','-c:v','libx264','-preset','medium','-crf','26','-pix_fmt','yuv420p','-color_range','tv','-r',str(FPS),out],stdin=subprocess.PIPE)
    async with async_playwright() as p:
        br=await p.chromium.launch(args=['--allow-file-access-from-files'])
        pg=await br.new_page(viewport={'width':1080,'height':1920})
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(f'file://{os.path.abspath(d)}/index.html?render'); await pg.evaluate('window.READY')
        cdp=await pg.context.new_cdp_session(pg); t0=time.time()
        for n in range(a,b):
            await pg.evaluate(f'seek({n/FPS})')
            r=await cdp.send('Page.captureScreenshot',{'format':'jpeg','quality':93,'clip':{'x':0,'y':0,'width':1080,'height':1920,'scale':1}})
            ff.stdin.write(base64.b64decode(r['data']))
        await br.close()
    ff.stdin.close(); ff.wait()
    print('done',out,b-a,'frames',round(time.time()-t0),'s','errors:',errs, flush=True)

def cmd_render(d, ids):
    J=json.load(open(f'{d}/jobs.json')); os.makedirs(f'{d}/out',exist_ok=True)
    for j in ids:
        a,b=J[j]; out=f'{d}/out/j{j:02d}.mp4'
        if os.path.exists(out) and abs(dur(out)-(b-a)/FPS)<0.1: print('skip',out); continue
        asyncio.run(_render(d,a,b,out+'.tmp.mp4')); os.replace(out+'.tmp.mp4',out)

def cmd_assemble(d):
    J=json.load(open(f'{d}/jobs.json')); s=slug(d); os.makedirs(f'{d}/final',exist_ok=True)
    bad=[j for j in range(len(J)) if not os.path.exists(f'{d}/out/j{j:02d}.mp4') or abs(dur(f'{d}/out/j{j:02d}.mp4')-(J[j][1]-J[j][0])/FPS)>0.1]
    if bad: raise SystemExit(f'jobs missing/short: {bad}')
    open(f'{d}/out/list.txt','w').write(''.join(f"file 'j{j:02d}.mp4'\n" for j in range(len(J))))
    sh(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{d}/out/list.txt','-c','copy',f'{d}/out/video.mp4'])
    out=f'{d}/final/{s}.mp4'
    sh(['ffmpeg','-v','error','-y','-i',f'{d}/out/video.mp4','-i',f'{d}/audio/mix.wav','-map','0:v','-map','1:a','-c:v','copy',
        '-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',__import__('os').path.join(__import__('tempfile').gettempdir(), '_lv_final.mp4')])
    shutil.move(__import__('os').path.join(__import__('tempfile').gettempdir(), '_lv_final.mp4'), out)   # faststart on the JuiceFS workspace can fail with I/O error; mux locally
    vd=dur(f'{d}/out/video.mp4'); od=dur(out); exp=json.load(open(f'{d}/timeline.json'))['total']
    on=_onset(out); pl=json.load(open(f'{d}/audio/place.json'))
    print(f'video {vd:.2f}s final {od:.2f}s timeline {exp:.2f}s; audio onset {on:.2f}s (expected {pl["place"][0][1]:.2f}s)')
    if od < exp-0.5: raise SystemExit('SHORT final')
    if abs(on-pl['place'][0][1])>0.5: raise SystemExit('SYNC ERROR in final')
    print('ASSEMBLE OK', out, f'{os.path.getsize(out)/1e6:.1f} MB')

def cmd_reels(d):
    s=slug(d); T=json.load(open(f'{d}/timeline.json')); src=f'{d}/final/{s}.mp4'
    sc=T['scenes']; cuts=[0.0]
    for x in sc:
        if re.match(r'ch\d+$',x['id']) and x['start']>1: cuts.append(x['start'])
    cuts.append(T['total']); rd=f'{d}/final/reels'; shutil.rmtree(rd,ignore_errors=True); os.makedirs(rd)
    for i in range(len(cuts)-1):
        sh(['ffmpeg','-v','error','-y','-ss',f'{cuts[i]:.3f}','-i',src,'-t',f'{cuts[i+1]-cuts[i]:.3f}','-c:v','libx264','-preset','medium','-crf','24',
            '-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',__import__('os').path.join(__import__('tempfile').gettempdir(), '_lv_part.mp4')])
        shutil.move(__import__('os').path.join(__import__('tempfile').gettempdir(), '_lv_part.mp4'), f'{rd}/part{i+1:02d}.mp4')
    z=f'{d}/final/{s}_reels.zip'; sh(f'cd {rd} && rm -f {z} && zip -0 -q {z} part*.mp4')
    print('REELS OK', len(cuts)-1, 'parts', [round(c,2) for c in cuts], z)

def cmd_qa(d):
    if not os.path.exists(f'{d}/timeline.json'): cmd_plan(d)
    T=json.load(open(f'{d}/timeline.json')); src=f'{d}/out/video.mp4' if os.path.exists(f'{d}/out/video.mp4') else None
    os.makedirs(f'{d}/qa',exist_ok=True)
    ts=[(x['id'],x['start']+x['dur']*0.85) for x in T['scenes']]
    async def f(pg):
        for i,(sid,t) in enumerate(ts):
            await pg.evaluate(f'seek({t})'); await pg.screenshot(path=f'{d}/qa/s{i:02d}_{sid}.jpg',type='jpeg',quality=80)
    _,errs,_=asyncio.run(_page(d,f))
    files=sorted(glob.glob(f'{d}/qa/s*_*.jpg'))
    for k in range(0,len(files),8):
        lst=f'{d}/qa/l.txt'; open(lst,'w').write(''.join(f"file '{os.path.abspath(x)}'\n" for x in files[k:k+8]))
        sh(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lst,'-vf','scale=360:-2,tile=4x2:padding=6:color=gray','-frames:v','1','-update','1',f'{d}/qa/sheet_{k//8+1}.jpg'])
    print('QA sheets:', sorted(glob.glob(f'{d}/qa/sheet_*.jpg')), 'errors:', errs)

def cmd_package(d):
    s=slug(d); z=f'{d}/final/{s}_project.zip'
    keep=['index.html','meta.js','narration.js','timing.js','engine.js','kit.js','scenes*.js','storyboard.md','fonts','audio/*.wav','src','README.txt']
    sh(f"cd {d} && rm -f {z} && zip -q -r {z} " + ' '.join(keep) + f" final/{s}.mp4 2>/dev/null || true")
    print('PACKAGE', z, f'{os.path.getsize(z)/1e6:.1f} MB' if os.path.exists(z) else 'MISSING')

def cmd_doctor():
    import importlib
    ok=True
    for mod,pipn in [('playwright','playwright'),('faster_whisper','faster-whisper'),('numpy','numpy')]:
        try: importlib.import_module(mod); print('ok  ',mod)
        except ImportError:
            print('install',pipn); r=subprocess.run([sys.executable,'-m','pip','install','-q',pipn]); ok&=r.returncode==0
    if not glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium*')):
        print('install chromium'); r=subprocess.run([sys.executable,'-m','playwright','install','--with-deps','chromium']); ok&=r.returncode==0
    else: print('ok   chromium')
    for b in ['ffmpeg','ffprobe','node','zip']:
        if shutil.which(b): print('ok  ',b)
        else: print('MISSING',b); ok=False
    try:
        with urllib.request.urlopen(urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models',headers=({'x-goog-api-key':os.environ['GEMINI_API_KEY']} if os.environ.get('GEMINI_API_KEY') else {})),timeout=30) as r:
            names=[m['name'] for m in json.load(r).get('models',[]) if 'tts' in m['name']]
        print('ok   gemini key; tts models:',names)
    except urllib.error.HTTPError as e: print('GEMINI KEY PROBLEM',e.code,'(bind the key with connect_service, header x-goog-api-key)'); ok=False
    except Exception as e: print('GEMINI unreachable',repr(e)[:200]); ok=False
    print('DOCTOR','OK' if ok else 'PROBLEMS'); return ok

def cmd_uservoice(d, src):
    N=js_obj(d,'NARR'); r,_,_=scenes_of(d)
    os.makedirs(f'{d}/audio',exist_ok=True)
    wav=f'{d}/audio/user_voice.wav'
    sh(['ffmpeg','-v','error','-y','-i',src,'-ar',str(SR),'-ac','1',wav])
    items=[(s['id'],(N.get(s['id']) or '').strip()) for s in r['sc']]; items=[x for x in items if x[1]]
    ids=[x[0] for x in items]; texts=[x[1] for x in items]
    print(f'user voice {dur(wav):.1f}s, {len(ids)} scenes; aligning (whisper small, a few minutes)...',flush=True)
    ratio,cuts=_split_batch(wav, ids, texts, f'{d}/audio')
    print(f'align ratio {ratio:.2f}'); 
    for i,sid in enumerate(ids): print(f'  {sid:<14} {cuts[i]:7.2f} -> {cuts[i+1]:7.2f}')
    if ratio<0.6: print('WARN low alignment: narration.js probably differs from what was recorded; make NARR match the recording')
    print('USERVOICE OK -> now run: timing, check, mix, plan/renderall')

def cmd_motion(d, thr=6.0):
    """Dead-time gate: % of pixels that change between 45% and 94% of every content scene. Below thr% = static second half (slideshow feel) -> add a beat or continuous motion."""
    import numpy as np, io
    from PIL import Image
    async def f(pg):
        sc=await pg.evaluate("SCENES.map(s=>({id:s.id,start:s.start,dur:s.dur}))"); out=[]
        for s in sc:
            if s['id']=='intro' or re.match(r'^ch\d+$',s['id']): continue
            ims=[]
            for fr in (.45,.94):
                await pg.evaluate(f"seek({s['start']+s['dur']*fr})")
                ims.append(np.asarray(Image.open(io.BytesIO(await pg.screenshot())).convert('L').crop((0,200,1080,1600)),float))
            out.append((s['id'],s['dur'],float(np.mean(np.abs(ims[0]-ims[1])>25)*100)))
        return out
    res,errs,_=asyncio.run(_page(d,f)); low=[]
    for i,du,ch in res:
        flag='  <-- STATIC' if ch<thr else ''; print(f'{i:14s} dur {du:5.1f}  change {ch:5.2f}%{flag}')
        if ch<thr: low.append(i)
    print('MOTION', 'OK' if not low else f'LOW in {low}', 'errors:',errs)

def cmd_still(d, ts):
    os.makedirs(f'{d}/qa',exist_ok=True)
    async def f(pg):
        for t in ts:
            await pg.evaluate(f'seek({float(t)})'); await pg.screenshot(path=f'{d}/qa/still_{float(t):08.2f}.png')
    _,errs,_=asyncio.run(_page(d,f)); print('STILLS', [f'{d}/qa/still_{float(t):08.2f}.png' for t in ts], 'errors:',errs)

def cmd_renderall(d, par=2):
    cmd_plan(d)
    J=json.load(open(f'{d}/jobs.json')); groups=[list(range(i,len(J),par)) for i in range(par)]
    procs=[subprocess.Popen([sys.executable,__file__,'render',d,*map(str,g)]) for g in groups if g]
    rc=[p.wait() for p in procs]
    if any(rc): raise SystemExit(f'render worker failed {rc}')
    cmd_assemble(d)

def cmd_all(d):
    if not cmd_check(d): raise SystemExit('fix check problems first')
    cmd_tts(d); cmd_timing(d)
    if not cmd_check(d): raise SystemExit('check failed after timing')
    cmd_mix(d); cmd_qa(d); cmd_renderall(d); cmd_reels(d); cmd_package(d); print('ALL OK')

if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='doctor': sys.exit(0 if cmd_doctor() else 2)
    a=sys.argv[1:]
    if len(a)<2: print(__doc__); sys.exit(1)
    c,d=a[0],os.path.abspath(a[1])
    opt=lambda k:(a[a.index(k)+1] if k in a else None)
    if c=='new': cmd_new(d)
    elif c=='check': sys.exit(0 if cmd_check(d) else 2)
    elif c=='tts': cmd_tts(d, opt('--voice'), opt('--model'))
    elif c=='timing': cmd_timing(d)
    elif c=='mix': cmd_mix(d)
    elif c=='plan': cmd_plan(d, int(opt('--jobs')) if opt('--jobs') else None)
    elif c=='render': cmd_render(d,[int(x) for x in a[2:]])
    elif c=='assemble': cmd_assemble(d)
    elif c=='reels': cmd_reels(d)
    elif c=='qa': cmd_qa(d)
    elif c=='package': cmd_package(d)
    elif c=='uservoice': cmd_uservoice(d, a[2])
    elif c=='still': cmd_still(d, a[2:])
    elif c=='motion': cmd_motion(d, float(opt('--thr')) if opt('--thr') else 6.0)
    elif c=='renderall': cmd_renderall(d, int(opt('--par')) if opt('--par') else 2)
    elif c=='all': cmd_all(d)
    else: print(__doc__); sys.exit(1)
