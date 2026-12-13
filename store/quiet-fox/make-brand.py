import os
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
BALOO = 'D:/water-sort/node_modules/@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf'
BALOO_SB = 'D:/water-sort/node_modules/@expo-google-fonts/baloo-2/600SemiBold/Baloo2_600SemiBold.ttf'

ORANGE = (243, 130, 46)
ORANGE_LT = (250, 156, 74)
ORANGE_DK = (206, 94, 30)
CREAM = (255, 247, 236)
CREAM_SH = (240, 226, 208)
INK = (28, 32, 46)
NAVY = (14, 22, 40)
S = 4


def sc(pts):
    return [(x * S, y * S) for x, y in pts]


def mirror(pts):
    return [(512 - x, y) for x, y in pts]


def fox(size):
    """Geometric fox head on a 512 grid, faceted for a little depth."""
    im = Image.new('RGBA', (512 * S, 512 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ear = [(104, 64), (212, 166), (110, 238)]
    inner = [(124, 108), (186, 168), (128, 214)]
    # Ears: lit left, shaded right
    d.polygon(sc(ear), fill=ORANGE_LT)
    d.polygon(sc(mirror(ear)), fill=ORANGE)
    d.polygon(sc(inner), fill=INK)
    d.polygon(sc(mirror(inner)), fill=INK)
    # Head split into two facets down the middle
    left = [(110, 206), (256, 148), (256, 446), (140, 302)]
    d.polygon(sc(left), fill=ORANGE_LT)
    d.polygon(sc(mirror(left)), fill=ORANGE)
    # Forehead diamond
    d.polygon(sc([(256, 148), (302, 200), (256, 296), (210, 200)]), fill=ORANGE_DK)
    # Cheeks with an orange rim so they read on light backgrounds
    cheek = [(116, 216), (228, 310), (256, 446), (148, 318)]
    d.polygon(sc(cheek), fill=CREAM)
    d.polygon(sc(mirror(cheek)), fill=CREAM_SH)
    d.line(sc([cheek[0], cheek[3], cheek[2]]), fill=ORANGE_LT, width=14 * S, joint='curve')
    d.line(sc(mirror([cheek[0], cheek[3], cheek[2]])), fill=ORANGE, width=14 * S, joint='curve')
    # Eyes and nose
    for cx in (196, 316):
        d.polygon(sc([(cx - 22, 274), (cx, 260), (cx + 22, 274), (cx, 286)]), fill=INK)
    d.ellipse(sc([(236, 414), (276, 446)]), fill=INK)
    return im.resize((size, size), Image.LANCZOS)


def text_w(d, txt, font):
    b = d.textbbox((0, 0), txt, font=font)
    return b[2] - b[0]


def horizontal(bg, fg, h=400):
    mark = fox(int(h * 0.7))
    tmp = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    f1 = ImageFont.truetype(BALOO, int(h * 0.34))
    f2 = ImageFont.truetype(BALOO, int(h * 0.34))
    w1 = text_w(tmp, 'Quiet ', f1)
    w2 = text_w(tmp, 'Fox', f2)
    pad = int(h * 0.18)
    w = pad + mark.width + int(h * 0.08) + w1 + w2 + pad
    im = Image.new('RGBA', (w, h), bg)
    im.paste(mark, (pad, (h - mark.height) // 2), mark)
    d = ImageDraw.Draw(im)
    x = pad + mark.width + int(h * 0.08)
    d.text((x, h // 2 + int(h * 0.04)), 'Quiet ', font=f1, fill=fg, anchor='lm')
    d.text((x + w1, h // 2 + int(h * 0.04)), 'Fox', font=f2, fill=ORANGE, anchor='lm')
    return im


def stacked(bg, fg, size=1024):
    im = Image.new('RGBA', (size, size), bg)
    mark = fox(int(size * 0.5))
    im.paste(mark, ((size - mark.width) // 2, int(size * 0.14)), mark)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(BALOO, int(size * 0.13))
    tw = text_w(d, 'Quiet Fox', f)
    x = (size - tw) // 2
    y = int(size * 0.76)
    d.text((x, y), 'Quiet', font=f, fill=fg, anchor='ls')
    d.text((x + text_w(d, 'Quiet ', f), y), 'Fox', font=f, fill=ORANGE, anchor='ls')
    return im


def play_icon():
    """512x512 developer icon for Play Console."""
    im = Image.new('RGBA', (512, 512), ORANGE)
    d = ImageDraw.Draw(im)
    d.ellipse([56, 56, 456, 456], fill=CREAM)
    m = fox(330)
    im.paste(m, (91, 84), m)
    return im.convert('RGB')


def header():
    """4096x2304 developer page header."""
    w, h = 4096, 2304
    im = Image.new('RGB', (w, h), NAVY)
    glow = Image.new('L', (w, h), 0)
    ImageDraw.Draw(glow).ellipse([w // 2 - 1400, h // 2 - 1100, w // 2 + 1400, h // 2 + 1100], fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(320))
    im.paste(Image.new('RGB', (w, h), (40, 62, 100)), (0, 0), glow)
    # Scattered faceted shards for texture
    d = ImageDraw.Draw(im)
    shards = [(380, 360, 1), (3620, 420, 0), (520, 1880, 0), (3500, 1820, 1), (1100, 1100, 1), (3000, 1150, 0)]
    for x, y, lit in shards:
        col = (30, 46, 76) if lit else (24, 38, 64)
        d.polygon([(x, y - 140), (x + 120, y + 70), (x - 120, y + 70)], fill=col)
    lock = horizontal((0, 0, 0, 0), CREAM, h=620)
    im.paste(lock, ((w - lock.width) // 2, (h - lock.height) // 2 - 80), lock)
    f = ImageFont.truetype(BALOO_SB, 120)
    d.text((w // 2, h // 2 + 330), 'Cozy puzzle games', font=f, fill=(150, 172, 200), anchor='mm')
    return im


if __name__ == '__main__':
    fox(1024).save(f'{OUT}/quiet-fox-mark.png')
    horizontal(CREAM, INK).save(f'{OUT}/quiet-fox-logo-light.png')
    horizontal(NAVY, CREAM).save(f'{OUT}/quiet-fox-logo-dark.png')
    horizontal((0, 0, 0, 0), INK).save(f'{OUT}/quiet-fox-logo-transparent.png')
    stacked(CREAM, INK).save(f'{OUT}/quiet-fox-logo-square.png')
    play_icon().save(f'{OUT}/quiet-fox-play-icon-512.png')
    header().save(f'{OUT}/quiet-fox-play-header-4096x2304.png')

    # Preview board
    board = Image.new('RGB', (1600, 1300), (236, 238, 244))
    def put(img, x, y, w):
        img = img.convert('RGBA')
        r = w / img.width
        img = img.resize((w, int(img.height * r)), Image.LANCZOS)
        board.paste(img, (x, y), img)
        return img.height
    put(stacked(CREAM, INK), 40, 40, 480)
    put(play_icon(), 560, 40, 240)
    put(fox(512), 560, 300, 220)
    put(horizontal(CREAM, INK), 840, 60, 720)
    put(horizontal(NAVY, CREAM), 840, 300, 720)
    put(header(), 40, 560, 1520)
    board.save(f'{OUT}/preview.png')
    print('ok')
