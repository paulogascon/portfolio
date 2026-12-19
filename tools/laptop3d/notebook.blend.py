"""Builds the notebook body in Blender and exports it for the website.

    blender -b --factory-startup -P notebook.blend.py -- <out folder> [--fast]

Writes notebook.glb (geometry) and notebook-ao.png (soft contact shadows).
Units are centimetres. Sizes follow the published ones of a 16-inch notebook:
35.4 x 26.9 cm, 1.79 cm at the front and 2.57 cm at the back.

Coordinates in this file: x to the right, z from the back edge to the front,
h upwards from the keyboard deck. B() turns them into Blender's axes.
"""
import bpy, bmesh, sys, math, os
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, FAST = ARGS[0], "--fast" in ARGS

W, D = 35.4, 26.9
T_FRONT, T_REAR = 1.17, 1.72
LID_T = 0.58
AXIS_Z, AXIS_H = 2.3, 0.28
LID_Z0, LID_Z1 = 0.5, D - AXIS_Z
SCR_W, SCR_H = 34.46, 21.54
SCR_Z0 = LID_Z0 + 1.82
HW = W / 2
HINGE_W = 3.95
HINGE_X = HW - 1.6 - HINGE_W / 2

bpy.ops.wm.read_factory_settings(use_empty=True)
SCENE = bpy.context.scene
MATS = {}


def mat(name):
    if name not in MATS:
        MATS[name] = bpy.data.materials.new(name)
    return MATS[name]


def B(x, h, z): return Vector((x, -z, h))
def thick(z): return T_REAR + (T_FRONT - T_REAR) * z / D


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
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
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


def cut(ob, cutter):
    def go(o):
        m = o.modifiers.new("cut", "BOOLEAN")
        m.operation, m.object, m.solver = "DIFFERENCE", cutter, "EXACT"
        m.material_mode = "TRANSFER"
    modify(ob, go)
    bpy.data.objects.remove(cutter, do_unlink=True)


