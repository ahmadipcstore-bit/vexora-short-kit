// minimal mocked DOM: enough for vx_engine / vx_labels / vx_cover / story.js. No layout engine: widths are estimated.
const strip = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, '\u2588\u2588').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ');
class Style {
  constructor(el) { this._el = el; this._css = ''; }
  get cssText() { return this._css; }
  set cssText(v) { this._css = v; const m = /font-size:\s*([\d.]+)px/.exec(v); if (m) this.fontSize = m[1] + 'px'; }
}
class Ctx2D { constructor() { return new Proxy(this, { get: (o, k) => k in o ? o[k] : (typeof k === 'string' ? (...a) => undefined : undefined), set: (o, k, v) => { o[k] = v; return true; } }); }
  createLinearGradient() { return { addColorStop() {} }; } createRadialGradient() { return { addColorStop() {} }; }
  createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } measureText(s) { return { width: String(s).length * 10 }; } }
export class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = new Style(this); this.children = []; this.attrs = {}; this._html = ''; this._q = {}; this.textContent = ''; this.width = 300; this.height = 150; }
  set innerHTML(v) { this._html = v; this._q = {}; } get innerHTML() { return this._html; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; } remove() {}
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; }
  querySelector(sel) { return this._q[sel] || (this._q[sel] = new El('span')); } querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  getContext() { return new Ctx2D(); } addEventListener() {} toDataURL() { return ''; }
  // estimated layout of a VXL label: <div class=t>…</div><div class=s style="font-size:Npx">…</div> + padding
  _fs() { return parseFloat(this.style.fontSize || '30'); }
  _parts() { const h = this._html; const t = /<div class=t>([\s\S]*?)<\/div>/.exec(h), s = /<div class=s style="font-size:(\d+)px[^"]*">([\s\S]*?)<\/div>/.exec(h); return { t: t ? strip(t[1]) : strip(h), s: s ? strip(s[2]) : null, sfs: s ? +s[1] : null }; }
  _pad() { const p = this.style.padding; if (!p) return [0, 0]; const v = String(p).split(/\s+/).map(parseFloat); return [(v[1] || v[0]) * 2, v[0] + (v[2] == null ? v[0] : v[2])]; }
  get offsetWidth() { const { t, s, sfs } = this._parts(), fs = this._fs(), cw = c => /[\u0600-\u06FF]/.test(c) ? .5 : /[A-Z]/.test(c) ? .66 : /[0-9]/.test(c) ? .58 : c === ' ' ? .28 : c === '\u2588' ? .62 : .5;
    const w = str => [...str].reduce((a, c) => a + cw(c), 0); const tw = w(t) * fs, sw = s ? w(s) * sfs + s.length * 1 : 0; return Math.round(Math.max(tw, sw) + this._pad()[0]); }
  get offsetHeight() { const { s, sfs } = this._parts(), fs = this._fs(); return Math.round(fs * 1.5 + (s ? sfs * 1.35 : 0) + 7 + this._pad()[1]); }
}
export function install(g) {
  const stage = new El('div');
  g.document = { createElement: t => new El(t), createElementNS: (_, t) => new El(t), getElementById: () => stage, head: new El('head'), body: new El('body'),
    fonts: { load: async () => [], ready: Promise.resolve() } };
  g.getComputedStyle = e => ({ fontSize: (e.style.fontSize || '30px'), fontWeight: '800', lineHeight: '' });
  g.Image = class { decode() { return Promise.resolve(); } };
  g.innerWidth = 720; g.innerHeight = 1280; g.addEventListener = () => {}; g.location = { search: '?render' }; g.requestAnimationFrame = () => 0;
}
