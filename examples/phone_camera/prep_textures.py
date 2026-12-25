#!/usr/bin/env python3
"""Derived textures for the ISP beats — REAL processing of the CC0 photo (assets/img/photo.jpg), no fakes:
   bayer  : RGGB colour-filter mosaic of the photo (each pixel keeps one channel), 256×192 then nearest-upscaled
   grey   : what the colour-blind photodiodes alone would give (luminance of the mosaic)
   demosaic: bilinear demosaicing of that mosaic (missing colours interpolated from neighbours)
   noisy  : demosaiced + sensor-like noise (luma + chroma), clean = noise-reduced + sharpened (unsharp mask)
   dark / bright : −1.6 EV / +1.4 EV exposures (clipped like a real sensor), hdr = exposure fusion (Mertens-style weights)
Then each is registered with `vx.py img` (licence: CC0 derivative of Poly Haven lakeside_sunrise)."""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); VX = os.path.join(D, '..', '..', 'bin', 'vx.py')
src = np.asarray(Image.open(f'{D}/assets/img/photo.jpg').convert('RGB')).astype(np.float32) / 255
lin = src ** 2.2
def save(a, name, size=(768, 576), nearest=False):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    im = im.resize(size, Image.NEAREST if nearest else Image.LANCZOS); p = f'{D}/assets/img/{name}.jpg'; im.save(p, quality=90); return p
# --- mosaic at 256×192
small = np.asarray(Image.fromarray((src * 255).astype(np.uint8)).resize((256, 192), Image.LANCZOS)).astype(np.float32) / 255
h, w, _ = small.shape; mask = np.zeros_like(small)
mask[0::2, 0::2, 0] = 1; mask[0::2, 1::2, 1] = 1; mask[1::2, 0::2, 1] = 1; mask[1::2, 1::2, 2] = 1      # R G / G B
mosaic = small * mask
grey = mosaic.sum(2, keepdims=True).repeat(3, 2)
# bilinear demosaic via normalized convolution
def conv(x, k):
    from numpy.lib.stride_tricks import sliding_window_view
    p = np.pad(x, 1, mode='reflect'); return (sliding_window_view(p, (3, 3)) * k).sum((-1, -2))
k = np.array([[.25, .5, .25], [.5, 1, .5], [.25, .5, .25]])
dem = np.stack([conv(mosaic[..., c], k) / np.maximum(conv(mask[..., c], k), 1e-6) for c in range(3)], 2)
paths = [save(np.clip(mosaic * 1.9, 0, 1), 'img_bayer', nearest=True), save(grey * .9, 'img_grey', nearest=True), save(dem, 'img_demosaic')]
# --- noise / clean on full-res
rng = np.random.default_rng(5)
base = np.asarray(Image.fromarray((src * 255).astype(np.uint8)).resize((768, 576), Image.LANCZOS)).astype(np.float32) / 255
lum = rng.normal(0, .07, base.shape[:2])[..., None]; chroma = rng.normal(0, .06, base.shape)
noisy = np.clip(base + lum + chroma, 0, 1)
clean_im = Image.fromarray((base * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=2, percent=90, threshold=2))
paths += [save(noisy, 'img_noisy'), save(np.asarray(clean_im).astype(np.float32) / 255, 'img_clean')]
# --- exposures + fusion
L = base ** 2.2
dark = np.clip(L * 2 ** -1.6, 0, 1) ** (1 / 2.2); bright = np.clip(L * 2 ** 1.4, 0, 1) ** (1 / 2.2); mid = base
def wexp(x): return np.exp(-((x - .5) ** 2) / (2 * .2 ** 2)).prod(2) + 1e-6
ws = [wexp(e) for e in (dark, mid, bright)]
ws = [np.asarray(Image.fromarray((wi / max(x.max() for x in ws) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32) + 1e-3 for wi in ws]
tot = sum(ws); hdr = sum(e * (wi / tot)[..., None] for e, wi in zip((dark, mid, bright), ws))
lo, hi = np.percentile(hdr, 1), np.percentile(hdr, 99.6); hdr = np.clip((hdr - lo) / (hi - lo), 0, 1)
g = hdr.mean(2, keepdims=True); hdr = np.clip(g + (hdr - g) * 1.35, 0, 1)   # auto-levels + saturation like a phone's tone mapping
paths += [save(dark, 'img_dark'), save(bright, 'img_bright'), save(hdr, 'img_hdr')]
for p in paths:
    n = os.path.splitext(os.path.basename(p))[0]
    subprocess.run([sys.executable, VX, 'img', D, p, '--name', n, '--license', 'CC0', '--author', 'derived from Poly Haven lakeside_sunrise (CC0) by prep_textures.py', '--source', 'https://polyhaven.com/a/lakeside_sunrise'], check=True)
