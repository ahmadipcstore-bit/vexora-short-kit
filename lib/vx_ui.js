// ===== vx_ui.js — deterministic helpers for the opt-in UI / panel libraries (v1.8) =====
// Classic script, no framework. Load only when a project opts in (`python3 bin/vx.py ui <proj> …`).
// Every helper is a pure function of time t so `seek(t)` reproduces the same frame (no CSS animations, no rAF).
//   VXU.aug(el, spec?, vars?)              apply an augmented-ui cyber frame: data-augmented-ui="tl-clip br-clip both" + --aug-* vars
//   VXU.chart(host, option|t=>option, o?)  ECharts controller {el, inst, render(t), set(opt), hook(prio), resize(w,h), dispose}
//                                          animation is forced OFF; call ch.hook(10) or VX.on(10, t => ch.render(t))
//   VXU.grow(option, p)                    deep copy of an ECharts option with series values scaled by p (0→1 reveal)
//   VXU.code(host, text, o?)               highlight.js code / terminal block with deterministic line reveal:
//                                          {el, lines, count, show(n), reveal(t, t0, dur?)}; o: {lang:'js', title:'…', term:true, startLine:1}
//   VXU.card(o) / VXU.stat(o) / VXU.table(o) / VXU.badge(text, kind) / VXU.screen(o)   plain DOM builders (vx_panels.css + Tabler)
//   VXU.fade(el, t, t0, t1, o?)            opacity + 12px rise in [t0,t1]; o.out = time to fade out again; returns alpha 0..1
//   VXU.caret(el, t)                       deterministic "typing" block caret visibility (on/off every 0.18 s)
(function () {
  const VXU = window.VXU = {};
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const eo = p => 1 - Math.pow(1 - clamp01(p), 3);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ---------- augmented-ui: cyber/sci-fi clipped frame ----------
  VXU.aug = function (node, spec, vars) {
    node.setAttribute('data-augmented-ui', spec || 'tl-clip br-clip both');
    if (!/\bvx-aug\b/.test(node.className)) node.className = ('vx-aug ' + node.className).trim();
    if (vars) for (const k of Object.keys(vars)) node.style.setProperty('--aug-' + k, vars[k]);
    return node;
  };

  // ---------- ECharts: deterministic chart (animation OFF, driven by t) ----------
  VXU.chart = function (host, src, o = {}) {
    if (!window.echarts) { console.warn('VXU.chart: echarts.min.js not loaded — run `vx.py ui <proj> echarts`'); return null; }
    const scale = window.VX_SCALE || 1;
    const inst = window.echarts.init(host, o.theme || null, {
      renderer: o.renderer || 'canvas', width: o.width, height: o.height,
      devicePixelRatio: o.dpr || Math.min(3, (window.devicePixelRatio || 1) * scale),
    });
    const base = opt => Object.assign({
      animation: false,                       // HARD rule: no internal ECharts animation — every frame is seek(t)
      backgroundColor: 'transparent',
      textStyle: Object.assign({ fontFamily: 'Vaz, sans-serif', color: '#dfe8f8', fontSize: 14 }, o.textStyle || {}),
    }, opt);
    let lastT = null;
    const ctl = {
      el: host, inst,
      set(option, notMerge) { lastT = null; inst.setOption(base(option), { notMerge: !!notMerge, lazyUpdate: false, silent: true }); return ctl; },
      render(t) {
        if (t === lastT) return ctl; lastT = t;
        const opt = typeof src === 'function' ? src(t, ctl) : src;
        if (opt) inst.setOption(base(opt), { notMerge: false, lazyUpdate: false, silent: true });
        return ctl;
      },
      hook(prio = 10) { VX.on(prio == null ? 10 : prio, t => ctl.render(t)); return ctl; },
      resize(w, h) { inst.resize({ width: w, height: h }); return ctl; },
      dispose() { inst.dispose(); },
    };
    ctl.render(typeof o.t === 'number' ? o.t : 0);
    return ctl;
  };

  // deep copy option and scale numeric series values by p (bar / line / pie / gauge / radar / heatmap-value).
  // §6b.7: a number on screen is ALWAYS its final value — default data labels are rewritten to show the FINAL value
  // while the bar/point geometry grows (never a count-up).
  VXU.grow = function (option, p) {
    p = clamp01(p);
    const clone = v => Array.isArray(v) ? v.map(clone) : (v && typeof v === 'object' ? Object.keys(v).reduce((a, k) => (a[k] = clone(v[k]), a), {}) : v);
    const scaleAll = v => typeof v === 'number' ? v * p : Array.isArray(v) ? v.map(scaleAll) : v;
    const out = clone(option);
    const fin = v => (Array.isArray(v) ? fin(v[v.length - 1]) : (v && typeof v === 'object' && v.value != null ? fin(v.value) : v));
    (option.series || []).forEach((os, si) => {
      const s = (out.series || [])[si];
      if (!s || !Array.isArray(s.data)) return;
      const orig = os.data;
      s.data = s.data.map(item => {
        if (typeof item === 'number') return item * p;
        if (Array.isArray(item)) { const a = item.slice(); for (let i = a.length - 1; i >= 0; i--) if (typeof a[i] === 'number') { a[i] *= p; break; } return a; }   // [x, y, value] → value only
        if (item && typeof item === 'object' && item.value != null) return Object.assign({}, item, { value: scaleAll(item.value) });
        return item;
      });
      if (s.label && s.label.show && s.label.formatter == null)
        s.label.formatter = prm => { const v = fin(orig[prm.dataIndex]); return v == null ? '' : (typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v)); };
    });
    return out;
  };

  // ---------- highlight.js: code / terminal block with line-by-line deterministic reveal ----------
  VXU.code = function (host, text, o = {}) {
    text = String(text == null ? '' : text).replace(/\t/g, '  ').replace(/\r/g, '');
    const lang = o.lang || 'plaintext';
    let html;
    if (window.hljs) { try { html = window.hljs.highlight(text, { language: lang, ignoreIllegals: true }).value; } catch (e) { html = esc(text); } }
    else { console.warn('VXU.code: highlight.min.js not loaded — run `vx.py ui <proj> hljs`'); html = esc(text); }
    const start = o.startLine || 1;
    const lines = html.split('\n').map((l, i) => '<span class="vx-line"><span class="vx-ln">' + String(start + i) + '</span>' + (l || ' ') + '</span>');
    host.className = ('vx-code ' + (o.term ? 'vx-term ' : '') + (host.className || '')).trim();
    host.innerHTML = (o.title != null || o.term ? '<div class="vx-term__bar"><i></i><i></i><i></i><span>' + esc(o.title || '') + '</span></div>' : '')
      + '<pre class="vx-pre"><code class="hljs language-' + esc(lang) + '">' + lines.join('') + '</code></pre>';
    const nodes = Array.prototype.slice.call(host.querySelectorAll('.vx-line'));
    const ctl = {
      el: host, lines: nodes, count: nodes.length,
      show(n) { for (let i = 0; i < nodes.length; i++) nodes[i].style.display = i < n ? 'block' : 'none'; return ctl; },
      reveal(t, t0, dur) {             // dur = whole-block reveal time (s), default 0.09 s per line
        const step = dur != null ? dur / Math.max(1, nodes.length) : (o.step == null ? 0.09 : o.step);
        const n = t < t0 ? 0 : Math.min(nodes.length, Math.floor((t - t0) / Math.max(1e-3, step)) + 1);
        return ctl.show(n);
      },
    };
    ctl.show(o.visible == null ? nodes.length : o.visible);
    return ctl;
  };
  VXU.caret = function (node, t) { node.style.opacity = (Math.floor(t / 0.18) % 2 === 0) ? '1' : '0'; return node; };

  // ---------- vx_panels.css + Tabler DOM builders ----------
  VXU.badge = function (text, kind) { return el('span', 'vx-badge' + (kind ? ' vx-badge--' + kind : ''), esc(text)); };
  VXU.card = function (o = {}) {
    const c = el('div', 'vx-card' + (o.ltr ? ' vx-card--ltr' : ''));
    if (o.style) c.style.cssText = o.style;
    const head = el('div', 'vx-card__head');
    head.appendChild(el('span', 'vx-kicker', esc(o.title || o.kicker || '')));
    if (o.badge) head.appendChild(VXU.badge(o.badge, o.badgeKind));
    c.appendChild(head);
    if (o.value != null) {
      const st = el('div', 'vx-stat' + (o.small ? ' vx-stat--sm' : ''));
      st.appendChild(el('b', '', esc(o.value)));
      if (o.unit) st.appendChild(el('em', '', esc(o.unit)));
      c.appendChild(st);
    }
    if (o.body) c.appendChild(el('div', 'vx-sub', o.body));
    if (o.sub) c.appendChild(el('span', 'vx-sub', esc(o.sub)));
    c.userData = { value: c.querySelector('.vx-stat b'), unit: c.querySelector('.vx-stat em'), sub: c.querySelector('.vx-sub') };
    return c;
  };
  VXU.stat = VXU.card;
  VXU.table = function (o = {}) {
    const t = el('table', 'vx-table' + (o.cls ? ' ' + o.cls : ''));
    const head = o.head || []; const num = new Set(o.num || head.map((_, i) => i).slice(1));
    if (head.length) {
      const tr = el('tr');
      head.forEach((h, i) => tr.appendChild(el('th', num.has(i) ? 'num' : '', esc(h))));
      const th = el('thead'); th.appendChild(tr); t.appendChild(th);
    }
    const tb = el('tbody');
    (o.rows || []).forEach(r => {
      const tr = el('tr');
      r.forEach((c, i) => { const td = el('td', num.has(i) ? 'num' : ''); if (c && c.nodeType) td.appendChild(c); else td.innerHTML = c == null ? '' : String(c); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); return t;
  };
  VXU.screen = function (o = {}) {
    const s = el('div', 'vx-screen' + (o.kind === 'laptop' ? ' vx-screen--laptop' : '') + (o.ltr ? ' vx-screen--ltr' : ''));
    if (o.w) s.style.width = o.w + 'px'; if (o.h) s.style.height = o.h + 'px'; if (o.style) s.style.cssText += ';' + o.style;
    if (o.status) { const b = el('div', 'vx-screen__bar'); b.innerHTML = '<span>' + esc(o.status[0] || '') + '</span><span>' + esc(o.status[1] || '') + '</span>'; s.appendChild(b); }
    const body = el('div', 'vx-screen__body'); s.appendChild(body); s.userData = { body };
    return s;
  };

  // ---------- deterministic DOM reveal: opacity + 12px rise in [t0,t1]; optional fade-out at o.out ----------
  VXU.fade = function (node, t, t0, t1, o = {}) {
    const pin = eo(clamp01((t - t0) / Math.max(1e-3, t1 - t0)));
    let a = pin;
    if (o.out != null) a *= 1 - eo(clamp01((t - o.out) / Math.max(1e-3, o.outDur == null ? 0.28 : o.outDur)));
    node.style.opacity = a.toFixed(3);
    const rise = (o.rise == null ? 12 : o.rise) * (1 - pin);
    node.style.transform = 'translateY(' + rise.toFixed(2) + 'px)';
    return a;
  };
})();
