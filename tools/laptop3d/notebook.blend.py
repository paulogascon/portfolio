"""Builds the notebook body in Blender and exports it for the website.

    blender -b --factory-startup -P notebook.blend.py -- <out folder> [--fast]

Writes notebook.glb (geometry) and notebook-ao.png (soft contact shadows).
Units are centimetres. Sizes follow the published ones of a 16-inch notebook:
35.4 x 26.9 cm, 1.79 cm at the front and 2.57 cm at the back.

Coordinates in this file: x to the right, z from the back edge to the front,
h upwards from the keyboard deck. B() turns them into Blender's axes.
"""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, FAST = ARGS[0], "--fast" in ARGS

W, D = 35.4, 26.9
AXIS_Z, AXIS_H = 2.8, 0.46               # the lid ends in a half round, and turns around its middle
LID_R = 0.38
LID_Z1 = D - AXIS_Z
SCR_W, SCR_H = 34.46, 21.54
SCR_Z0 = 1.76
HW = W / 2
HINGE_W = 3.95
HINGE_X = HW - 1.65 - HINGE_W / 2

bpy.ops.wm.read_factory_settings(use_empty=True)
SCENE = bpy.context.scene
MATS = {}


def mat(name):
    if name not in MATS:
        MATS[name] = bpy.data.materials.new(name)
    return MATS[name]


def B(x, h, z): return Vector((x, -z, h))


def thick(z):
    """Height of the body, measured from the official side photo."""
    p = [(0, 1.64), (19.8, 1.50), (22.6, 1.40), (25.9, 1.17)]
    for (a, ha), (b, hb) in zip(p, p[1:]):
        if z <= b or b == p[-1][0]: return ha + (hb - ha) * (z - a) / (b - a)


def ridge(z): return -0.72 + 0.15 * z / D     # the sharp line around the body: upright above, slanted below


# ---------------------------------------------------------------- 2D outlines
def outline(points, steps=8):
    """points: (a, b, radius). Rounded polygon."""
    out, n = [], len(points)
    for i, p in enumerate(points):
        x, y = p[0], p[1]
        r = p[2] if len(p) > 2 else 0
        if not r:
            out.append((x, y)); continue
        a, b = points[i - 1], points[(i + 1) % n]
        va, vb = Vector((a[0] - x, a[1] - y)).normalized(), Vector((b[0] - x, b[1] - y)).normalized()
        half = va.angle(vb) / 2
        t = r / math.tan(half)
        c = Vector((x, y)) + (va + vb).normalized() * (r / math.sin(half))
        s, e = Vector((x, y)) + va * t - c, Vector((x, y)) + vb * t - c
        a0, a1 = math.atan2(s.y, s.x), math.atan2(e.y, e.x)
        d = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(steps + 1):
            g = a0 + d * k / steps
            out.append((c.x + r * math.cos(g), c.y + r * math.sin(g)))
    return out


def rrect(x0, y0, x1, y1, r, steps=6):
    r = min(r, (x1 - x0) / 2 - 1e-4, (y1 - y0) / 2 - 1e-4)
    return outline([(x0, y0, r), (x1, y0, r), (x1, y1, r), (x0, y1, r)], steps)


def area(p): return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))


def inset(p, d):
    n, s, out = len(p), (1 if area(p) > 0 else -1), []
    for i in range(n):
        a, q, b = p[i - 1], p[i], p[(i + 1) % n]
        e0, e1 = Vector((q[0] - a[0], q[1] - a[1])), Vector((b[0] - q[0], b[1] - q[1]))
        n0, n1 = Vector((-e0.y, e0.x)).normalized() * s, Vector((-e1.y, e1.x)).normalized() * s
        m = (n0 + n1).normalized()
        k = (d(q) if callable(d) else d) / max(0.5, m.dot(n0))
        out.append((q[0] + m.x * k, q[1] + m.y * k))
    return out


# ---------------------------------------------------------------- mesh helpers
def new_object(name, bm, material, smooth=40):
    if smooth is not None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in ([material] if isinstance(material, str) else material):
        me.materials.append(mat(m))
    ob = bpy.data.objects.new(name, me)
    SCENE.collection.objects.link(ob)
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return ob


def loft(bm, loops, close=(True, True), mi=0):
    """loops: lists of Vectors, equal length."""
    rings = [[bm.verts.new(v) for v in l] for l in loops]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])).material_index = mi
    if close[0]: bm.faces.new(rings[0]).material_index = mi
    if close[1]: bm.faces.new(rings[-1]).material_index = mi


def plan(p, h): return [B(x, h((x, z)) if callable(h) else h, z) for x, z in p]


