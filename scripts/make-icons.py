"""Draws the app icon set (original artwork) with PIL at 4x and downsamples."""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUT = sys.argv[1]
SS = 4

BG_TOP = (14, 78, 122)
BG_BOT = (5, 22, 40)
TEAL = (45, 212, 191)
CORAL = (251, 113, 133)
AMBER = (250, 204, 21)
GLASS = (214, 238, 245)
CAP = (15, 118, 110)
CAP_HI = (94, 234, 212)


def gradient(size, top, bot):
    w, h = size
    g = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        g.putpixel((0, y), tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return g.resize((w, h))


def background(S):
    """Ocean gradient with soft light rays and bubbles."""
    img = gradient((S, S), BG_TOP, BG_BOT).convert('RGBA')
    rays = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(rays)
    for cx, wdt in ((0.30, 0.10), (0.52, 0.07), (0.72, 0.09)):
        x = cx * S
        d.polygon([(x - wdt * S * 0.3, 0), (x + wdt * S * 0.3, 0), (x + wdt * S * 1.6, S), (x - wdt * S * 0.4, S)], fill=34)
    rays = rays.filter(ImageFilter.GaussianBlur(S * 0.02))
    img = Image.composite(Image.new('RGBA', (S, S), (160, 230, 255, 255)), img, rays)
    d = ImageDraw.Draw(img)
    for bx, by, br in ((0.18, 0.74, 0.030), (0.24, 0.62, 0.018), (0.82, 0.30, 0.024), (0.86, 0.42, 0.014), (0.14, 0.32, 0.016)):
        r = br * S
        d.ellipse([bx * S - r, by * S - r, bx * S + r, by * S + r], outline=(190, 240, 255, 120), width=max(2, int(S * 0.006)))
    return img


def bottle(S, scale=1.0, mono=False):
    """Bottle centred on an SxS transparent canvas; `scale` = bottle height / S."""
    L = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    H = S * 0.80 * scale
    W = H * 0.42
    cx, cy = S / 2, S / 2
    top = cy - H / 2
    neck_w, neck_h = W * 0.48, H * 0.16
    body_top = top + neck_h + H * 0.02
    stroke = max(2, int(W * 0.075))

    def silhouette(k):
        """Bottle outline shape, shrunk inward by k pixels."""
        m = Image.new('L', (S, S), 0)
        d = ImageDraw.Draw(m)
        d.rounded_rectangle([cx - W / 2 + k, body_top + k, cx + W / 2 - k, top + H - k], radius=max(1, W * 0.40 - k), fill=255)
        d.rounded_rectangle([cx - neck_w / 2 + k, top + H * 0.04 + k, cx + neck_w / 2 - k, body_top + W * 0.3], radius=max(1, neck_w * 0.2 - k), fill=255)
        return m

    sil = silhouette(0)
    inner = silhouette(stroke)
    if mono:
        # monochrome: white glass outline + liquid block
        L.paste((255, 255, 255, 255), (0, 0), ImageChops.subtract(sil, inner))
        liq = Image.new('L', (S, S), 0)
        ImageDraw.Draw(liq).rectangle([0, body_top + (top + H - body_top) * 0.30, S, S], fill=255)
        L.paste((255, 255, 255, 255), (0, 0), ImageChops.multiply(inner, liq))
        return L

    # glass body tint
    L.paste((200, 235, 250, 60), (0, 0), inner)

    # liquid layers (bottom -> top), clipped to inner
    inner_bot = top + H - stroke
    liquid_top = body_top + (inner_bot - body_top) * 0.22
    layer_h = (inner_bot - liquid_top) / 3
    for i, col in enumerate((TEAL, CORAL, AMBER)):
        y1 = inner_bot - layer_h * i
        y0 = y1 - layer_h
        band = Image.new('L', (S, S), 0)
        bd = ImageDraw.Draw(band)
        bd.rectangle([0, y0, S, y1 + 2], fill=255)
        mask = ImageChops.multiply(band, inner)
        layer = gradient((S, S), tuple(min(255, c + 30) for c in col), tuple(int(c * 0.78) for c in col)).convert('RGBA')
        L.paste(layer, (0, 0), mask)
    # liquid surface ellipse
    surf = Image.new('L', (S, S), 0)
    ImageDraw.Draw(surf).ellipse([cx - W / 2, liquid_top - W * 0.07, cx + W / 2, liquid_top + W * 0.07], fill=255)
    L.paste((255, 236, 140, 255), (0, 0), ImageChops.multiply(surf, inner))

    # glass outline
    L.paste(GLASS + (255,), (0, 0), ImageChops.subtract(sil, inner))

    # highlight streak
    hl = Image.new('L', (S, S), 0)
    ImageDraw.Draw(hl).rounded_rectangle([cx - W * 0.33, body_top + W * 0.35, cx - W * 0.21, top + H - W * 0.35], radius=W * 0.06, fill=150)
    hl = hl.filter(ImageFilter.GaussianBlur(W * 0.015))
    L.paste((255, 255, 255, 255), (0, 0), ImageChops.multiply(hl, inner))

    # cap
    cd = ImageDraw.Draw(L)
    cap_w, cap_h = neck_w * 1.25, H * 0.075
    cd.rounded_rectangle([cx - cap_w / 2, top, cx + cap_w / 2, top + cap_h], radius=cap_h * 0.35, fill=CAP + (255,))
    cd.rounded_rectangle([cx - cap_w / 2 + cap_h * 0.2, top + cap_h * 0.15, cx + cap_w / 2 - cap_h * 0.2, top + cap_h * 0.45], radius=cap_h * 0.15, fill=CAP_HI + (255,))
    return L


def shadow(layer, S):
    a = layer.split()[3].filter(ImageFilter.GaussianBlur(S * 0.02))
    sh = Image.new('RGBA', (S, S), (0, 10, 20, 0))
    sh.putalpha(a.point(lambda v: int(v * 0.55)))
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.alpha_composite(sh, (0, int(S * 0.015)))
    out.alpha_composite(layer)
    return out


def save(img, size, name):
    img.resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}')


B = 1024 * SS
# Full icon (iOS / legacy / store): background + bottle
icon = background(B)
icon.alpha_composite(shadow(bottle(B, 0.86), B))
save(icon.convert('RGB'), 1024, 'icon.png')
save(icon.convert('RGB'), 512, 'store-icon-512.png')

# Android adaptive: 512 canvas, art inside the 66% safe zone
A = 512 * SS
save(background(A), 512, 'android-icon-background.png')
save(shadow(bottle(A, 0.62), A), 512, 'android-icon-foreground.png')
save(bottle(A, 0.62, mono=True), 512, 'android-icon-monochrome.png')

# Splash: bottle only on transparent (splash backgroundColor fills the rest)
save(shadow(bottle(B, 0.9), B), 1024, 'splash-icon.png')

# Favicon
save(icon.convert('RGB'), 48, 'favicon.png')
print('done')
