"""Makes the cover stand out:  python tools/cover/pop.py
Reads docs/cover/cover-raw.png (the rendered scene, 1260x1000, kept as it came out of tools/cover/scene.js) and writes
docs/cover/cover.png and cover-630.png for itch.io:
  - tilt shift: the name stays sharp, and the picture blurs more the further below (and a little above) it
  - the letters glow: their colours are lifted and a soft light spreads from them
  - a band along the foot: BICKERING GOAT STUDIOS, and EARLY ACCESS
Everything is worked out from the picture itself, so it can be run again on a new render."""
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); D = os.path.join(ROOT, 'docs', 'cover')
spec = importlib.util.spec_from_file_location('mk', os.path.join(ROOT, 'tools', 'make-cover.py')); mk = importlib.util.module_from_spec(spec)
argv, sys.argv = sys.argv, ['make-cover.py', 'none']       # borrow its letters and its band without making its pictures
try: spec.loader.exec_module(mk)
except SystemExit: pass
sys.argv = argv

TITLE = (60, 470)            # the rows the name stands in
GLOW, LIFT, BLUR = 1.15, 1.22, 3.4      # how strong the light from the letters is, how much brighter they get, the most blur (pixels)

im = Image.open(os.path.join(D, 'cover-raw.png')).convert('RGB'); W, H = im.size
a = np.asarray(im).astype(np.float32) / 255
ys = np.arange(H, dtype=np.float32)[:, None]

# ── which pixels are letters: bright and strongly coloured, inside the rows of the name ──
mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3)
rows = np.clip((ys - TITLE[0]) / 30, 0, 1) * np.clip((TITLE[1] - 40 - ys) / 30, 0, 1)      # the flower beds under each line are left out of it
letters = np.clip((mx - 0.42) * 4, 0, 1) * np.clip((sat - 0.22) * 4, 0, 1) * rows
letters = np.asarray(Image.fromarray((letters * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255

# ── tilt shift: sharp at the name, softer away from it ──
far = np.clip((ys - (TITLE[1] + 60)) / (H - TITLE[1] - 60), 0, 1) ** 1.25 + np.clip((TITLE[0] - 10 - ys) / 90, 0, 1) * 0.35      # 0 in focus, 1 at the foot
steps = [0, BLUR * 0.25, BLUR * 0.5, BLUR * 0.75, BLUR]; blurred = [a] + [np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255 for r in steps[1:]]
want = far * BLUR; out = np.zeros_like(a)
for i in range(len(steps) - 1):
    lo, hi = steps[i], steps[i + 1]; k = np.clip((want - lo) / (hi - lo), 0, 1)[..., None]
    part = blurred[i] * (1 - k) + blurred[i + 1] * k
    inside = ((want >= lo) & ((want < hi) | (i == len(steps) - 2)))[..., None]
    out = np.where(inside, part, out)
a = out

# ── everything but the name steps back a little, as a model photographed close up does ──
grey = a.mean(2, keepdims=True); a = grey + (a - grey) * 1.12                       # richer colour all over
shade = 1 - 0.22 * np.clip((ys - (TITLE[1] + 20)) / (H - TITLE[1]), 0, 1) ** 1.4      # darker towards the foot
xs = np.abs(np.arange(W, dtype=np.float32)[None, :] / W - 0.5) * 2; shade = shade * (1 - 0.16 * xs ** 2.4)
a = a * shade[..., None]

# ── the letters: brighter, and a light that spreads from them ──
L = letters[..., None]
lit = np.clip(a * LIFT + 0.05, 0, 1.4); g2 = lit.mean(2, keepdims=True); lit = g2 + (lit - g2) * 1.25
a = a * (1 - L) + lit * L
src = Image.fromarray((np.clip(a * L, 0, 1) * 255).astype(np.uint8))
for r, k in [(6, 0.55), (18, 0.5), (46, 0.45)]:
    halo = np.asarray(src.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - np.clip(halo * k * GLOW, 0, 1))                # screened on, so it never burns out flat
core = np.asarray(src.filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32) / 255; a = np.clip(a + core * 0.12, 0, 1)

out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
mk.W, mk.H = W, H; mk.band(out)
out = out.convert('RGB'); out.save(os.path.join(D, 'cover.png')); out.resize((630, 500), Image.LANCZOS).save(os.path.join(D, 'cover-630.png'))
print('wrote cover.png and cover-630.png')
