"""Draws the key symbols and the light between the keys.

    python keys.py <out folder>

Reads keys.json (measured from the official photo). Writes keys.webp and keys-glow.webp.
White means light; the colour comes from the RGB patterns on the website.
"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
KEYS = json.load(open(os.path.join(HERE, "keys.json"), encoding="utf-8"))
X0, X1, Z0, Z1 = -17.0, 17.0, 4.5, 17.0       # AREA in laptop3d.src.js
WIDE, SS = 2048, 4
K = WIDE * SS / (X1 - X0)
SIZE = (WIDE * SS, round((Z1 - Z0) * K / SS / 4) * 4 * SS)
HOT = "WASD"

# wide letters made of straight strokes, in a 10 x 10 box, y downwards
O_ = "0,1 1,0 9,0 10,1 10,9 9,10 1,10 0,9 0,1"
G = {
    "A": "0,10 4.4,0 5.6,0 10,10|2,7.2 8,7.2", "B": "0,0 8.6,0 9.6,1 9.6,4 8.6,5 0,5|8.6,5 10,6 10,9 9,10 0,10 0,0", "C": "10,0 1,0 0,1 0,9 1,10 10,10",
    "D": "0,0 8,0 10,2 10,8 8,10 0,10 0,0", "E": "10,0 0,0 0,10 10,10|0,5 9,5", "F": "10,0 0,0 0,10|0,5 8.6,5", "G": "10,0 1,0 0,1 0,9 1,10 10,10 10,5 6,5",
    "H": "0,0 0,10|10,0 10,10|0,5 10,5", "I": "5,0 5,10", "J": "10,0 10,9 9,10 1,10 0,9 0,7", "K": "0,0 0,10|10,0 4,5 10,10|0,5 4,5", "L": "0,0 0,10 10,10",
    "M": "0,10 0,0 5,6 10,0 10,10", "N": "0,10 0,0 10,10 10,0", "O": O_, "P": "0,10 0,0 9,0 10,1 10,5.4 9,6.4 0,6.4", "Q": O_ + "|6.5,7 10.4,11",
    "R": "0,10 0,0 9,0 10,1 10,5 9,6 0,6|5.6,6 10,10", "S": "10,0 1,0 0,1 0,4 1,5 9,5 10,6 10,9 9,10 0,10", "T": "0,0 10,0|5,0 5,10", "U": "0,0 0,9 1,10 9,10 10,9 10,0",
    "V": "0,0 5,10 10,0", "W": "0,0 2.6,10 5,1.5 7.4,10 10,0", "X": "0,0 10,10|10,0 0,10", "Y": "0,0 5,5.4 10,0|5,5.4 5,10", "Z": "0,0 10,0 0,10 10,10",
    "0": O_, "1": "2.6,0 6,0 6,10", "2": "0,0 9,0 10,1 10,4 9,5 1,5 0,6 0,10 10,10", "3": "0,0 9,0 10,1 10,9 9,10 0,10|2,5 10,5", "4": "7.4,10 7.4,0 5.6,0 0,7 10,7",
    "5": "10,0 0,0 0,4.6 9,4.6 10,5.6 10,9 9,10 0,10", "6": "9.4,0 1,0 0,1 0,9 1,10 9,10 10,9 10,5.4 9,4.4 0,4.4", "7": "0,0 10,0 10,1.4 4,10", "8": O_ + "|0,5 10,5",
    "9": "0.6,10 9,10 10,9 10,1 9,0 1,0 0,1 0,4.6 1,5.6 10,5.6",
    "`": "4,2 6,5", "~": "2,5 4,3.6 6,5 8,3.6", "!": "5,0 5,6.4|5,9.4 5,10", "@": "8,7.4 3,7.4 3,2.6 8,2.6 8,7.4 10,7.4 10,0 0,0 0,10 10,10", "#": "3,0 2,10|8,0 7,10|0,3 10,3|0,7 10,7",
    "$": "10,1.4 0,1.4 0,5 10,5 10,8.6 0,8.6|5,0 5,10", "%": "9,0 1,10|0,0 3,0 3,3 0,3 0,0|7,7 10,7 10,10 7,10 7,7", "^": "2,6 5,1 8,6", "&": "10,10 2,2 3,0 6,0 7,2 1,6 1,9 2,10 6,10 10,5",
    "*": "5,1 5,9|1.5,3 8.5,7|8.5,3 1.5,7", "(": "6.4,0 4,2 4,8 6.4,10", ")": "3.6,0 6,2 6,8 3.6,10", "-": "2.6,5 7.4,5", "_": "1.6,5 8.4,5", "=": "1.6,3.4 8.4,3.4|1.6,6.6 8.4,6.6",
    "+": "1.5,5 8.5,5|5,1.5 5,8.5", "[": "6.6,0 3.6,0 3.6,10 6.6,10", "]": "3.4,0 6.4,0 6.4,10 3.4,10", "{": "6.6,0 4.6,1 4.6,4 3,5 4.6,6 4.6,9 6.6,10", "}": "3.4,0 5.4,1 5.4,4 7,5 5.4,6 5.4,9 3.4,10",
    "\\": "2.6,0 7.4,10", "|": "", "/": "7.4,0 2.6,10", ";": "5,2 5,2.6|5.2,7 4.4,10", ":": "5,2 5,2.6|5,7.4 5,8", "'": "5.4,2 4.6,5", "\"": "3.6,2 3.6,4.6|6.4,2 6.4,4.6",
    ",": "5.4,7 4.6,10", "<": "7.4,1 2.6,5 7.4,9", ".": "5,8 5,8.6", ">": "2.6,1 7.4,5 2.6,9", "?": "0,0 9,0 10,1 10,4 9,5 5,5 5,7|5,9.4 5,10", " ": "",
}
G["|"] = "5,0 5,10"

caps = Image.new("L", SIZE, 0)
draw = ImageDraw.Draw(caps)
px = lambda x: (x - X0) * K
pz = lambda z: (z - Z0) * K


def stroke(pts, w, v=255):
    p = [(px(x), pz(z)) for x, z in pts]
    w = w * K
    for a, b in zip(p, p[1:]): draw.line((a, b), fill=v, width=round(w))
    for a in p: draw.ellipse((a[0] - w / 2, a[1] - w / 2, a[0] + w / 2, a[1] + w / 2), fill=v)


def glyph(c, x, z, w, h, t, v=255):
    """One letter around its middle (x, z), in centimetres."""
    for part in G[c].split("|"):
        if part: stroke([(x + (float(a) - 5) / 10 * (w - t), z + (float(b) - 5) / 10 * (h - t)) for a, b in (q.split(",") for q in part.split())], t, v)


def word(text, x, z, h=.155, step=.205, t=.034, v=225):
    n = len(text)
    for i, c in enumerate(text): glyph(c, x + (i - (n - 1) / 2) * step, z, step * .74, h, t, v)


def poly(x, z, pts, v=255): draw.polygon([(px(x + a), pz(z + b)) for a, b in pts], fill=v)
def arc(x, z, r, a0, a1, t=.032, v=255): stroke([(x + r * math.cos(math.radians(a0 + (a1 - a0) * i / 24)), z + r * math.sin(math.radians(a0 + (a1 - a0) * i / 24))) for i in range(25)], t, v)


def speaker(x, z, waves, cut=False):
    stroke([(x - .17, z - .05), (x - .10, z - .05), (x, z - .13), (x, z + .13), (x - .10, z + .05), (x - .17, z + .05), (x - .17, z - .05)], .028)
    for i in range(waves): arc(x + .02, z, .09 + .07 * i, -42, 42, .028)
    if cut: stroke([(x - .19, z - .15), (x + .13, z + .15)], .028)


def sun(x, z, r, rays, half=False):
    arc(x, z, r, 180 if half else 0, 360, .028)
    for i in range(rays):
        g = math.radians((180 + 180 * i / (rays - 1)) if half else 360 * i / rays)
        stroke([(x + (r + .05) * math.cos(g), z + (r + .05) * math.sin(g)), (x + (r + .085) * math.cos(g), z + (r + .085) * math.sin(g))], .026)
    if half: stroke([(x - .2, z + .06), (x + .2, z + .06)], .028)


def lock(x, z):
    stroke([(x - .06, z - .02), (x + .06, z - .02), (x + .06, z + .08), (x - .06, z + .08), (x - .06, z - .02)], .024, 200)
    stroke([(x - .035, z - .03), (x - .035, z - .09), (x + .035, z - .09), (x + .035, z - .03)], .02, 200)


def icon(n, x, z):
    if n == "F1": speaker(x, z, 0, True)
    elif n in ("F2", "F3"): sun(x, z + .03, .055 if n == "F2" else .075, 5, True)
    elif n == "F5":
        for a in range(0, 360, 90): arc(x + .085 * math.cos(math.radians(a)), z + .085 * math.sin(math.radians(a)), .075, a + 150, a + 330, .03)
    elif n == "F6":
        for a in range(4):
            c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]
            stroke([(x + p * c - q * s, z + p * s + q * c) for p, q in ((-.15, -.06), (-.15, -.15), (-.06, -.15))], .028)
        stroke([(x - .03, z + .05), (x + .05, z + .05)], .026)
    elif n == "F7": sun(x, z, .075, 8)
    elif n == "F8": sun(x, z, .095, 8)
    elif n == "F9":
        stroke([(x - .16, z - .05), (x + .05, z - .05), (x + .05, z + .14), (x - .16, z + .14), (x - .16, z - .05)], .028)
        stroke([(x - .08, z - .13), (x + .14, z - .13), (x + .14, z + .06)], .028)
    elif n == "F10":
        stroke([(x - .17, z - .11), (x + .17, z - .11), (x + .17, z + .12), (x - .17, z + .12), (x - .17, z - .11)], .028); stroke([(x - .16, z - .10), (x + .16, z + .11)], .028)
    elif n == "F11":
        stroke([(x + .16 * math.cos(g), z + .16 * math.sin(g)) for g in [math.radians(20 + 230 * i / 24) for i in range(25)]] + [(x + .06 + .13 * math.cos(g), z - .05 + .13 * math.sin(g)) for g in [math.radians(236 - 190 * i / 16) for i in range(17)]], .028)
    elif n == "F12":
        stroke([(x - .12, z + .12), (x + .14, z - .14)], .05)                    # aeroplane
        poly(x, z, [(.06, -.08), (-.17, -.10), (-.13, -.04), (-.01, .0)]); poly(x, z, [(.08, -.06), (.10, .17), (.04, .13), (.0, .01)])
        poly(x, z, [(-.10, .08), (-.18, .06), (-.14, .12), (-.06, .18), (-.08, .10)])


def arrow(n, x, z, s=.17, t=.085):
    p = {"up": [(-1, .5), (0, -.5), (1, .5)], "down": [(-1, -.5), (0, .5), (1, -.5)], "left": [(.5, -1), (-.5, 0), (.5, 1)], "right": [(-.5, -1), (.5, 0), (-.5, 1)]}[n]
    for a, b in ((p[0], p[1]), (p[1], p[2])):     # two strokes that do not quite meet
        e = (b[0] * .86 + a[0] * .14, b[1] * .86 + a[1] * .14) if b == p[1] else b
        f = (a[0] * .86 + b[0] * .14, a[1] * .86 + b[1] * .14) if a == p[1] else a
        stroke([(x + f[0] * s * 1.25, z + f[1] * s * 1.25), (x + e[0] * s * 1.25, z + e[1] * s * 1.25)], t)


def small_arrow(n, x, z):
    p = {"up": [(-.06, .04), (0, -.05), (.06, .04)], "down": [(-.06, -.04), (0, .05), (.06, -.04)], "left": [(.04, -.06), (-.05, 0), (.04, .06)], "right": [(-.04, -.06), (.05, 0), (-.04, .06)]}[n]
    poly(x, z, p, 225)


def key(n, x0, z0, x1, z1):
    x, z, w = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0
    if n in HOT:                                   # see-through keys: the whole cap glows, darker at its rim
        for i in range(24):
            d = .02 + i * .012
            draw.rounded_rectangle((px(x0 + d), pz(z0 + d), px(x1 - d), pz(z1 - d)), radius=max(1, (.16 - d * .3) * K), fill=round(70 + 78 * (i / 23) ** .7))
        for a, b, c, d in ((-.36, -.34, -.36, -.12), (.36, -.34, .36, -.12), (-.36, .40, -.12, .40), (.36, .40, .12, .40), (-.36, .40, -.36, .2), (.36, .40, .36, .2)):
            stroke([(x + a, z + b), (x + c, z + d)], .035, 112)
        glyph(n, x, z - .03, .50, .37, .10); return
    if len(n) == 1 and n.isalpha(): glyph(n, x, z, .44, .345, .068); return
    if n[0] == "n" and len(n) > 1 and (n[1].isdigit() or n[1] in "./*-+"):     # number block
        sub = n[2:]
        if n[1].isdigit(): glyph(n[1], x, z - (.18 if sub else .0) - (0 if sub else .18), .40, .33, .064)
        elif n[1] == ".": glyph(".", x, z - .30, .3, .33, .064)
        else: glyph(n[1], x, z, .36, .33, .064)
        if sub in ("up", "down", "left", "right"): small_arrow(sub, x, z + .30)
        elif sub: word(sub, x, z + .27, .125, .165, .028)
        return
    if n == "nENTER": word("ENTER", x, z, .13, .165, .03); calc(x, z + 1.02); return
    if len(n) == 2 and not n[1].isalnum():     # two signs on one key
        a, b = n
        glyph(a, x + (.06 if w > 1.3 else .05), z - .02, .42 if a.isdigit() else .34, .33, .064)
        glyph(b, x - w / 2 + (.33 if w > 1.3 else .24), z - .42, .20, .19, .032, 225); return
    if n[0] == "F" and n[1:].isdigit():
        if n == "F4": word("AURA", x - .20, z, .155, .20, .034); word("F4", x + .50, z, .155, .20, .034); return
        icon(n, x - .36, z); word(n, x + (.37 if len(n) == 2 else .42), z, .155, .20, .034); return
    if n == "vol-": speaker(x, z, 1)
    elif n == "vol+": speaker(x - .05, z, 2)
    elif n == "mic":
        stroke([(x, z - .12), (x, z)], .10); arc(x, z, .11, 0, 180, .026); stroke([(x, z + .11), (x, z + .18)], .026); stroke([(x - .13, z - .16), (x + .13, z + .14)], .026)
    elif n == "armoury":
        hexa = [(.2 * math.cos(math.radians(30 + 60 * i)), .2 * math.sin(math.radians(30 + 60 * i))) for i in range(6)]
        poly(x, z, hexa); poly(x, z + .01, [(0, -.12), (.105, .06), (-.105, .06)], 0)
        for g in (90, 210, 330): stroke([(x + .12 * math.cos(math.radians(g)), z + .12 * math.sin(math.radians(g))), (x + .2 * math.cos(math.radians(g)), z + .2 * math.sin(math.radians(g)))], .03, 0)
    elif n == "back": stroke([(x - .55, z), (x + .58, z)], .03); poly(x - .58, z, [(0, 0), (.15, -.075), (.15, .075)])
    elif n == "CAPS": word(n, x, z); stroke([(x1 - .24, z), (x1 - .235, z)], .10)
    elif n == "space": stroke([(x - .82, z - .28), (x + .82, z - .28)], .035)
    elif n == "FN": word(n, x, z); word("FN", x - .39, z - .45, .105, .13, .022, 190); word("ESC", x + .02, z - .45, .105, .13, .022, 190); lock(x + .42, z - .45)
    elif n == "win":
        for a in (-.215, .015):
            for b in (-.215, .015): poly(x, z, [(a, b), (a + .2, b), (a + .2, b + .2), (a, b + .2)])
        lock(x - .42, z + .40)
    elif n == "copilot":
        stroke([(x - .10, z + .10), (x - .02, z - .13), (x + .09, z - .13)], .12, 235); stroke([(x - .08, z + .14), (x + .04, z + .14), (x + .12, z - .09)], .12, 235)
        stroke([(x - .01, z - .12), (x - .05, z + .12)], .02, 60); lock(x - .42, z + .40)
    elif n in ("up", "down", "left", "right"): arrow(n, x, z)
    else: word(n, x, z, .17, .225, .036)


def calc(x, z):
    stroke([(x - .12, z - .16), (x + .12, z - .16), (x + .12, z + .18), (x - .12, z + .18), (x - .12, z - .16)], .026, 215)
    stroke([(x - .05, z - .09), (x + .05, z - .09)], .03, 215)
    for a in (-.055, 0, .055):
        for b in (0, .055, .11): stroke([(x + a, z + b), (x + a + .002, z + b)], .028, 215)


for k in KEYS: key(*k)
out = sys.argv[1]
caps.resize((SIZE[0] // SS, SIZE[1] // SS), Image.LANCZOS).save(os.path.join(out, "keys.webp"), quality=86, method=6)

glow = Image.new("L", (WIDE // 2, SIZE[1] // SS // 2), 0)
g, s = ImageDraw.Draw(glow), WIDE / 2 / (X1 - X0)
for _, x0, z0, x1, z1 in KEYS: g.rectangle(((x0 - .06 - X0) * s, (z0 - .06 - Z0) * s, (x1 + .06 - X0) * s, (z1 + .06 - Z0) * s), fill=255)
glow.filter(ImageFilter.GaussianBlur(.1 * s)).save(os.path.join(out, "keys-glow.webp"), quality=70, method=6)
print(SIZE[0] // SS, SIZE[1] // SS, [os.path.getsize(os.path.join(out, f)) for f in ("keys.webp", "keys-glow.webp")])
