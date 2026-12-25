// ===== procedural/codepanel.js — code editor / terminal with syntax highlighting and deterministic typing =====
// Works in 2D (put P.canvas in the DOM) and 3D (P.mesh(THREE) → plane with a CanvasTexture). Font: 'JBMono' (JetBrains Mono, OFL, in lib/fonts).
//   const P = PROC.codePanel({w:960,h:1100, code, lang:'js'|'py'|'html'|'css'|'sql'|'sh'|'plain', title:'main.py', fontSize:34, theme:'light'|'dark', lineNumbers:true})
//   P.draw(nChars, t, o)      repaint showing the first nChars of code; caret blinks from t; o: {highlight:[lines], dim:true (dim non-highlighted), scroll:'auto'|n}
//   P.mesh(THREE,{width:4})   textured plane (+ thin bezel), call P.draw(...) then it updates (needsUpdate is set only when the picture changed)
//   PROC.typed(code, t, t0, cps=18, o) → nChars at time t: types from t0 at cps chars/s, pauses o.pauseNL s at line ends (deterministic)
//   PROC.terminal({w,h,lines:[{t, text, kind:'cmd'|'out'|'err'}], prompt:'$ '}) → {canvas, draw(t), mesh(THREE)} lines appear at their t (cmd lines type out)
(function () {
  const PROC = window.PROC;
  const KW = { js: /\b(const|let|var|function|return|if|else|for|while|of|in|new|class|import|from|export|await|async|true|false|null|undefined|this)\b/g,
               py: /\b(def|return|if|elif|else|for|while|in|import|from|as|class|True|False|None|and|or|not|with|lambda|print|range|self)\b/g,
               sql: /\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|ON|GROUP|BY|ORDER|LIMIT|AND|OR|NOT|NULL|AS|CREATE|TABLE)\b/gi,
               sh: /\b(cd|ls|echo|export|sudo|apt|pip|npm|git|python3?|node|cat|grep|mkdir|rm)\b/g, html: /(&lt;\/?[a-z0-9-]+|\/?&gt;)/gi, css: /\b([a-z-]+)(?=\s*:)/g, plain: /$^/g };
  const THEMES = { light: { bg: '#FFFFFF', bar: '#F0EEE8', gut: '#F6F4EE', ln: '#A9B0BA', txt: '#1E2430', kw: '#7C3AED', str: '#0E7C74', num: '#D7263D', com: '#8A94A3', fn: '#2563EB', caret: '#F26B1D', hl: '#FFF4CC', title: '#5D6B74' },
                 dark: { bg: '#1E2230', bar: '#272C3B', gut: '#20253A', ln: '#596079', txt: '#E6E9F2', kw: '#C792EA', str: '#9CD69A', num: '#F78C6C', com: '#6B7394', fn: '#82AAFF', caret: '#FFB347', hl: '#2E3550', title: '#9AA3BC' } };
  function tokens(line, lang) {   // → [{s,c}] colour classes: txt kw str num com fn
    const out = []; const com = (lang === 'py' || lang === 'sh') ? /#.*/ : lang === 'sql' ? /--.*/ : /\/\/.*/;
    const re = new RegExp(`(${com.source})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`]*\`)|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b[A-Za-z_][A-Za-z0-9_]*(?=\\())|([A-Za-z_][A-Za-z0-9_]*)|(\\s+)|(.)`, 'g');
    const kw = KW[lang] || KW.plain; let m;
    while ((m = re.exec(line))) { const s = m[0];
      if (m[1]) out.push({ s, c: 'com' }); else if (m[2]) out.push({ s, c: 'str' }); else if (m[3]) out.push({ s, c: 'num' });
      else if (m[4]) out.push({ s, c: new RegExp(`^(?:${kw.source})$`, kw.flags.replace('g', '')).test(s) ? 'kw' : 'fn' });
      else if (m[5]) out.push({ s, c: new RegExp(`^(?:${kw.source})$`, kw.flags.replace('g', '')).test(s) ? 'kw' : 'txt' });
      else out.push({ s, c: 'txt' }); }
    return out; }
  PROC.typed = (code, t, t0, cps = 18, o = {}) => { if (t <= t0) return 0; let tt = t0, n = 0; const pnl = o.pauseNL == null ? .25 : o.pauseNL;
    while (n < code.length) { tt += code[n] === '\n' ? pnl : 1 / cps; if (tt > t) break; n++; } return n; };
  PROC.codePanel = function (o = {}) {
    const w = o.w || 960, h = o.h || 1100, fs = o.fontSize || 34, lh = Math.round(fs * 1.5), th = THEMES[o.theme || 'light'], lang = o.lang || 'js';
    const cv = PROC.canvas(w, h), g = cv.getContext('2d'), bar = Math.round(fs * 2), gutW = o.lineNumbers === false ? 24 : Math.round(fs * 2.4);
    const code = (o.code || '').replace(/\t/g, '  '), lines = code.split('\n'), toks = lines.map(l => tokens(l, lang));
    const P = { canvas: cv, w, h, _key: '' };
    P.draw = function (nChars = code.length, t = 0, d = {}) {
      const caretOn = (d.caret !== false) && (Math.floor(t * 2) % 2 === 0 || nChars < code.length), key = nChars + '|' + caretOn + '|' + (d.highlight || []).join(',') + '|' + (d.scroll || '') + '|' + !!d.dim;
      if (key === P._key) return false; P._key = key;
      g.fillStyle = th.bg; g.fillRect(0, 0, w, h); g.fillStyle = th.bar; g.fillRect(0, 0, w, bar);
      ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(fs * .9 + i * fs * .9, bar / 2, fs * .27, 0, 7); g.fill(); });
      g.fillStyle = th.title; g.font = `600 ${Math.round(fs * .72)}px JBMono, monospace`; g.textAlign = 'center'; g.fillText(o.title || '', w / 2, bar / 2 + fs * .25); g.textAlign = 'left';
      g.fillStyle = th.gut; g.fillRect(0, bar, gutW, h - bar);
      // which lines are (partly) typed
      let rem = nChars, shown = []; for (let i = 0; i < lines.length && rem >= 0; i++) { const take = Math.min(lines[i].length, rem); shown.push(take); rem -= lines[i].length + 1; if (rem < 0) break; }
      const cur = shown.length - 1, rows = Math.floor((h - bar - fs) / lh);
      const scroll = d.scroll === 'auto' || d.scroll == null ? Math.max(0, cur - rows + 2) : d.scroll;
      g.font = `400 ${fs}px JBMono, monospace`; const cw = g.measureText('M').width;
      for (let i = scroll; i < shown.length && i < scroll + rows; i++) { const y = bar + fs * .6 + (i - scroll + 1) * lh - lh * .28;
        if ((d.highlight || []).includes(i + 1)) { g.fillStyle = th.hl; g.fillRect(gutW, y - fs * 1.05, w - gutW, lh); }
        if (o.lineNumbers !== false) { g.fillStyle = th.ln; g.textAlign = 'right'; g.fillText(String(i + 1), gutW - fs * .45, y); g.textAlign = 'left'; }
        let x = gutW + fs * .5, left = shown[i]; const dim = d.dim && d.highlight && !d.highlight.includes(i + 1);
        g.globalAlpha = dim ? .35 : 1;
        for (const tk of toks[i]) { if (left <= 0) break; const s = tk.s.slice(0, left); left -= s.length; g.fillStyle = th[tk.c] || th.txt; g.font = `${tk.c === 'kw' ? 700 : 400} ${fs}px JBMono, monospace`; g.fillText(s, x, y); x += cw * s.length; }
        g.globalAlpha = 1;
        if (i === cur && caretOn) { g.fillStyle = th.caret; g.fillRect(x + 1, y - fs * .85, Math.max(3, fs * .1), fs * 1.05); } }
      if (P.tex) P.tex.needsUpdate = true; return true; };
    P.mesh = function (T, mo = {}) { const wd = mo.width || 4, ht = wd * h / w, grp = new T.Group();
      P.tex = new T.CanvasTexture(cv); P.tex.colorSpace = T.SRGBColorSpace; P.tex.anisotropy = 8;
      const plane = new T.Mesh(new T.PlaneGeometry(wd, ht), new T.MeshBasicMaterial({ map: P.tex, toneMapped: false })); plane.position.z = .021; grp.add(plane);
      const bez = new T.Mesh(new T.BoxGeometry(wd + .12, ht + .12, .04), PROC.mat(T, mo.bezel || '#24456e')); grp.add(bez); bez.castShadow = true; return grp; };
    P.draw(0, 0); return P;
  };
  PROC.terminal = function (o = {}) {
    const w = o.w || 960, h = o.h || 600, fs = o.fontSize || 30, lh = Math.round(fs * 1.45), cv = PROC.canvas(w, h), g = cv.getContext('2d'), pr = o.prompt == null ? '$ ' : o.prompt;
    const T_ = { bg: '#1E2230', txt: '#E6E9F2', cmd: '#9CD69A', err: '#F78C6C', bar: '#272C3B' };
    const P = { canvas: cv, _key: '' };
    P.draw = function (t) { const vis = (o.lines || []).map(l => { if (t < l.t) return null; const s = l.kind === 'cmd' ? pr + l.text.slice(0, PROC.typed(l.text, t, l.t, o.cps || 22)) : l.text; return { s, k: l.kind || 'out' }; }).filter(Boolean);
      const key = vis.map(v => v.s).join('\n') + (Math.floor(t * 2) % 2); if (key === P._key) return false; P._key = key;
      g.fillStyle = T_.bg; g.fillRect(0, 0, w, h); g.fillStyle = T_.bar; g.fillRect(0, 0, w, fs * 1.6);
      g.font = `400 ${fs}px JBMono, monospace`; const rows = Math.floor((h - fs * 2) / lh), st = Math.max(0, vis.length - rows);
      vis.slice(st).forEach((v, i) => { g.fillStyle = v.k === 'cmd' ? T_.cmd : v.k === 'err' ? T_.err : T_.txt; g.fillText(v.s, fs * .6, fs * 1.6 + (i + 1) * lh - lh * .25); });
      if (P.tex) P.tex.needsUpdate = true; return true; };
    P.mesh = function (T, mo = {}) { const wd = mo.width || 4, ht = wd * h / w; P.tex = new T.CanvasTexture(cv); P.tex.colorSpace = T.SRGBColorSpace;
      return new T.Mesh(new T.PlaneGeometry(wd, ht), new T.MeshBasicMaterial({ map: P.tex, toneMapped: false })); };
    P.draw(0); return P;
  };
})();
