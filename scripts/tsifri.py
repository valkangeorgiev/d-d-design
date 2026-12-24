"""Ръкописни цифри за броячите: формите са от Bad Script, но еднакво високи, еднакво широки и на един ред.

В оригинала 0, 1 и 2 са ниски, 6 и 8 са високи, а 3, 4, 5, 7 и 9 висят под реда, затова при броене числото подскача.
Пускане: python scripts/tsifri.py   (иска fonttools и brotli)
"""
from math import hypot
from pathlib import Path
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parent.parent / 'public' / 'fonts'
HEIGHT = 700  # височина на всяка цифра
CELL = 540  # ширина на всяка цифра с въздуха около нея
INK = 470  # най-много толкова е широка самата цифра
LINE = 46  # дебелина на линията в оригинала
WEIGHT = 50  # и колко да е тук, еднакво за всички


def embolden(glyph, by):
    """Измества контура навън (или навътре при by < 0), за да се изравни линията на увеличените и смалените цифри."""
    points, start = list(glyph.coordinates), 0
    contours = []
    for end in glyph.endPtsOfContours:
        contours.append(points[start:end + 1])
        start = end + 1
    area = sum(a[0] * b[1] - b[0] * a[1] for c in contours for a, b in zip(c, c[1:] + c[:1]))
    side = 1 if area < 0 else -1
    moved = []
    for contour in contours:
        for i, (x, y) in enumerate(contour):
            before = next((q for k in range(1, len(contour)) if (q := contour[i - k]) != (x, y)), (x, y))
            after = next((q for k in range(1, len(contour)) if (q := contour[(i + k) % len(contour)]) != (x, y)), (x, y))
            ax, ay, bx, by_ = x - before[0], y - before[1], after[0] - x, after[1] - y
            la, lb = hypot(ax, ay) or 1, hypot(bx, by_) or 1
            nx, ny = -(ay / la + by_ / lb) * side, (ax / la + bx / lb) * side
            # При остър връх изместването расте, затова го ограничаваме
            scale = 2 * by / max(nx * nx + ny * ny, 1.6)
            moved.append((round(x + nx * scale), round(y + ny * scale)))
    for i, point in enumerate(moved):
        glyph.coordinates[i] = point


font = TTFont(FONTS / 'badscript.woff2')
options = Options()
options.layout_features = []
subsetter = Subsetter(options)
subsetter.populate(text='0123456789+%')
subsetter.subset(font)

glyphs, names = font.getGlyphSet(), font.getBestCmap()
made = {}
for digit in '0123456789':
    name = names[ord(digit)]
    box = BoundsPen(glyphs)
    glyphs[name].draw(box)
    left, bottom, right, top = box.bounds
    sy = HEIGHT / (top - bottom)
    # По ширина се мени по-малко, за да си остане почеркът
    sx = min(sy ** 0.5, INK / (right - left))
    pen = TTGlyphPen(None)
    x = (CELL - (right - left) * sx) / 2 - left * sx
    glyphs[name].draw(TransformPen(pen, (sx, 0, 0, sy, x, -bottom * sy)))
    made[name] = pen.glyph()
    embolden(made[name], (WEIGHT - LINE * (sx * sy) ** 0.5) * 0.42)
for name, glyph in made.items():
    font['glyf'][name] = glyph
    glyph.recalcBounds(font['glyf'])
    font['hmtx'][name] = (CELL, glyph.xMin)

for record in font['name'].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = 'DDTsifri' if record.nameID == 6 else 'DD Tsifri'
font.flavor = 'woff2'
out = FONTS / 'tsifri.woff2'
font.save(out)
print(out.name, out.stat().st_size, 'байта')
