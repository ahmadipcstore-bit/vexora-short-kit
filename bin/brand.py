#!/usr/bin/env python3
"""VEXORA brand assets: make the logo transparent + trimmed, split emblem (mark) and full logo.

  python3 brand.py <logo.(webp|png|jpg)> [--out <dir>]      default out = <kit>/assets/brand

Works for both cases:
  * the file has a white (or light) opaque background  -> colour-to-alpha against white (un-mixes the white, keeps glows soft)
  * the file already has alpha                          -> keeps it, removes faint specks and fully-white matte fringes
Writes vexora_full.png (whole logo), vexora_mark.png (emblem without the wordmark), preview_on_dark.png / preview_on_light.png.
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def color_to_alpha_white(rgb):
    # GIMP-style colour-to-alpha with white: alpha = max over channels of (1 - c) ... normalised
    c = rgb.astype(np.float32) / 255.0
    a = np.max(1.0 - c, axis=-1)                       # distance from white
    a = np.clip(a / 0.92, 0, 1)                        # small headroom so near-white noise vanishes
    a[a < 0.04] = 0
    safe = np.maximum(a, 1e-4)[..., None]
    col = (c - (1 - safe)) / safe                      # un-mix white:  c = a*col + (1-a)*1
    return np.clip(col, 0, 1), a

def process(src, out):
    im = Image.open(src).convert('RGBA'); x = np.asarray(im).astype(np.float32)
    rgb, a = x[..., :3], x[..., 3] / 255.0
    h, w = a.shape
    corners = np.concatenate([x[:8, :8].reshape(-1, 4), x[:8, -8:].reshape(-1, 4), x[-8:, :8].reshape(-1, 4), x[-8:, -8:].reshape(-1, 4)])
    opaque_bg = corners[:, 3].mean() > 200
    light_bg = opaque_bg and corners[:, :3].mean() > 200
    if light_bg:
        col, a = color_to_alpha_white(rgb); mode = 'white background removed (colour-to-alpha)'
    elif opaque_bg:
        raise SystemExit('logo has an opaque DARK background: export it with transparency or on white')
    else:
        col = rgb / 255.0; mode = 'existing alpha kept'
        # pixels that are almost white AND semi-transparent = matte fringe from a white export -> drop
        fringe = (col.min(-1) > .9) & (a < .6); a = np.where(fringe, 0, a)
    # remove isolated faint specks: alpha below 0.12 that are not next to solid pixels
    solid = Image.fromarray((a > .35).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))
    near = np.asarray(solid) > 0
    a = np.where((a < .12) & ~near, 0, a)
    rgba = np.dstack([np.clip(col, 0, 1) * 255, a * 255]).astype(np.uint8)
    full = Image.fromarray(rgba, 'RGBA'); bb = full.getbbox(); full = full.crop(bb)
    os.makedirs(out, exist_ok=True)
    full.save(f'{out}/vexora_full.png')
    # emblem = rows above the widest horizontal gap in the lower half (between mark and wordmark)
    A = np.asarray(full)[..., 3] > 40; rows = A.sum(1); H = len(rows)
    lo = int(H * .45); gaps = [i for i in range(lo, int(H * .92)) if rows[i] < 3]
    cut = None
    if gaps:   # take the longest run of empty rows
        runs, s = [], gaps[0]
        for p, q in zip(gaps, gaps[1:] + [None]):
            if q != p + 1: runs.append((s, p)); s = q
        r = max(runs, key=lambda r: r[1] - r[0]); cut = (r[0] + r[1]) // 2
    if cut is None:   # fallback: the row with the least ink between 60 % and 85 %
        a0, a1 = int(H * .6), int(H * .85); cut = a0 + int(np.argmin(rows[a0:a1]))
    mark = full.crop((0, 0, full.width, cut)); mark = mark.crop(mark.getbbox()); mark.save(f'{out}/vexora_mark.png')
    m2 = mark.resize((round(mark.width * 240 / mark.height), 240), Image.LANCZOS); m2.save(f'{out}/vexora_mark_240.png')
    f2 = full.resize((640, round(full.height * 640 / full.width)), Image.LANCZOS); f2.save(f'{out}/vexora_full_640.png')
    for name, bg in [('preview_on_dark', (8, 8, 14, 255)), ('preview_on_light', (255, 255, 255, 255))]:
        c = Image.new('RGBA', full.size, bg); c.alpha_composite(full); c.convert('RGB').resize((full.width // 3, full.height // 3)).save(f'{out}/{name}.png')
    print(f'BRAND OK ({mode}): full {full.size} mark {mark.size} cut at row {cut} -> {out}')

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    out = a[a.index('--out') + 1] if '--out' in a else f'{KIT}/assets/brand'
    process(a[0], out)
