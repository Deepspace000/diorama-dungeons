"""Puts the itch.io cover together:  python tools/make-cover.py
The picture is docs/cover/screen.png, a photograph of the real game with five adventurers in four dungeons, left as it was
and only cropped; the name and the band below are added. python tools/make-cover.py [whole|close|banner] [screen.png] [out.png]
Writes a cover of 1260x1000 and one of 630x500, the size itch.io asks for."""
import json, os, re, subprocess
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'docs', 'cover')
src = open(os.path.join(ROOT, 'src', 'hud.js'), encoding='utf-8').read().replace('\r\n', '\n')
body = re.search(r'const GLYPHS = \{([\s\S]*?)\n\};', src).group(1)
FONT = json.loads(subprocess.run(['node', '-e', 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.stringify(Function("return {"+s+"\\n}")())))'], input=body, capture_output=True, text=True, encoding='utf-8').stdout)
W, H = 1260, 1000
def cells(t):
    x = 0
    for ch in t:
        g = FONT.get(ch, FONT[' ']).split('/')
        for r, row in enumerate(g):
            for c, v in enumerate(row):
                if v == '#': yield x + c, r
        x += len(g[0]) + 1
def width(t, s): return (sum(len(FONT.get(c, FONT[' ']).split('/')[0]) + 1 for c in t) - 1) * s
def text(im, t, x, y, s, col, shade=None):
    d = ImageDraw.Draw(im)
    if shade:
        for cx, cy in cells(t): d.rectangle([x + (cx + 1) * s, y + (cy + 1) * s, x + (cx + 2) * s - 1, y + (cy + 2) * s - 1], fill=shade)
    for cx, cy in cells(t): d.rectangle([x + cx * s, y + cy * s, x + (cx + 1) * s - 1, y + (cy + 1) * s - 1], fill=col)
def title(t, s, deep):
    """Chunky letters with thickness to them: a dark outline, a side in deep orange, and a face that goes from cream to gold."""
    o = 9; im = Image.new('RGBA', (width(t, s) + o * 2, 7 * s + deep + o * 2)); d = ImageDraw.Draw(im); cs = list(cells(t))
    def box(cx, cy, dy, g): return [o + cx * s - g, o + cy * s + dy - g, o + (cx + 1) * s - 1 + g, o + (cy + 1) * s - 1 + dy + g]
    for dy in range(0, deep + 1, 4):
        for c in cs: d.rectangle(box(*c, dy, o), fill=(20, 8, 30, 255))
    for dy in range(deep, 0, -1):
        k = dy / deep
        for c in cs: d.rectangle(box(*c, dy, 0), fill=(int(176 - 70 * k), int(70 - 40 * k), int(30 + 10 * k), 255))
    for cx, cy in cs:
        for i in range(s):
            k = (cy * s + i) / (7 * s); col = (255, int(250 - 92 * k), int(196 - 156 * k)); yy = o + cy * s + i
            d.line([o + cx * s, yy, o + (cx + 1) * s - 1, yy], fill=col + (255,))
        if (cx, cy - 1) not in cs: d.rectangle([o + cx * s, o + cy * s, o + (cx + 1) * s - 1, o + cy * s + 3], fill=(255, 255, 240, 255))
    return im
def put(base, im, x, y, shadow=18):
    if shadow:
        a = im.getchannel('A'); sh = Image.new('RGBA', (im.width + 120, im.height + 120)); sh.paste((4, 2, 12, 215), (60, 60), a); sh = sh.filter(ImageFilter.GaussianBlur(shadow)); base.alpha_composite(sh, (max(0, x - 60 + 8), max(0, y - 60 + 16)), (max(0, 60 - x - 8), max(0, 60 - y - 16)))
    base.alpha_composite(im, (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))

GOAT = Image.open(os.path.join(ROOT, 'assets', 'sprites', 'goat1.png')).convert('RGBA').crop((0, 0, 30, 24)).transpose(Image.FLIP_LEFT_RIGHT)
def band(base, high=54):
    """Along the foot: who made it, and that it is early access."""
    d = ImageDraw.Draw(base); d.rectangle([0, H - high, W, H], fill=(255, 203, 82, 255)); d.rectangle([0, H - high, W, H - high + 4], fill=(255, 242, 190, 255)); ink = (42, 18, 40, 255)
    text(base, 'BICKERING GOAT STUDIOS', 28, H - high + 14, 5, ink); t = 'EARLY ACCESS'; tw = width(t, 5); d.rectangle([W - tw - 56, H - high + 4, W, H], fill=ink); text(base, t, W - tw - 28, H - high + 14, 5, (255, 203, 82, 255))
def whole(screen):
    """The whole game screen, with the name above it."""
    sh = round(screen.height * W / screen.width); top = H - sh - 54
    town = Image.open(os.path.join(D, 'town.png')).convert('RGB'); town = town.resize((int(town.width * 1.5), int(town.height * 1.5)), Image.LANCZOS); x, y = (town.width - W) // 2 + 60, int(town.height * 0.36)
    base = Image.new('RGBA', (W, H)); base.paste(ImageEnhance.Brightness(ImageEnhance.Color(town.crop((x, y, x + W, y + top))).enhance(1.2)).enhance(0.45).filter(ImageFilter.GaussianBlur(3)), (0, 0)); base.paste(screen.resize((W, sh), Image.LANCZOS), (0, top)); ImageDraw.Draw(base).rectangle([0, top - 5, W, top], fill=(255, 203, 82, 255))
    a, b = title('DIORAMA', 14, 14), title('DUNGEONS', 14, 14); left = (W - b.width) // 2; put(base, a, left, -2, 12); put(base, b, left, 108, 12); put(base, GOAT.resize((180, 144), Image.NEAREST), left + a.width - 34, -14, 8); band(base); return base
def close(screen):
    """Only the part of the screen with the four windows, filling the cover, with the name across the middle."""
    k = screen.width / 1260; part = screen.crop((int(383 * k), int(46 * k), screen.width - int(5 * k), int(716 * k))); base = Image.new('RGBA', (W, H), (10, 6, 30, 255)); base.paste(part.resize((W, H - 54), Image.LANCZOS), (0, 0))
    t = title('DIORAMA DUNGEONS', 12, 18); put(base, t, (W - t.width) // 2, (H - 54) // 2 - t.height // 2 - 4, 20); put(base, GOAT.resize((150, 120), Image.NEAREST), 1076, (H - 54) // 2 - t.height // 2 - 98, 8); band(base); return base
def banner(screen):
    """For the top of the itch.io page: the name, and the same four windows side by side. 1920 wide, shown at 960."""
    bw, bh = 1920, 640; k = screen.width / 1260; town = Image.open(os.path.join(D, 'town.png')).convert('RGB'); town = town.resize((bw, int(town.height * bw / town.width)), Image.LANCZOS); y = int(town.height * 0.22)
    base = ImageEnhance.Brightness(ImageEnhance.Color(town.crop((0, y, bw, y + bh))).enhance(1.2)).enhance(0.5).filter(ImageFilter.GaussianBlur(2)).convert('RGBA')
    t = title('DIORAMA DUNGEONS', 17, 22); put(base, t, (bw - t.width) // 2 - 60, 14, 16); put(base, GOAT.resize((210, 168), Image.NEAREST), (bw + t.width) // 2 - 70, 10, 10)
    w, h = 430, 329; ww = 462; hh = round(h * ww / w)
    for i in range(4):                                     # each window, cut from the picture along its own edge
        x0, y0 = 386 + (i % 2) * (w + 8), 48 + (i // 2) * (h + 8); put(base, screen.crop((round(x0 * k), round(y0 * k), round((x0 + w) * k), round((y0 + h) * k))).resize((ww, hh), Image.LANCZOS).convert('RGBA'), 18 + i * (ww + 12), 208, 12)
    d = ImageDraw.Draw(base); d.rectangle([0, bh - 60, bw, bh], fill=(255, 203, 82, 255)); d.rectangle([0, bh - 60, bw, bh - 56], fill=(255, 242, 190, 255)); e = 'EARLY ACCESS'; text(base, e, (bw - width(e, 5)) // 2, bh - 47, 5, (42, 18, 40, 255)); return base
if __name__ == '__main__':
    import sys
    if sys.argv[1:2] == ['banner']: banner(Image.open(os.path.join(D, 'screen.png')).convert('RGB')).convert('RGB').save(os.path.join(D, 'banner.png')); sys.exit()
    how = {'whole': whole, 'close': close}[sys.argv[1] if len(sys.argv) > 1 else 'whole']; out = how(Image.open(sys.argv[2] if len(sys.argv) > 2 else os.path.join(D, 'screen.png')).convert('RGB')).convert('RGB')
    out.save(sys.argv[3] if len(sys.argv) > 3 else os.path.join(D, 'cover.png')); out.resize((630, 500), Image.LANCZOS).save((sys.argv[3] if len(sys.argv) > 3 else os.path.join(D, 'cover.png')).replace('.png', '-630.png'))