def slab(bm, p, h0, h1, r=0.0, steps=3, mi=0, both=False):
    """Plate seen from above, from h0 up to h1, with a rounded top edge."""
    loops = []
    if both and r:
        loops += [plan(inset(p, r * (1 - math.sin(a))), h0 + r * (1 - math.cos(a))) for a in [k / steps * math.pi / 2 for k in range(steps + 1)]]
    else:
        loops.append(plan(p, h0))
    if r:
        loops += [plan(inset(p, r * (1 - math.cos(a))), h1 - r + r * math.sin(a)) for a in [k / steps * math.pi / 2 for k in range(steps + 1)]]
    else:
        loops.append(plan(p, h1))
    loft(bm, loops, mi=mi)


def side_frame(side, z):
    """Frame for things on the left (-1) or right (1) side: u along z, v up, depth inwards."""
    return lambda u, v, d: B(side * (HW - d), v, z + u)


def rear_frame(u, v, d): return B(u, v, d)


def prism(bm, p, frame, d0, d1, mi=0):
    loft(bm, [[frame(u, v, d0) for u, v in p], [frame(u, v, d1) for u, v in p]], mi=mi)


def tube(bm, outer, inner, frame, d0, d1, lip=0.0):
    """Hollow sleeve: the metal shell of a port."""
    loft(bm, [
        [frame(*q, d1) for q in outer], [frame(*q, d0 + lip) for q in outer],
        [frame(*q, d0) for q in inset(outer, lip)] if lip else [frame(*q, d0) for q in outer],
        [frame(*q, d0) for q in inner], [frame(*q, d1) for q in inner]
    ], close=(False, False))