def soften(ob, width, segments=3, angle=32):
    """Round every hard edge, then keep the flat faces flat."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    side = lambda e: any(abs(f.normal.x) > 0.8 for f in e.link_faces)   # walls with ports stay as they were cut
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
def build_shell():
    N0, N1 = -8.0, 5.6                      # finger notch in the front edge
    pts = outline([
        (-HW + 1.5, 0, 0.5), (HW - 1.5, 0, 0.5), (HW, 2.1, 0.6), (HW, D, 0.95),
        (N1 + 0.9, D), (N1, D), (N0, D), (N0 - 0.9, D), (-HW, D, 0.95), (-HW, 2.1, 0.6)])
    notch = lambda p: p[1] > D - 0.01 and N0 - 0.1 < p[0] < N1 + 0.1
    back = lambda z: max(0.0, 1 - z / 2.1)  # the back edge is taller, for the exhaust
    edge = inset(pts, lambda p: 0.6 if notch(p) else 0.16)
    bm = bmesh.new()
    loft(bm, [
        plan(edge, 0),
        plan(pts, lambda p: -0.40 if notch(p) else -0.16),
        plan(pts, lambda p: -thick(p[1]) * (0.64 + 0.18 * back(p[1]))),
        plan(inset(pts, lambda p: 0.95 - 0.4 * back(p[1])), lambda p: -thick(p[1]))])
    for z in (3.85, 5.75, 8.05, 9.85, 11.7, 13.75, 15.2):     # one port per wall panel, so every opening is cut cleanly
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(0, 0, z), plane_no=(0, 1, 0))
    shell = new_object("shell", bm, ["shell", "cavity"], 0)

    c = bmesh.new()
    # touchpad opening, and the fine line between keyboard deck and palm rest
    slab(c, rrect(PAD[0], PAD[1], PAD[2], PAD[3], 0.3), -0.09, 0.2, mi=0)
    for x0, x1 in ((-HW + 0.45, HW - 0.45),):
        slab(c, rrect(x0, 15.83, x1, 15.87, 0.0199, 2), -0.035, 0.2, mi=0)
    # exhaust: two rows of slanted openings
    for p in vents():
        prism(c, p, rear_frame, -0.5, 1.5, mi=1)
    # ports
    for side, z, p, *_ in PORTS:
        prism(c, p, side_frame(side, z), -0.5, 0.95, mi=1)
    cut(shell, new_object("cutter", c, ["shell", "cavity"], 0))
    soften(shell, 0.045, 2 if FAST else 3)
    return shell


PAD = (-8.45, 16.1, 4.5, 25.72)


def vents():
    """Two rows of long slots with small triangles between them, like a steel truss."""
    out, n, x0, x1 = [], 7, -HW + 2.3, HW - 2.3
    (t0, b0), (t1, b1) = (-0.25, -0.68), (-0.87, -1.30)
    TRI, GAP, R = 0.30, 0.17, 0.035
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
            out.append(outline([(c - .5, t1, R), (c + .5, t1, R), (c + .8, b1, R), (c - .8, b1, R)], 2))
            lower.append((c - .5 - GAP, c - .8 - GAP, c + .5 + GAP, c + .8 + GAP))
        else:
            out.append(outline([(c - TRI, b1, .02), (c + TRI, b1, .02), (c, t1 - .03, .02)], 2))
            lower.append((c - GAP, c - TRI - GAP, c + GAP, c + TRI + GAP))
    upper.append((x1, x1, x1, x1)); lower.append((x1 - .35, x1 - .05, x1, x1))
    slots(t0, b0, upper); slots(t1, b1, lower)
    return out


H0 = -0.6
def oval(w, h, y=H0): return rrect(-w / 2, y - h / 2, w / 2, y + h / 2, h / 2, 8)
def slot(w, h, y=H0, r=0.05): return rrect(-w / 2, y - h / 2, w / 2, y + h / 2, r, 3)
def hdmi(w, h, y=H0): return outline([(-w / 2, y + h / 2, .04), (w / 2, y + h / 2, .04), (w / 2, y - .02, .04), (w / 2 - .22, y - h / 2, .04), (-w / 2 + .22, y - h / 2, .04), (-w / 2, y - .02, .04)], 3)
def round_(r, y=H0, n=28): return [(r * math.cos(i / n * 2 * math.pi), y + r * math.sin(i / n * 2 * math.pi)) for i in range(n)]


# side, distance from the back, opening, kind
PORTS = [
    (-1, 2.95, slot(0.74, 0.62, H0, 0.07), "power"),
    (-1, 4.75, slot(1.30, 0.80, -0.62), "lan"),
    (-1, 6.95, hdmi(1.56, 0.56), "hdmi"),
    (-1, 9.05, oval(0.94, 0.36), "c"),
    (-1, 10.65, oval(0.94, 0.36), "c"),
    (-1, 12.70, slot(1.42, 0.62), "a"),
    (-1, 14.40, round_(0.24), "jack"),
    (1, 4.20, slot(1.42, 0.62), "a"),
    (1, 6.50, slot(1.42, 0.62), "a"),
]


def build_ports():
    metal, dark, gold = bmesh.new(), bmesh.new(), bmesh.new()
    for side, z, p, kind in PORTS:
        f = side_frame(side, z)
        if kind in ("a", "c", "hdmi"):
            tube(metal, inset(p, 0.015), inset(p, 0.055), f, 0.07, 0.9, 0.012)
        if kind == "a":
            prism(dark, slot(1.06, 0.19, H0 + 0.1, 0.02), f, 0.16, 0.9)
            for k in range(4): prism(gold, slot(0.11, 0.02, H0 - 0.005, 0.004), lambda u, v, d, k=k: f(u - 0.39 + k * 0.26, v, d), 0.2, 0.7)
        elif kind == "c":
            prism(dark, oval(0.62, 0.11), f, 0.14, 0.9)
            for k in range(8): prism(gold, slot(0.035, 0.015, H0 + 0.062, 0.003), lambda u, v, d, k=k: f(u - 0.21 + k * 0.06, v, d), 0.17, 0.6)
        elif kind == "hdmi":
            prism(dark, slot(1.1, 0.13, H0 + 0.02, 0.03), f, 0.18, 0.9)
        elif kind == "lan":
            for k in range(8): prism(gold, slot(0.04, 0.2, -0.40, 0.005), lambda u, v, d, k=k: f(u - 0.35 + k * 0.1, v, d), 0.3, 0.8)
            prism(dark, slot(1.16, 0.05, -0.965, 0.01), f, 0.03, 0.75)      # drop-down jaw
            tube(metal, inset(slot(1.30, 0.80, -0.62), 0.02), inset(slot(1.30, 0.80, -0.62), 0.05), f, 0.16, 0.9, 0.01)
        elif kind == "power":
            q = slot(0.74, 0.62, H0, 0.07)
            tube(dark, inset(q, 0.012), inset(q, 0.085), f, 0.05, 0.9, 0.012)
            prism(metal, slot(0.10, 0.30, H0, 0.04), f, 0.18, 0.9)
        elif kind == "jack":
            tube(metal, round_(0.235), round_(0.175), f, 0.02, 0.9, 0.015)
        # thin bright rim around every opening
        rim = p if kind not in ("jack",) else round_(0.24)
        tube(metal, inset(rim, 0.004), inset(rim, 0.024), f, 0.028, 0.07, 0.006)
    # the network port has a frame that reaches below the body
    f, jaw = side_frame(-1, 4.75), bmesh.new()
    U_ = [(-.86, -.30), (-.66, -.30), (-.66, -1.04), (.66, -1.04), (.66, -.30), (.86, -.30), (.86, -1.10), (.72, -1.26), (-.72, -1.26), (-.86, -1.10)]
    prism(jaw, U_, f, -0.045, 0.3)
    new_object("lan-jaw", jaw, "cover", 0)
    soften(bpy.data.objects["lan-jaw"], 0.02, 2)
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
    for i, (side, z, text) in enumerate(((-1, 8.12, "HDMI"), (-1, 9.85, "SS"), (-1, 11.45, "SS"), (-1, 13.78, "SS"), (1, 5.35, "SS"), (1, 7.65, "SS"))):
        f = side_frame(side, z)
        lettering(text, 0.2, lambda u, v, d, f=f, side=side: f(-u * side, v + H0 + .02, -0.004), f"label{i}", "ink")
    # touchpad, flush with the deck, with a softly rounded edge
    bm = bmesh.new()
    slab(bm, rrect(PAD[0] + 0.045, PAD[1] + 0.045, PAD[2] - 0.045, PAD[3] - 0.045, 0.26), -0.085, -0.012, 0.03, 3)
    new_object("pad", bm, "pad")

    # cooling fins behind the exhaust
    bm = bmesh.new()
    n = 96 if FAST else 168
    for i in range(n):
        x = -HW + 2.2 + (W - 4.4) * i / (n - 1)
        loft(bm, [[B(x + s * 0.028, h, d) for s, h in ((-1, -0.2), (1, -0.2), (1, -1.36), (-1, -1.36))] for d in (0.26, 0.95)], close=(True, False))
    new_object("fins", bm, "fin", 0)

    # underside: rubber feet, screws and air intakes
    bm = bmesh.new()
    foot = lambda x0, z0, x1, z1: slab(bm, rrect(x0, z0, x1, z1, 0.3), -thick((z0 + z1) / 2) - 0.2, -thick((z0 + z1) / 2) + 0.1, 0.0)
    foot(-13.2, 2.7, 13.2, 3.5)
    for s in (-1, 1):                       # front feet slope down to the desk
        p = rrect(min(s * (HW - 1.3), s * (HW - 3.9)), D - 1.95, max(s * (HW - 1.3), s * (HW - 3.9)), D - 1.0, 0.25)
        t = -thick(D - 1.5)
        loft(bm, [plan(inset(p, 0.22), t - 0.3), plan(inset(p, 0.17), t - 0.3), plan(p, t + 0.06)])
    p = outline([(-5.4, D - 4.2, .3), (6.0, D - 4.2, .3), (5.2, D - 0.93, .1), (-4.6, D - 0.93, .1)])
    loft(bm, [plan(inset(p, 0.12), -thick(D) - 0.13), plan(p, -thick(D) - 0.03), plan(p, -thick(D) + 0.1)])
    new_object("feet", bm, "rubber")
    bm = bmesh.new()
    for r in range(11):
        for i in range(44):
            if 19 <= i <= 24: continue
            x, z = -14.6 + i * 0.68 + (r % 2) * 0.34, 5.2 + r * 0.62
            q = rrect(x - 0.22, z - 0.09, x + 0.22, z + 0.09, 0.085, 2)
            bm.faces.new([bm.verts.new(B(a, -thick(b) - 0.006, b)) for a, b in q])
    new_object("intakes", bm, "black", 0)

    # power button
    bm = bmesh.new()
    slab(bm, rrect(HW - 3.0, 3.95, HW - 1.2, 4.75, 0.39, 8), -0.02, 0.075, 0.035, 3)
    new_object("power", bm, "button")

    # status lights on the ledge behind the lid
    bm = bmesh.new()
    for x, z, l, g in ((-.27, .70, .24, .8), (.27, 1.06, .24, .8), (.10, .74, .09, -.8), (-.10, 1.02, .09, -.8)):
        q = [(x + a * math.cos(g) - b * math.sin(g), z + a * math.sin(g) + b * math.cos(g)) for a, b in rrect(-l / 2, -.025, l / 2, .025, .024, 3)]
        slab(bm, q, -0.01, 0.008)
    new_object("leds", bm, "led")

    # hinge barrels with stepped ends, and the thinner bar between them
    bm = bmesh.new()
    def barrel(x0, x1, r, dz=0.0, dh=0.0, n=32):
        prof = [(x0, r * 0.72), (x0, r - 0.06), (x0 + 0.06, r), (x1 - 0.06, r), (x1, r - 0.06), (x1, r * 0.72)]
        loft(bm, [[B(x, AXIS_H + dh + q * math.sin(i / n * 2 * math.pi), AXIS_Z + dz + q * math.cos(i / n * 2 * math.pi)) for i in range(n)] for x, q in prof])
    for s in (-1, 1):
        barrel(s * HINGE_X - HINGE_W / 2, s * HINGE_X + HINGE_W / 2, 0.47)
        barrel(s * HINGE_X - HINGE_W / 2 - 0.16, s * HINGE_X + HINGE_W / 2 + 0.16, 0.24)
    barrel(-HINGE_X + HINGE_W / 2 + 0.1, HINGE_X - HINGE_W / 2 - 0.1, 0.42)
    new_object("barrels", bm, "hinge")
    bm = bmesh.new()
    prof, rad = [(1.28, -0.05), (1.34, 0.02), (1.60, 0.16)], 0.53
    for i in range(15):
        g = math.radians(150 - i * 11.5)
        prof.append((AXIS_Z + rad * math.cos(g), AXIS_H + rad * math.sin(g)))
    prof += [(AXIS_Z + rad, -0.05)]
    for s in (-1, 1):
        c = s * HINGE_X
        mz, mh = 2.2, 0.1
        ring = lambda x, k: [B(x, mh + (h - mh) * k, mz + (z - mz) * k) for z, h in prof]
        e = HINGE_W / 2 - .02
        loft(bm, [ring(c - e, .90), ring(c - e + .03, .97), ring(c - e + .09, 1), ring(c + e - .09, 1), ring(c + e - .03, .97), ring(c + e, .90)])
    new_object("hinge-covers", bm, "cover", 40)


# ================================================================ keyboard
U, KX = 1.74, -HW + 1.06
ROWS = dict(hot=4.55, fn=6.12, num=7.72, q=9.46, a=11.2, z=12.94, sp=14.68)


def key_rects():
    """Same layout as keyLayout() in laptop3d.src.js: x0, z0, x1, z1, hot."""
    keys = []
    def add(row, x, w, hot=0, h=0.77, to=None): keys.append((x + .1, ROWS[row] - h, x + w - .1, ROWS[to or row] + h, hot))
    def line(row, x, widths, h=0.77, hot=()):
        for i, w in enumerate(widths):
            if w > 0: add(row, x, w * U, i in hot, h)
            x += abs(w) * U
    line("hot", KX + 2 * U, [1] * 4, 0.43)
    line("fn", KX, [1, -.55, 1, 1, 1, 1, -.36, 1, 1, 1, 1, -.36, 1, 1, 1, 1, .73], 0.5)
    line("num", KX, [1] * 13 + [2])
    line("q", KX, [1.5] + [1] * 12 + [1.5], hot=(2,))
    line("a", KX, [1.75] + [1] * 11 + [2.25], hot=(1, 2, 3))
    line("z", KX, [2.25] + [1] * 10 + [1.75, 1])
    line("sp", KX, [1.25, 1, 1, 1, 5.2, 1, 1, 1, -.55, 1, 1])
    nx = KX + 15 * U + 0.42
    p = (HW - 1.1 - nx) / 4
    for row, n, h in (("fn", 4, .5), ("num", 4, .77), ("q", 3, .77), ("a", 3, .77), ("z", 3, .77), ("sp", 3, .77)):
        for i in range(n): add(row, nx + i * p, p, 0, h)
    add("q", nx + 3 * p, p, to="a"); add("z", nx + 3 * p, p, to="sp")
    return keys


def build_keys():
    skirt, top = bmesh.new(), bmesh.new()
    H, st = 0.2, 3 if FAST else 5
    for x0, z0, x1, z1, hot in key_rects():
        low = rrect(x0 - .03, z0 - .03, x1 + .03, z1 + .03, 0.2, st)
        up = rrect(x0 + .035, z0 + .015, x1 - .035, z1 - .065, 0.17, st)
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
def build_lid():
    L = lambda p, h: [B(x, h, z) for x, z in p]
    hw, y0 = HW - 0.08, 0.05 - AXIS_H
    y1 = y0 + LID_T
    pts = rrect(-hw, LID_Z0, hw, LID_Z1, 0.75, 10)
    bm = bmesh.new()
    loft(bm, [L(inset(pts, .17), y1), L(inset(pts, .03), y1 - .10), L(pts, y1 - .17), L(pts, y0 + .10), L(inset(pts, .09), y0)])
    lid = new_object("lid", bm, ["lid", "bezel", "lidEdge"], 0)
    c = bmesh.new()
    for s in (-1, 1):       # room for the hinges
        slab(c, rrect(s * HINGE_X - HINGE_W / 2 - .06, LID_Z0 - 1, s * HINGE_X + HINGE_W / 2 + .06, LID_Z0 + .44, .05, 2), y0 - .5, y1 + .5, mi=2)
    slab(c, rrect(-SCR_W / 2 - .03, SCR_Z0 - .03, SCR_W / 2 + .03, SCR_Z0 + SCR_H + .03, .12, 4), y0 - .4, y0 + .045, mi=1)
    cut(lid, new_object("cutter", c, ["lid", "bezel", "lidEdge"], 0))
    for p in lid.data.polygons:      # screen side is black plastic, the rim is bare metal
        n, h = p.normal, p.center.z
        if p.material_index == 0:
            if n.z < -.7: p.material_index = 1
            elif n.z < .3: p.material_index = 2
    soften(lid, 0.035, 2 if FAST else 3)

    bm = bmesh.new()                 # rubber bumpers and the camera bar
    def bump(x, z, w, d, up, r):
        p = rrect(x - w / 2, z - d / 2, x + w / 2, z + d / 2, d / 2 - .002, 5)
        loft(bm, [L(p, y0 + .02), L(p, y0 - up + r), L(inset(p, r * .3), y0 - up + r * .3), L(inset(p, r), y0 - up)], close=(False, True))
    for x in (-4.9, 4.9): bump(x, LID_Z0 + .62, 2.5, .2, .055, .03)
    for x in (-11.5, 11.5): bump(x, LID_Z1 - .24, 2.5, .17, .055, .03)
    bump(0, LID_Z1 - .42, 4.2, .5, .022, .015)
    new_object("bumpers", bm, "rubber").data.name = "bumpers"
    bm = bmesh.new()
    for x, r in ((0, .13), (.78, .05), (-.6, .05)):
        ring = lambda q, h: [B(x + q * math.cos(i / 24 * 2 * math.pi), h, LID_Z1 - .42 + q * math.sin(i / 24 * 2 * math.pi)) for i in range(24)]
        loft(bm, [ring(r, y0), ring(r, y0 - .03), ring(r * .8, y0 - .034), ring(r * .6, y0 - .028)], close=(False, True))
    new_object("lens", bm, "lens")

    bm = bmesh.new(); st = bmesh.new()      # hinge arms and their bright strip
    for s in (-1, 1):
        a = rrect(s * HINGE_X - HINGE_W / 2, -.12, s * HINGE_X + HINGE_W / 2, LID_Z0 + .62, .1, 4)
        loft(bm, [L(inset(a, .03), y0 - .06), L(a, y0 - .03), L(a, y1 - .40), L(inset(a, .05), y1 - .34)])
        a = rrect(s * HINGE_X - HINGE_W / 2 + .04, LID_Z0 + .47, s * HINGE_X + HINGE_W / 2 - .04, LID_Z0 + .57, .045, 4)
        loft(st, [L(a, y0 - .04), L(a, y0 - .075), L(inset(a, .015), y0 - .085)], close=(False, True))
    new_object("hinge-arms", bm, "hinge")
    new_object("hinge-strips", st, "strip")
    build_logo(L, y0, y1)
    return [o for o in SCENE.objects if o.name in ("lid", "bumpers", "lens", "hinge-arms", "hinge-strips", "logo", "owner", "bezel-name")]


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


def build_logo(L, y0, y1):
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
    badge("logo", [[p] for p in shapes], lambda a, b, h: B(-HW + 1.15 + b, y1 + h, LID_Z1 - 1.75 - length + a), 0.065, 0.03)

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
    mid = (LID_Z0 + LID_Z1) / 2 - H / 2
    badge("owner", parts, lambda a, b, h: B(total / 2 - a, y1 + h, mid + b), 0.11, 0.045)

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
    put = lambda p, h: L([(a - u / 2, LID_Z0 + .78 + b) for a, b in p], y0 - h)
    for p in letters: raised(bm, p, put, 0.018, 0.008)
    new_object("bezel-name", bm, "ink", 0)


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