def modify(ob, fn):
    fn(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    ob.modifiers.clear()
    ob.data = me
    return ob


def cut(ob, cutter, how="DIFFERENCE"):
    def go(o):
        m = o.modifiers.new("cut", "BOOLEAN")
        m.operation, m.object, m.solver = how, cutter, "EXACT"
        m.material_mode = "TRANSFER"
    modify(ob, go)
    bpy.data.objects.remove(cutter, do_unlink=True)


def soften(ob, width, segments=3, angle=32):
    """Round every hard edge, then keep the flat faces flat."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if v.co.y < -1.6], dist=0.002)     # merging at the vents would close them
    side = lambda e: any(abs(f.normal.x) > 0.8 or f.normal.y > 0.5 for f in e.link_faces)   # walls with ports and vents stay as they were cut
    edges = [e for e in bm.edges if not side(e)]
    verts = [v for v in bm.verts if not any(side(e) for e in v.link_edges)]
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.4), verts=verts, edges=edges, delimit={"MATERIAL"})
    bm.to_mesh(ob.data); bm.free()

    def go(o):
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method, m.angle_limit = width, segments, "ANGLE", math.radians(angle)
        m.use_clamp_overlap, m.miter_outer, m.loop_slide = True, "MITER_ARC", True
        o.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = False
    ob.data.shade_smooth()
    modify(ob, go)


# ================================================================ base
def boss(bm, side, z0, z1, top, bottom, taper, out):
    """Block that carries ports below the ridge."""
    f = side_frame(side, 0)
    rings = [[f(z0, top, d), f(z1, top, d), f(z1 - taper, bottom, d if d > 0 else d - out), f(z0 + taper, bottom, d if d > 0 else d - out)] for d in (-0.012, 1.3)]
    loft(bm, rings)


def build_shell():
    """Flat faces and straight cuts, as on the real one: big cut corner at the back right, small one at the back left."""
    N0, N1, S = -8.35, 4.78, 0.55             # finger notch in the front edge
    def front(x, z, rad): return [(x, 22.6), (x, z, rad), (N1 + S, z), (N1, z), (N0, z), (N0 - S, z), (-x, z, rad), (-x, 22.6)]
    top = outline([(-HW + .10, .49), (HW - 1.10, .49), (HW, 2.0)] + front(HW, D, .30) + [(-HW, .60)], 5)
    mid = outline([(-HW + .43, 0), (HW - 1.46, 0), (HW, 2.0)] + front(HW, D, .30) + [(-HW, .46)], 5)
    low = outline([(-HW + 1.56, .35), (HW - 1.98, .36), (HW - 1.19, 1.5)] + front(HW - 1.19, D - 1.0, .12) + [(-HW + 1.19, .82)], 5)
    notch = lambda p: p[1] > D - 0.01 and N0 - 0.1 < p[0] < N1 + 0.1
    bm = bmesh.new()
    loft(bm, [
        plan(inset(top, lambda p: 0.6 if notch(p) else 0.035), 0),
        plan(top, lambda p: -0.40 if notch(p) else -0.035),
        plan(mid, lambda p: ridge(p[1])),
        plan(low, lambda p: -thick(p[1]))])
    shell = new_object("shell", bm, ["shell", "cavity"], 0)
    for args in ((1, 3.84, 8.25, -.60, -1.02, .40, .03), (-1, 3.95, 5.98, -.60, -1.30, .20, .0)):
        bm = bmesh.new(); boss(bm, *args)
        cut(shell, new_object("boss", bm, ["shell", "cavity"], 0), "UNION")
    bm = bmesh.new(); bm.from_mesh(shell.data)
    for z in (3.75, 6.05, 8.4, 10.0, 11.65, 13.75, 15.2):     # one port per wall panel, so every opening is cut cleanly
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(0, 0, z), plane_no=(0, 1, 0))
    bm.to_mesh(shell.data); bm.free()

    c = bmesh.new()
    # touchpad opening, and the fine line between keyboard deck and palm rest
    slab(c, rrect(PAD[0], PAD[1], PAD[2], PAD[3], 0.12), -0.09, 0.2, mi=0)
    slab(c, rrect(-HW + .12, 17.47, HW - .12, 17.51, 0.0199, 2), -0.035, 0.2, mi=0)
    # exhaust: two rows of slanted openings
    for p in vents():
        prism(c, p, rear_frame, -0.5, 1.5, mi=1)
    # ports
    for side, z, y, p, *_ in PORTS:
        prism(c, p, port_frame(side, z, y), -0.5, 0.95, mi=1)
    cut(shell, new_object("cutter", c, ["shell", "cavity"], 0))
    soften(shell, 0.032, 2)

    # thin dark seam just below the ridge, where the bottom cover meets the body
    bm = bmesh.new()
    a, b = plan(mid, lambda p: ridge(p[1])), plan(low, lambda p: -thick(p[1]))
    rings = []
    for t in (.045, .085):
        q = [u.lerp(v, t) for u, v in zip(a, b)]
        flat = inset([(v.x, -v.y) for v in q], -.014)
        rings.append([B(x, v.z, z) for (x, z), v in zip(flat, q)])
    loft(bm, rings, close=(False, False))
    new_object("seam", bm, "black", 0)
    return shell


PAD = (-8.25, 17.8, 4.68, 26.3)


def vents():
    """Two rows of long slots with small triangles between them, like a steel truss."""
    out, n, x0, x1 = [], 7, -HW + 2.3, HW - 2.3
    (t0, b0), (t1, b1) = (-0.19, -0.55), (-0.88, -1.38)
    TRI, GAP, R = 0.27, 0.24, 0.035
    joints = [x0 + (x1 - x0) * i / n for i in range(1, n)]
    def slots(t, b, ends):
        for l, r_ in zip(ends, ends[1:]):
            out.append(outline([(l[2], t, R), (r_[0], t, R), (r_[1], b, R), (l[3], b, R)], 2))
    upper = [(x0, x0, x0, x0)]
    lower = [(x0 + .35, x0 + .35, x0 + .35, x0 + .05)]
    for i, c in enumerate(joints):
        up = i % 2 == 0                     # triangle points up or down
        top, bot = (0, TRI) if up else (TRI, 0)
        out.append(outline([(c - TRI, b0, .02), (c + TRI, b0, .02), (c, t0 - .03, .02)] if up else [(c - TRI, t0, .02), (c, b0 + .03, .02), (c + TRI, t0, .02)], 2))
        upper.append((c - top - GAP, c - bot - GAP, c + top + GAP, c + bot + GAP))
        if up:                              # below it: a wider foot
            out.append(outline([(c - .70, t1, R), (c + .70, t1, R), (c + .95, b1, R), (c - .95, b1, R)], 2))
            lower.append((c - .70 - GAP, c - .95 - GAP, c + .70 + GAP, c + .95 + GAP))
        else:
            out.append(outline([(c - TRI, b1, .02), (c + TRI, b1, .02), (c, t1 - .03, .02)], 2))
            lower.append((c - GAP, c - TRI - GAP, c + GAP, c + TRI + GAP))
    upper.append((x1, x1, x1, x1)); lower.append((x1 - .35, x1 - .05, x1, x1))
    slots(t0, b0, upper); slots(t1, b1, lower)
    return out


H0 = 0.0
def port_frame(side, z, y): return lambda u, v, d: side_frame(side, z)(u, v + y, d)
def oval(w, h, y=H0): return rrect(-w / 2, y - h / 2, w / 2, y + h / 2, h / 2, 8)
def slot(w, h, y=H0, r=0.05): return rrect(-w / 2, y - h / 2, w / 2, y + h / 2, r, 3)
def hdmi(w, h, y=H0): return outline([(-w / 2, y + h / 2, .04), (w / 2, y + h / 2, .04), (w / 2, y - .02, .04), (w / 2 - .22, y - h / 2, .04), (-w / 2 + .22, y - h / 2, .04), (-w / 2, y - .02, .04)], 3)
def round_(r, y=H0, n=28): return [(r * math.cos(i / n * 2 * math.pi), y + r * math.sin(i / n * 2 * math.pi)) for i in range(n)]


# side, distance from the back, height of the middle, opening, kind
LAN = [(-.585, -.33), (.585, -.33), (.585, .28), (.29, .28), (.29, .50), (-.29, .50), (-.29, .28), (-.585, .28)]
PORTS = [
    (-1, 2.95, -.36, slot(0.78, 0.44, 0, 0.06), "power"),
    (-1, 4.97, -.74, LAN, "lan"),
    (-1, 6.85, -.38, hdmi(1.46, 0.46), "hdmi"),
    (-1, 9.20, -.35, oval(0.94, 0.33), "c"),
    (-1, 10.75, -.35, oval(0.94, 0.33), "c"),
    (-1, 12.70, -.35, slot(1.30, 0.48), "a"),
    (-1, 14.40, -.34, round_(0.20), "jack"),
    (1, 4.82, -.56, slot(1.30, 0.48), "a"),
    (1, 7.22, -.56, slot(1.30, 0.48), "a"),
]


def build_ports():
    metal, dark, gold = bmesh.new(), bmesh.new(), bmesh.new()
    for side, z, y, p, kind in PORTS:
        f = port_frame(side, z, y)
        if kind in ("a", "c", "hdmi"):
            tube(dark, inset(p, 0.015), inset(p, 0.05), f, 0.07, 0.9, 0.012)
        if kind == "a":
            prism(dark, slot(1.02, 0.15, 0.08, 0.02), f, 0.16, 0.9)
            for k in range(4): prism(gold, slot(0.11, 0.02, -0.005, 0.004), lambda u, v, d, k=k: f(u - 0.39 + k * 0.26, v, d), 0.2, 0.7)
        elif kind == "c":
            prism(dark, oval(0.62, 0.10), f, 0.14, 0.9)
            for k in range(8): prism(gold, slot(0.035, 0.015, 0.056, 0.003), lambda u, v, d, k=k: f(u - 0.21 + k * 0.06, v, d), 0.17, 0.6)
        elif kind == "hdmi":
            prism(dark, slot(1.04, 0.11, 0.02, 0.03), f, 0.18, 0.9)
        elif kind == "lan":
            for k in range(8): prism(gold, slot(0.04, 0.16, -0.22, 0.005), lambda u, v, d, k=k: f(u - 0.35 + k * 0.1, v, d), 0.3, 0.8)
            prism(dark, slot(1.10, 0.05, -0.30, 0.01), f, 0.03, 0.75)      # drop-down jaw
        elif kind == "power":
            tube(dark, inset(p, 0.012), inset(p, 0.07), f, 0.05, 0.9, 0.012)
            prism(metal, slot(0.34, 0.09, 0, 0.03), f, 0.18, 0.9)
        elif kind == "jack":
            tube(dark, round_(0.195), round_(0.14), f, 0.02, 0.9, 0.015)
        if kind != "lan":                   # thin bright rim around every opening
            tube(metal, inset(p, 0.004), inset(p, 0.022), f, 0.028, 0.07, 0.006)
    new_object("port-metal", metal, "port")
    new_object("port-dark", dark, "tongue")
    new_object("port-gold", gold, "gold")


def lettering(text, size, place, name, material, depth=0.0):
    """Text turned into geometry. place(u, v, d) puts it on the body."""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude, cu.resolution_u = text, size, "CENTER", "CENTER", depth, 3
    tmp = bpy.data.objects.new("tmp", cu); SCENE.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new(); bm.from_mesh(me)
    for v in bm.verts: v.co = place(v.co.x, v.co.y, v.co.z)
    return new_object(name, bm, material, 0)


def build_base_details():
    # small printed labels beside the ports
    for i, (side, z, y, text) in enumerate(((-1, 8.02, -.36, "HDMI"), (-1, 9.97, -.35, "SS"), (-1, 11.53, -.35, "SS"), (-1, 13.78, -.35, "SS"), (1, 6.02, -.50, "SS"))):
        f = side_frame(side, z)
        lettering(text, 0.17, lambda u, v, d, f=f, side=side, y=y: f(-u * side, v + y, -0.018 if side > 0 else -0.004), f"label{i}", "ink")
    # touchpad, flush with the deck, with a softly rounded edge
    bm = bmesh.new()
    slab(bm, rrect(PAD[0] + 0.045, PAD[1] + 0.045, PAD[2] - 0.045, PAD[3] - 0.045, 0.26), -0.085, -0.012, 0.03, 3)
    new_object("pad", bm, "pad")

    # cooling fins behind the exhaust
    bm = bmesh.new()
    n = 96 if FAST else 168
    for i in range(n):
        x = -HW + 2.2 + (W - 4.4) * i / (n - 1)
        loft(bm, [[B(x + s * 0.028, h, d) for s, h in ((-1, -0.12), (1, -0.12), (1, -1.44), (-1, -1.44))] for d in (0.66, 1.2)], close=(True, False))
    new_object("fins", bm, "fin", 0)

    # underside, measured from the official photo (x and y in its pixels)
    P = lambda *q: [((960 - a) * .04475, (b - 143) * .0446) for a, b in q]
    bm = bmesh.new()
    def under(p, z, deep, cut_=.12, up=.25):
        h = -thick(z)
        loft(bm, [plan(inset(p, cut_), h - deep), plan(p, h - deep + cut_ * .8), plan(p, h + up)])
    under(P((604, 214), (640, 168), (674, 168), (606, 262)), 3, .40, .14)
    under(P((1316, 262), (1248, 168), (1282, 168), (1318, 214)), 3, .40, .14)
    for side in (-1, 1):                    # front feet slope down to the desk
        p = [((960 - a) * .04475 * side, (b - 143) * .0446) for a, b in ((596, 655), (631, 688), (596, 722))]
        loft(bm, [[B(x, -1.73, z) for x, z in inset(p, .13)], [B(x, -1.56, z) for x, z in p], [B(x, -1.0, z) for x, z in p]])
    h = -thick(25.2)                        # front lip
    loft(bm, [[B(x * 5.2, h - .50, z) for x, z in ((-1, 25.05), (1, 25.05), (1, 25.35), (-1, 25.35))], [B(x * 6.1, h - .10, z) for x, z in ((-1, 24.95), (1, 24.95), (1, 25.42), (-1, 25.42))], [B(x * 6.1, h + .2, z) for x, z in ((-1, 24.95), (1, 24.95), (1, 25.42), (-1, 25.42))]])
    for a, b in ((961, 366), (715, 366), (1203, 366), (634, 434), (844, 434)):
        under(P((a - 9, b - 4), (a + 9, b - 4), (a + 9, b + 4), (a - 9, b + 4)), 10, .22, .05)
    new_object("feet", bm, "rubber", 30)
    bm = bmesh.new()                        # raised cooling panel
    p = P((600, 262), (668, 168), (1250, 168), (1321, 262), (1321, 487), (1263, 568), (1098, 568), (1010, 447), (600, 447))
    loft(bm, [plan(inset(p, .16), -1.69), plan(p, -1.55), plan(p, -1.3)])
    new_object("panel", bm, "cover", 30)
    bm = bmesh.new()
    under(P((1023, 446), (1049, 446), (1036, 465)), 13.8, .30, .05)
    new_object("accent", bm, "accent", 30)
    # on the slanted side walls: speaker slits and screws
    bm = bmesh.new()
    def slope(side, z, t, off=.006):
        a, b, g = ridge(z), -thick(z), 1.19
        k = math.hypot(a - b, g)
        return B(side * (HW - g * t + off * (a - b) / k), a + (b - a) * t - off * g / k, z)
    for side in (-1, 1):
        for i in range(8):
            z = 21.9 - i * .40
            bm.faces.new([bm.verts.new(slope(side, z - u, t)) for u, t in ((0, .84), (.07, .84), (.85, .46), (.78, .46))])
        for z in (25.35, 12.35, 3.0 if side > 0 else 2.2):
            bm.faces.new([bm.verts.new(slope(side, z + .2 * math.cos(g), .5 + .14 * math.sin(g))) for g in [i / 20 * 2 * math.pi for i in range(20)]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.x * f.calc_center_median().x < 0: f.normal_flip()
    new_object("slits", bm, "black", None)

    # power button: six sides, wider at the bottom, in a narrow dark gap
    cx, cz = 15.89, 5.50
    hexa = lambda g, r: outline([(cx + x * .01106, cz + z * .011, r) for x, z in ((-25, -58), (25, -58), (74, 10), (45, 57), (-45, 57), (-74, 10))] if not g else
                                [(x, z, r) for x, z in inset([(cx + x * .01106, cz + z * .011) for x, z in ((-25, -58), (25, -58), (74, 10), (45, 57), (-45, 57), (-74, 10))], g)], 4)
    bm = bmesh.new(); slab(bm, hexa(-.028, .11), -0.02, 0.006); new_object("power-gap", bm, "black", 0)
    bm = bmesh.new(); slab(bm, hexa(.02, .08), -0.02, 0.10, 0.035, 3); new_object("power", bm, "button")
    bm = bmesh.new()
    ring = [math.radians(-50 + 280 * i / 28) for i in range(29)]       # open at the top
    cz += .05
    arc = [(cx + .23 * math.cos(g), cz + .23 * math.sin(g)) for g in ring] + [(cx + .175 * math.cos(g), cz + .175 * math.sin(g)) for g in reversed(ring)]
    for q in (arc, [(cx - .028, cz - .28), (cx + .028, cz - .28), (cx + .028, cz - .03), (cx - .028, cz - .03)]):
        edges = [bm.verts.new(B(x, .102, z)) for x, z in q]
        edges = [bm.edges.new((edges[i - 1], edges[i])) for i in range(len(edges))]
        bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    new_object("power-sign", bm, "sign", None)

    # status lights on the ledge behind the lid
    bm = bmesh.new()
    for x, z, l, g in ((-.36, 1.02, .34, .5), (.36, 1.38, .34, .5), (.13, 1.04, .13, -.8), (-.13, 1.36, .13, -.8)):
        q = [(x + a * math.cos(g) - b * math.sin(g), z + a * math.sin(g) + b * math.cos(g)) for a, b in rrect(-l / 2, -.032, l / 2, .032, .031, 3)]
        slab(bm, q, -0.01, 0.008)
    new_object("leds", bm, "led")

    # hinge covers: upright at the front and back, round on top, as high as the lid
    bm = bmesh.new()
    rad = LID_R + .005
    prof = [(AXIS_Z - rad, -0.05)]
    for i in range(17):
        g = math.pi * (1 - i / 16)
        prof.append((AXIS_Z + rad * math.cos(g), AXIS_H + rad * math.sin(g)))
    prof.append((AXIS_Z + rad, -0.05))
    for s in (-1, 1):
        c, e = s * HINGE_X, HINGE_W / 2
        ring = lambda x, k: [B(x, AXIS_H + (h - AXIS_H) * k if h > 0 else h, AXIS_Z + (z - AXIS_Z) * k) for z, h in prof]
        loft(bm, [ring(c - e, .93), ring(c - e + .03, 1), ring(c + e - .03, 1), ring(c + e, .93)])
    new_object("hinge-covers", bm, "cover", 30)


# ================================================================ keyboard
KEYS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "keys.json"), encoding="utf-8"))    # name, x0, z0, x1, z1


def build_keys():
    skirt, top = bmesh.new(), bmesh.new()
    H, st = 0.2, 3 if FAST else 5
    for _, x0, z0, x1, z1 in KEYS:
        low = rrect(x0 - .01, z0 - .01, x1 + .01, z1 + .01, 0.17, st)
        up = rrect(x0 + .045, z0 + .03, x1 - .045, z1 - .075, 0.14, st)
        mid = [((a[0] * .35 + b[0] * .65), (a[1] * .35 + b[1] * .65)) for a, b in zip(low, up)]
        loft(skirt, [plan(low, -0.02), plan(low, 0.03), plan(mid, H * .62), plan(up, H - .045)], close=(False, False))
        # cap: rounded shoulder and a shallow dish, like a real key
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        rings = [plan(up, H - .045), plan(inset(up, .010), H - .018), plan(inset(up, .030), H - .003), plan(inset(up, .058), H)]
        small = [((p[0] - cx) * .62 + cx, (p[1] - cz) * .62 + cz) for p in up]
        rings.append(plan(small, H - .014))
        loft(top, rings, close=(False, True))
    new_object("key-skirts", skirt, "keySide", 60)
    new_object("key-caps", top, "keyTop", 60)


# ================================================================ lid (lying closed, hinge axis at the origin)
def lid_top(z): return LID_R - .23 * max(0, z) / LID_Z1      # the lid is thinner at the front


def build_lid():
    L = lambda p, h: [B(x, h, z) for x, z in p]
    hw, y0 = HW - 0.12, -LID_R
    # the outline seen from the side: half round at the hinge, straight cuts at the front
    side = [(LID_R * math.cos(g), LID_R * math.sin(g)) for g in [-math.pi / 2 - math.pi * i / 16 for i in range(17)]]
    f = LID_Z1
    side += [(f - .10, lid_top(f)), (f, lid_top(f) - .09), (f, y0 + .16), (f - .13, y0)]
    R, sections = .26, []                    # corner radius seen from above
    for off in (0, .03, .06, .10, .16, .26):
        dz = R - math.sqrt(max(0, R * R - (R - off) ** 2))
        q = inset(side, lambda p: max(0, .10 - off) * (1.5 if p[1] < 0 else .9)) if off < .10 else side
        sections.append((hw - off, [(z - (dz if z > f - .5 else 0), h) for z, h in q]))
    bm = bmesh.new()
    loft(bm, [[B(-x, h, z) for z, h in q] for x, q in sections] + [[B(x, h, z) for z, h in q] for x, q in reversed(sections)])
    lid = new_object("lid", bm, ["lid", "bezel", "lidEdge", "black"], 0)
    c = bmesh.new()
    for s in (-1, 1):       # open slot around the hinges: you can see through it
        slab(c, rrect(s * HINGE_X - HINGE_W / 2 - .05, -1, s * HINGE_X + HINGE_W / 2 + .05, .60, .05, 2), y0 - .5, LID_R + .5, mi=1)
    slab(c, rrect(-SCR_W / 2 - .03, SCR_Z0 - .03, SCR_W / 2 + .03, SCR_Z0 + SCR_H + .03, .08, 4), y0 - .4, y0 + .045, mi=1)
    cut(lid, new_object("cutter", c, ["lid", "bezel", "lidEdge"], 0))
    for p in lid.data.polygons:      # screen side is black plastic, the rim is bare metal
        n, h = p.normal, p.center.z
        if p.material_index == 0:
            if n.z < -.5: p.material_index = 1
            elif n.z < .9 and (p.center.y < -.05 or abs(n.x) > .3): p.material_index = 2
        elif abs(n.y) > .9 and abs(p.center.y + .6) < .02: p.material_index = 3      # the front of the hinge slots, always in shadow
    soften(lid, 0.02, 2)

    bm = bmesh.new()                 # rubber bumpers and the camera bar
    def bump(x, z, w, d, up, r):
        p = rrect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, d / 2 - .002, 5)
        loft(bm, [L(p, y0 + .02), L(p, y0 - up + r), L(inset(p, r * .3), y0 - up + r * .3), L(inset(p, r), y0 - up)], close=(False, True))
    for x in (-4.42, 4.42): bump(x, .24, 2.5, .22, .04, .03)
    for x in (-11.5, 11.5): bump(x, LID_Z1 - .24, 2.5, .17, .055, .03)
    bump(0, LID_Z1 - .42, 4.2, .5, .022, .015)
    new_object("bumpers", bm, "rubber").data.name = "bumpers"
    bm = bmesh.new()
    for x, r in ((0, .13), (.78, .05), (-.6, .05)):
        ring = lambda q, h: [B(x + q * math.cos(i / 24 * 2 * math.pi), h, LID_Z1 - .42 + q * math.sin(i / 24 * 2 * math.pi)) for i in range(24)]
        loft(bm, [ring(r, y0), ring(r, y0 - .03), ring(r * .8, y0 - .034), ring(r * .6, y0 - .028)], close=(False, True))
    new_object("lens", bm, "lens")

    build_logo(L, y0)
    return [o for o in SCENE.objects if o.name in ("lid", "bumpers", "lens", "logo", "owner", "bezel-name")]


def raised(bm, p, put, h, r):
    """Flat shape with a sharp chamfer, so its edges catch the light."""
    loft(bm, [put(p, -0.02), put(p, h - r), put(inset(p, r), h)], close=(False, True))


def badge(name, shapes, place, height, cut):
    """Raised metal lettering: dark face, diamond-cut bright edge. shapes: [outline, hole, ...] each."""
    bm = bmesh.new()
    for loops in shapes:
        top, bottom = [], []
        for i, p in enumerate(loops):
            small = inset(p, -cut if i else cut)        # holes grow, outlines shrink
            rings = [[bm.verts.new(place(x, y, h)) for x, y in q] for q, h in ((p, -.02), (p, height - cut), (small, height))]
            n = len(p)
            for r0, r1 in zip(rings, rings[1:]):
                for k in range(n): bm.faces.new((r0[k], r0[(k + 1) % n], r1[(k + 1) % n], r1[k])).material_index = 1
            edge = lambda r_: [bm.edges.get((r_[k], r_[(k + 1) % n])) for k in range(n)]
            bottom += edge(rings[0]); top += edge(rings[2])
        for edges, m in ((top, 0), (bottom, 1)):
            for f in bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True)["geom"]:
                if isinstance(f, bmesh.types.BMFace): f.material_index = m
    return new_object(name, bm, ["logo", "logoEdge"], 0)


def build_logo(L, y0):
    """Measured from the official photos: reads along the lid's short side, emblem first."""
    emblem = [
        [(82, 67), (245, 163), (245, 491), (82, 395)], [(284, 188), (446, 285), (446, 712), (284, 615)],
        [(490, 285), (652, 188), (652, 615), (490, 712)], [(692, 163), (854, 67), (854, 212), (692, 308)],
        [(692, 345), (854, 250), (854, 395), (692, 491)]]
    k = 1.95 / 772
    shapes = [[((x - 82) * k, (560 - y) * k) for x, y in p] for p in emblem]
    H, t, u = 1.22, 0.31, 2.32
    c = 0.10                                                                # clipped corners
    shapes.append([(u, H), (u, H - t), (u + .30, H - t), (u + .30, 0), (u + .30 + t, 0), (u + .30 + t, H - t), (u + .91, H - t), (u + .91, H)])
    u += 1.07
    shapes.append([(u, H), (u, c * 1.6), (u + c * 1.6, 0), (u + .93 - c * 1.6, 0), (u + .93, c * 1.6), (u + .93, H), (u + .93 - t, H), (u + .93 - t, t), (u + t, t), (u + t, H)])
    u += 1.09
    shapes.append([(u, 0), (u, H), (u + .86, H), (u + .86, H - t * .92), (u + t, H - t * .92), (u + t, .76 - t * .5), (u + .74, .76 - t * .5), (u + .74, .42 - t * .28), (u + t, .42 - t * .28), (u + t, 0)])
    length = u + .86
    badge("logo", [[p] for p in shapes], lambda a, b, h: B(-HW + 1.15 + b, lid_top(LID_Z1 - 1.75 - length + a) + h, LID_Z1 - 1.75 - length + a), 0.065, 0.03)

    # the owner's name in the middle, in the same block letters as the logo. Upright when the lid is open.
    H, w, t, b, c = 2.1, 1.78, 0.52, 0.46, 0.27
    def box(x0, y0_, x1, y1_): return [(x0, y0_), (x1, y0_), (x1, y1_), (x0, y1_)]
    glyphs = [
        (w, [[(0, 0), (0, H), (w - c, H), (w, H - c), (w, .70 + c), (w - c, .70), (t, .70), (t, 0)], box(t, .70 + b, w - t, H - b)]),
        (w, [[(0, 0), (0, H - .46), (.46, H), (w - .46, H), (w, H - .46), (w, 0), (w - t, 0), (w - t, .46), (t, .46), (t, 0)], box(t, .46 + b, w - t, H - b)]),
        (w, [[(0, H), (0, c), (c, 0), (w - c, 0), (w, c), (w, H), (w - t, H), (w - t, b), (t, b), (t, H)]]),
        (w * .86, [[(0, 0), (0, H), (t, H), (t, b), (w * .86, b), (w * .86, 0)]]),
        (w, [[(c, 0), (w - c, 0), (w, c), (w, H - c), (w - c, H), (c, H), (0, H - c), (0, c)], box(t, b, w - t, H - b)])]
    gap = 0.72
    total = sum(g[0] for g in glyphs) + gap * (len(glyphs) - 1)
    u, parts = 0.0, []
    for wide, outlines in glyphs:
        parts.append([[(x + u, y) for x, y in o] for o in outlines]); u += wide + gap
    mid = (LID_Z1 - LID_R) / 2 - H / 2
    badge("owner", parts, lambda a, b, h: B(total / 2 - a, lid_top(mid + b) + h, mid + b), 0.11, 0.045)

    # small name in the middle of the lower screen frame
    w, hh, bar = 0.52, 0.40, 0.095
    letters, u = [], 0.0
    letters.append([(u, 0), (u + .36, hh), (u + .50, hh), (u + .14, 0)]); letters.append([(u + .42, 0), (u + .42, hh * .62), (u + .53, hh * .82), (u + .53, 0)])
    letters.append([(u + .24, .12), (u + .30, .12 + bar * .9), (u + .42, .12 + bar * .9), (u + .42, .12)]); u += .62
    def S_(u): return [
        [(u, hh), (u + w, hh), (u + w, hh - bar), (u + bar, hh - bar), (u + bar, hh / 2 + bar / 2), (u + w, hh / 2 + bar / 2), (u + w, 0), (u, 0), (u, bar), (u + w - bar, bar), (u + w - bar, hh / 2 - bar / 2), (u, hh / 2 - bar / 2)]]
    letters += S_(u); u += w + .09
    letters.append([(u, hh), (u, 0), (u + w, 0), (u + w, hh), (u + w - bar, hh), (u + w - bar, bar), (u + bar, bar), (u + bar, hh)]); u += w + .09
    letters += S_(u); u += w
    bm = bmesh.new()
    put = lambda p, h: L([((a - u / 2) * 1.25, .70 + b * 1.25) for a, b in p], y0 - h)
    for p in letters: raised(bm, p, put, 0.018, 0.008)
    new_object("bezel-name", bm, "name", 0)


# ================================================================ soft contact shadows for the deck
def bake(shell, hide):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = shell
    shell.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    size = 512 if FAST else 1536
    img = bpy.data.images.new("ao", size, size)
    for slot_ in shell.data.materials:
        slot_.use_nodes = True
        node = slot_.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = img
        slot_.node_tree.nodes.active = node
    SCENE.render.engine = "CYCLES"
    SCENE.cycles.samples = 24 if FAST else 512
    SCENE.world = bpy.data.worlds.new("w")
    SCENE.world.light_settings.distance = 1.6
    for o in hide: o.hide_render = True
    bpy.ops.object.bake(type="AO", margin=8)
    img.filepath_raw, img.file_format = os.path.join(OUT, "notebook-ao.png"), "PNG"
    img.save()


shell = build_shell()
build_ports()
build_base_details()
build_keys()
base = list(SCENE.objects)
lid = build_lid()
bake(shell, lid)
for group, obs in (("base", base), ("lidGroup", lid)):
    parent = bpy.data.objects.new(group, None)
    SCENE.collection.objects.link(parent)
    for o in obs: o.parent = parent
    if group == "lidGroup": parent.location = B(0, AXIS_H, AXIS_Z)
tris = 0
for o in SCENE.objects:
    if o.type == "MESH":
        o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
        print("PART", o.name, len(o.data.loop_triangles), [round(v, 2) for v in o.dimensions])
print("TRIS", tris)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "notebook-raw.glb"), export_format="GLB", export_yup=True,
                          export_apply=True, export_materials="EXPORT", export_animations=False)
