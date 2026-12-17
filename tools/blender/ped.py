"""Procedural rigged + animated humans: 'ped' (male NPC), 'doctor' (player), 'ped_f' (female NPC).
Usage: blender -b --factory-startup --python-exit-code 1 -P ped.py -- ped|doctor|ped_f|all [nopreview]
Game coords: +Y up, faces +Z, .L = +X side, feet at y=0. Male 1.78 m, female 1.68 m.
All geometry is generated in game coords and converted with common.G at mesh creation.
Weights are analytic (per part), so every vertex has clean, smooth, <=4 influences.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C
from common import G, catmull

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['ped']
FPS = 30
PI = math.pi
RAD = math.radians


def GI(v):
    """blender -> game"""
    return Vector((v.x, v.z, -v.y))


def sm(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def lerp(a, b, t):
    return a + (b - a) * t


def spow(u, e):
    return math.copysign(abs(u) ** e, u)


def gauss(d2):
    return math.exp(-d2)


def gq(axis, deg):
    return Quaternion(G(*axis).normalized(), RAD(deg))


def ortho(v, ref):
    v = v - ref * v.dot(ref)
    return v.normalized()


# =================================================================== spec
def make_spec(kind):
    fem = kind == 'ped_f'
    k = 1.68 / 1.78 if fem else 1.0
    S = dict(kind=kind, fem=fem, k=k, doc=kind == 'doctor')
    S['shx'] = 0.158 if fem else 0.175
    S['lu'] = 0.268 if fem else 0.287
    S['lf'] = 0.238 if fem else 0.256
    S['lh'] = 0.086 if fem else 0.095
    S['hx'] = 0.088 if fem else 0.092
    S['hand_k'] = 0.89 if fem else 1.0
    S['hs'] = 0.95 if fem else 1.0          # head scale
    S['hc'] = Vector((0, 1.655 * k, 0.004))   # head centre (game)
    S['arm_k'] = 0.84 if fem else 1.0
    S['leg_k'] = 0.93 if fem else 1.0
    S['shoe_k'] = 0.90 if fem else 1.0
    if S['doc']:
        S['arm_k'] = 1.07
    return S


# torso tables: (y, X half width, Zf front, Zb back)
TORSO_M = [(0.835, 0.050, 0.040, -0.055), (0.860, 0.130, 0.078, -0.092), (0.900, 0.166, 0.090, -0.110),
           (0.950, 0.167, 0.096, -0.106), (1.000, 0.157, 0.098, -0.097), (1.060, 0.146, 0.099, -0.086),
           (1.130, 0.148, 0.103, -0.085), (1.200, 0.158, 0.109, -0.091), (1.270, 0.168, 0.116, -0.099),
           (1.330, 0.178, 0.121, -0.104), (1.385, 0.191, 0.114, -0.106), (1.430, 0.196, 0.094, -0.097),
           (1.462, 0.168, 0.074, -0.085), (1.490, 0.110, 0.058, -0.069), (1.518, 0.062, 0.047, -0.058)]
TORSO_F = [(0.790, 0.050, 0.040, -0.055), (0.815, 0.132, 0.076, -0.096), (0.850, 0.170, 0.088, -0.116),
           (0.895, 0.171, 0.092, -0.113), (0.945, 0.153, 0.090, -0.094), (1.000, 0.129, 0.086, -0.079),
           (1.050, 0.127, 0.086, -0.077), (1.110, 0.137, 0.092, -0.083), (1.170, 0.145, 0.097, -0.089),
           (1.220, 0.149, 0.100, -0.093), (1.270, 0.155, 0.100, -0.095), (1.315, 0.159, 0.093, -0.093),
           (1.352, 0.172, 0.080, -0.087), (1.385, 0.146, 0.062, -0.075), (1.413, 0.096, 0.050, -0.061),
           (1.432, 0.056, 0.043, -0.054)]


def col(T, i):
    return [(r[0], r[i]) for r in T]


# =================================================================== bones
FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky']


def make_bones(S):
    k = S['k']
    B = {}
    B['hips'] = ((0, 0.95 * k, 0), (0, 1.08 * k, 0), None)
    B['spine'] = ((0, 1.08 * k, 0), (0, 1.25 * k, 0), 'hips')
    B['chest'] = ((0, 1.25 * k, 0), (0, 1.46 * k, -0.01 * k), 'spine')
    B['neck'] = ((0, 1.46 * k, -0.01 * k), (0, 1.585 * k, 0), 'chest')
    B['head'] = ((0, 1.585 * k, 0), (0, 1.78 * k, 0), 'neck')
    HF = {}
    for s, sx in (('L', 1), ('R', -1)):
        d1 = Vector((sx * 0.707, -0.707, -0.035)).normalized()
        sh = Vector((sx * S['shx'], 1.435 * k, -0.015 * k))
        el = sh + d1 * S['lu']
        d2 = Vector((sx * 0.70, -0.70, 0.10)).normalized()
        wr = el + d2 * S['lf']
        hd = wr + d2 * S['lh']
        B['upperarm.' + s] = (tuple(sh), tuple(el), 'chest')
        B['forearm.' + s] = (tuple(el), tuple(wr), 'upperarm.' + s)
        B['hand.' + s] = (tuple(wr), tuple(hd), 'forearm.' + s)
        hx = S['hx']
        th = Vector((sx * hx, 0.93 * k, 0)); kn = Vector((sx * (hx + 0.008), 0.50 * k, 0.012 * k))
        an = Vector((sx * (hx + 0.008), 0.09 * k, -0.01 * k)); toe = Vector((sx * (hx + 0.013), 0.025 * k, 0.15 * k * S['shoe_k']))
        B['thigh.' + s] = (tuple(th), tuple(kn), 'hips')
        B['shin.' + s] = (tuple(kn), tuple(an), 'thigh.' + s)
        B['foot.' + s] = (tuple(an), tuple(toe), 'shin.' + s)
        # ---- hand frame (game coords): a along hand, t thumb side (front), n palm normal (palm side)
        a = d2.copy()
        t = ortho(Vector((0, 0, 1)), a)
        n = (a.cross(t) if sx > 0 else t.cross(a)).normalized()
        hk = S['hand_k']
        F = dict(a=a, t=t, n=n, w=wr.copy(), sx=sx, chains={})
        spec = {  # (s along a, t offset, n offset, lengths, spread, base radius)
            'index': (0.093, 0.030, -0.002, (0.041, 0.025, 0.020), 0.05, 0.0098),
            'middle': (0.096, 0.010, -0.003, (0.045, 0.028, 0.021), 0.0, 0.0102),
            'ring': (0.093, -0.010, -0.002, (0.042, 0.027, 0.020), -0.06, 0.0095),
            'pinky': (0.086, -0.0285, 0.0, (0.033, 0.021, 0.018), -0.14, 0.0083),
        }
        curl = (8, 12, 6)
        for f, (s0, t0, n0, L, spread, r0) in spec.items():
            P0 = wr + (a * s0 + t * t0 + n * n0) * hk
            d0 = (a + t * spread).normalized()
            nh = ortho(n, d0)
            pts = [P0]; dirs = []
            ang = 0.0
            for i in range(3):
                ang += RAD(curl[i])
                di = (d0 * math.cos(ang) + nh * math.sin(ang)).normalized()
                dirs.append(di)
                pts.append(pts[-1] + di * L[i] * hk)
            F['chains'][f] = dict(pts=pts, dirs=dirs, r=r0 * hk, bend=nh.copy())
        # thumb
        P0 = wr + (a * 0.020 + t * 0.022 + n * 0.007) * hk
        d0 = (a * 0.66 + t * 0.62 + n * 0.38).normalized()
        tb = ortho(n * 0.75 - t * 0.55, d0)
        pts = [P0]; dirs = []
        L = (0.040, 0.032, 0.026); ang = 0.0
        for i, c in enumerate((0, 12, 12)):
            ang += RAD(c)
            di = (d0 * math.cos(ang) + tb * math.sin(ang)).normalized()
            dirs.append(di)
            pts.append(pts[-1] + di * L[i] * hk)
        F['chains']['thumb'] = dict(pts=pts, dirs=dirs, r=0.0118 * hk, bend=tb.copy())
        for f, ch in F['chains'].items():
            par = 'hand.' + s
            for i in range(3):
                bn = 'f_%s.%02d.%s' % (f, i + 1, s)
                B[bn] = (tuple(ch['pts'][i]), tuple(ch['pts'][i + 1]), par)
                par = bn
        HF[s] = F
    return B, HF


# =================================================================== mesh builder
class MB:
    def __init__(s):
        s.V = []; s.W = []; s.F = []; s.FM = []; s.FIX = []

    def v(s, p, w):
        s.V.append(Vector(p)); s.W.append(dict(w)); return len(s.V) - 1

    def f(s, idx, m, fix=True):
        s.F.append(tuple(idx)); s.FM.append(m); s.FIX.append(fix)

    def grid(s, rings, wfn, mfn, closed=True, cap0=None, cap1=None, fix=True):
        n = len(rings[0]); base = len(s.V)
        for i, r in enumerate(rings):
            for j, p in enumerate(r):
                s.v(p, wfn(i, j))
        segs = n if closed else n - 1
        for i in range(len(rings) - 1):
            for j in range(segs):
                a = base + i * n + j; b = base + i * n + (j + 1) % n
                c = base + (i + 1) * n + (j + 1) % n; d = base + (i + 1) * n + j
                s.f((a, b, c, d), mfn(i, j), fix)
        for which, cap in ((0, cap0), (1, cap1)):
            if cap is None:
                continue
            ri = 0 if which == 0 else len(rings) - 1
            idx = [base + ri * n + j for j in range(n)]
            pt, w, m = cap
            pc = s.v(pt, w)
            for j in range(segs):
                a = idx[j]; b = idx[(j + 1) % n]
                s.f((b, a, pc) if which == 0 else (a, b, pc), m, fix)
        return base

    def build(s, name, slot_names, M):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(G(*p)) for p in s.V], [], s.F)
        for nm in slot_names:
            me.materials.append(M[nm])
        mi = {n: i for i, n in enumerate(slot_names)}
        for p, m in zip(me.polygons, s.FM):
            p.material_index = mi[m]
        bm = bmesh.new(); bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        fixf = [bm.faces[i] for i in range(len(bm.faces)) if s.FIX[i]]
        bmesh.ops.recalc_face_normals(bm, faces=fixf)
        bm.to_mesh(me); bm.free()
        me.validate(clean_customdata=False)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        groups = {}
        for i, w in enumerate(s.W):
            tot = sum(max(0, x) for x in w.values())
            items = sorted(((g, x) for g, x in w.items() if x > 1e-4), key=lambda t: -t[1])[:4]
            tot = sum(x for _, x in items) or 1.0
            for g, x in items:
                if g not in groups:
                    groups[g] = ob.vertex_groups.new(name=g)
                groups[g].add([i], x / tot, 'REPLACE')
        me.shade_smooth()
        try:
            me.set_sharp_from_angle(angle=RAD(62))
        except Exception:
            pass
        return ob


# =================================================================== weight helpers
def blend2(a, b, t):
    t = sm(t)
    return {a: 1 - t, b: t} if a != b else {a: 1.0}


def wadd(*ds):
    out = {}
    for sc, d in ds:
        for g, x in d.items():
            out[g] = out.get(g, 0) + sc * x
    return out


# =================================================================== torso
def torso_table(S):
    T = TORSO_F if S['fem'] else TORSO_M
    return T


def torso_point(S, y, th, extra=0.0):
    T = torso_table(S)
    X = catmull(col(T, 1), y); Zf = catmull(col(T, 2), y); Zb = catmull(col(T, 3), y)
    zm = 0.0
    p = 2.35
    sn, cs = math.sin(th), math.cos(th)
    x = X * spow(sn, 2 / p)
    z = zm + (Zf * spow(cs, 2 / p) if cs >= 0 else -Zb * spow(cs, 2 / p))
    # outward 2D normal
    nx, nz = x / max(X, 1e-3) ** 2, (z - zm) / max(Zf if cs >= 0 else -Zb, 1e-3) ** 2
    nl = math.hypot(nx, nz) or 1.0
    nx /= nl; nz /= nl
    d = extra + torso_bumps(S, x, y, z, cs)
    return Vector((x + nx * d, y, z + nz * d))


def torso_bumps(S, x, y, z, cs):
    k = S['k']; d = 0.0
    yy = y / k
    front = sm((cs - 0.05) / 0.35); back = sm((-cs - 0.05) / 0.35)
    ax = abs(x)
    if S['fem']:
        d += front * 0.034 * gauss(((ax - 0.066) / 0.046) ** 2 + ((yy - 1.292) / 0.046) ** 2)
        d += front * 0.010 * gauss((ax / 0.04) ** 2 + ((yy - 1.29) / 0.04) ** 2)
        d += back * 0.024 * gauss(((ax - 0.07) / 0.06) ** 2 + ((yy - 0.935) / 0.055) ** 2)
        d += back * 0.006 * gauss(((ax - 0.07) / 0.045) ** 2 + ((yy - 1.33) / 0.05) ** 2)
    else:
        d += front * 0.010 * gauss(((ax - 0.085) / 0.055) ** 2 + ((yy - 1.335) / 0.042) ** 2)
        d += front * 0.004 * gauss((ax / 0.08) ** 2 + ((yy - 1.10) / 0.06) ** 2)
        d += back * 0.009 * gauss(((ax - 0.08) / 0.05) ** 2 + ((yy - 1.33) / 0.06) ** 2)
        d += back * 0.017 * gauss(((ax - 0.075) / 0.06) ** 2 + ((yy - 0.89) / 0.055) ** 2)
    d -= back * 0.005 * gauss((x / 0.014) ** 2) * sm((yy - 1.02) / 0.06) * sm((1.44 - yy) / 0.06)
    d -= back * 0.005 * gauss((x / 0.012) ** 2) * sm((0.93 - yy) / 0.04)
    return d


V_TOP, V_BOT, V_W = 1.50, 1.215, 0.072     # doctor coat V opening


def VX(y):
    return V_W * sm((y - V_BOT) / (V_TOP - V_BOT)) ** 0.8 if y > V_BOT else 0.0


def torso(S, mb):
    T = torso_table(S); k = S['k']
    y0, y1 = T[0][0], T[-1][0]
    N = 24
    doc = S['doc']
    off = 0.009 if doc else 0.0
    hem = None if doc else (1.0 * k if not S['fem'] else 0.985)
    ys = []
    nr = 24
    for i in range(nr + 1):
        u = i / nr
        ys.append(y0 + (y1 - y0) * u)
    rings = []; tags = []
    for y in ys:
        if hem is not None and abs(y - hem) < 0.012:
            continue
        tags.append('s' if (hem is None or y > hem) else 'p')
        rings.append((y, 0.0))
    if hem is not None:
        # hem lip: inner pants ring then outer shirt ring
        idx = next(i for i, (y, _) in enumerate(rings) if y > hem)
        rings[idx:idx] = [(hem - 0.002, -0.001), (hem, 0.007)]
        tags[idx:idx] = ['p', 's']
    ths = [2 * PI * j / N for j in range(N)]
    pts = []
    for (y, ex), tg in zip(rings, tags):
        e = ex + (off if (tg == 's' or y > 0.99 * k) else 0.0)
        pts.append([torso_point(S, y, th, e) for th in ths])

    def wfn(i, j):
        p = pts[i][j]; y = p.y / k; ax = abs(p.x); sd = 'L' if p.x > 0 else 'R'
        if y < 1.0:
            w = {'hips': 1.0}
        elif y < 1.12:
            w = blend2('hips', 'spine', (y - 1.0) / 0.12)
        elif y < 1.22:
            w = {'spine': 1.0}
        elif y < 1.32:
            w = blend2('spine', 'chest', (y - 1.22) / 0.10)
        else:
            w = {'chest': 1.0}
        ua = 0.38 * sm((ax - 0.115 * S['shx'] / 0.175) / 0.06) * sm((y - 1.33) / 0.08)
        th = 0.40 * sm((0.95 - y) / 0.10) * sm((ax - 0.025) / 0.06)
        if y > 1.47:
            w = wadd((1.0, w), (0.35 * sm((y - 1.47) / 0.05), {'neck': 1.0}))
        if ua > 0:
            w = wadd((1 - ua, w), (ua, {'upperarm.' + sd: 1.0}))
        if th > 0:
            w = wadd((1 - th, w), (th, {'thigh.' + sd: 1.0}))
        return w

    def mfn(i, j):
        tg = tags[i + 1]
        p = (pts[i][j] + pts[i + 1][(j + 1) % N]) / 2
        if tg == 'p':
            return 'pants'
        if doc:
            if p.y < 0.995:
                return 'pants' if (p.z > 0.0 and abs(p.x) < 0.075) or p.y < 0.90 else 'coat'
            if p.z > 0.0 and abs(p.x) < VX(p.y):
                return 'shirt'
            return 'coat'
        return 'shirt'
    top = Vector((0, rings[-1][0] + 0.004, -0.005))
    bot = Vector((0, rings[0][0] - 0.01, -0.01))
    mb.grid(pts, wfn, mfn, cap0=(bot, {'hips': 1.0}, 'pants'), cap1=(top, {'chest': 0.6, 'neck': 0.4}, 'skin'))
    return pts


# =================================================================== limbs
def chain_at(J, s, blend=0.03):
    segs = [(J[i + 1] - J[i]) for i in range(len(J) - 1)]
    lens = [v.length for v in segs]; dirs = [v.normalized() for v in segs]
    cum = [0.0]
    for l in lens:
        cum.append(cum[-1] + l)
    if s <= 0:
        p = J[0] + dirs[0] * s; i = 0
    elif s >= cum[-1]:
        p = J[-1] + dirs[-1] * (s - cum[-1]); i = len(dirs) - 1
    else:
        i = max(k for k in range(len(dirs)) if cum[k] <= s)
        p = J[i] + dirs[i] * (s - cum[i])
    d = dirs[i]
    for kk in range(1, len(dirs)):
        jc = cum[kk]
        if abs(s - jc) < blend:
            t = sm((s - (jc - blend)) / (2 * blend))
            d = (dirs[kk - 1] * (1 - t) + dirs[kk] * t).normalized()
    return p, d, cum


def limb(mb, J, prof, front_ref, wfn_s, mat_of, n=14, bumps=None):
    rings = []; ss = []; tg = []
    for (s, w, dd, off, tag) in prof:
        p, d, cum = chain_at(J, s)
        f = ortho(front_ref, d)
        side = d.cross(f).normalized()
        r = []
        for j in range(n):
            ph = 2 * PI * j / n
            c, sn = math.cos(ph), math.sin(ph)
            q = p + f * off + side * (w * spow(c, 0.92)) + f * (dd * spow(sn, 0.92))
            if bumps:
                q = q + bumps(s, c, sn, side, f)
            r.append(q)
        rings.append(r); ss.append(s); tg.append(tag)
    p0, d0, _ = chain_at(J, prof[0][0] - 0.006)
    p1, d1, _ = chain_at(J, prof[-1][0] + 0.004)
    if prof[-1][0] < prof[-2][0]:
        p1, d1, _ = chain_at(J, prof[-1][0] - 0.004)
    mb.grid(rings, lambda i, j: wfn_s(ss[i]), lambda i, j: mat_of(tg[i + 1], tg[i]),
            cap0=(p0, wfn_s(ss[0]), mat_of(tg[0], tg[0])), cap1=(p1, wfn_s(ss[-1]), mat_of(tg[-1], tg[-1])))


def arm_profile(S):
    fem = S['fem']; doc = S['doc']
    lu, lf = S['lu'], S['lf']; L = lu + lf
    cuff = L - 0.050 * (0.94 if fem else 1.0)
    P = [(-0.050, 0.012, 0.012, 0, 'c'), (-0.042, 0.030, 0.032, 0, 'c'), (-0.022, 0.047, 0.049, 0, 'c'),
         (0.004, 0.056, 0.057, 0, 'c'), (0.040, 0.056, 0.056, 0, 'c'), (0.090, 0.051, 0.052, 0, 'c'),
         (0.150, 0.046, 0.053, 0.002, 'c'), (0.215, 0.044, 0.047, 0.0, 'c'), (lu - 0.012, 0.041, 0.043, 0, 'c'),
         (lu + 0.022, 0.042, 0.044, 0, 'c'), (lu + 0.062, 0.043, 0.047, 0, 'c'), (lu + 0.112, 0.038, 0.043, 0, 'c'),
         (cuff - 0.03, 0.033, 0.039, 0, 'c'), (cuff - 0.012, 0.032, 0.038, 0, 'u'), (cuff, 0.032, 0.038, 0, 'u'),
         (cuff, 0.0205, 0.027, 0, 's'), (cuff + 0.012, 0.0215, 0.0285, 0, 's'), (L - 0.012, 0.0205, 0.029, 0, 's'),
         (L + 0.004, 0.0180, 0.025, 0, 's'), (L + 0.014, 0.012, 0.017, 0, 's')]
    cl = 0.86 if fem else (1.07 if doc else 1.0)
    sk = 0.88 if fem else 1.0
    return [(s, w * (cl if t in 'cu' else sk), d * (cl if t in 'cu' else sk), o, t) for (s, w, d, o, t) in P]


def arms(S, mb, B):
    doc = S['doc']
    for s in 'LR':
        sh = Vector(B['upperarm.' + s][0]); el = Vector(B['forearm.' + s][0]); wr = Vector(B['hand.' + s][0])
        lu = (el - sh).length; lf = (wr - el).length
        prof = arm_profile(S)

        def wfn(x, s=s, lu=lu, lf=lf):
            if x < 0.035:
                w = blend2('chest', 'upperarm.' + s, (x + 0.035) / 0.07)
            elif x < lu - 0.03:
                w = {'upperarm.' + s: 1.0}
            elif x < lu + 0.03:
                w = blend2('upperarm.' + s, 'forearm.' + s, (x - (lu - 0.03)) / 0.06)
            elif x < lu + lf - 0.02:
                w = {'forearm.' + s: 1.0}
            else:
                w = blend2('forearm.' + s, 'hand.' + s, (x - (lu + lf - 0.02)) / 0.035)
            return w

        def mat_of(tag, prev):
            if tag == 's':
                return 'skin' if prev == 's' else ('neon' if doc else 'shirt')
            if tag == 'u':
                return 'neon' if doc else 'shirt'
            return 'coat' if doc else 'shirt'
        limb(mb, [sh, el, wr], prof, Vector((0, 0, 1)), wfn, mat_of, n=14)


def legs(S, mb, B):
    k = S['leg_k']
    for s in 'LR':
        hp = Vector(B['thigh.' + s][0]); kn = Vector(B['shin.' + s][0]); an = Vector(B['foot.' + s][0])
        lt = (kn - hp).length; ls = (an - kn).length
        hem = lt + ls - 0.022 * S['k']
        P = [(-0.082, 0.020, 0.020, 0.0), (-0.068, 0.060, 0.064, 0.0), (-0.038, 0.083, 0.089, 0.0),
             (0.020, 0.089, 0.093, 0.004), (0.100, 0.083, 0.087, 0.004), (0.200, 0.075, 0.078, 0.004),
             (0.300, 0.067, 0.068, 0.003), (lt - 0.05, 0.060, 0.060, 0.004), (lt, 0.058, 0.058, 0.008),
             (lt + 0.05, 0.057, 0.058, 0.0), (lt + 0.12, 0.059, 0.064, -0.008), (lt + 0.21, 0.055, 0.058, -0.006),
             (hem - 0.09, 0.051, 0.055, -0.002), (hem - 0.02, 0.053, 0.059, 0.004), (hem, 0.054, 0.061, 0.006),
             (hem, 0.041, 0.047, 0.006), (hem - 0.02, 0.036, 0.041, 0.0)]
        prof = []
        for (x, w, d, o) in P:
            sc = k
            if S['fem'] and x < 0.25:
                sc = 0.97
            if S['doc']:
                sc *= 1.04
            prof.append((x, w * sc, d * sc, o, 'p'))

        def wfn(x, s=s, lt=lt, ls=ls):
            if x < 0.06:
                w = blend2('hips', 'thigh.' + s, (x + 0.07) / 0.13)
            elif x < lt - 0.035:
                w = {'thigh.' + s: 1.0}
            elif x < lt + 0.035:
                w = blend2('thigh.' + s, 'shin.' + s, (x - (lt - 0.035)) / 0.07)
            else:
                w = {'shin.' + s: 1.0}
            return w
        limb(mb, [hp, kn, an], prof, Vector((0, 0, 1)), wfn, lambda t, p: 'pants', n=14)


# =================================================================== hands
def hands(S, mb, HF):
    hk = S['hand_k']
    for s, F in HF.items():
        a, t, n, W = F['a'], F['t'], F['n'], F['w']
        prof = [(-0.014, 0.046, 0.033, 0.0), (0.004, 0.056, 0.035, 0.001), (0.026, 0.070, 0.036, 0.002),
                (0.050, 0.080, 0.034, 0.002), (0.074, 0.085, 0.030, 0.0), (0.091, 0.084, 0.026, -0.001),
                (0.101, 0.074, 0.022, -0.002), (0.107, 0.052, 0.016, -0.002)]
        NP = 14
        rings = []; ss = []
        for (x, wd, th, nc) in prof:
            r = []
            for j in range(NP):
                ph = 2 * PI * j / NP
                c, sn = math.cos(ph), math.sin(ph)
                tt = wd / 2 * spow(c, 0.7); nn = th / 2 * spow(sn, 0.8) + nc
                # thenar / hypothenar bulges (palm side)
                if sn > 0:
                    nn += 0.007 * gauss(((x - 0.035) / 0.022) ** 2 + ((tt - 0.022) / 0.016) ** 2) * sn
                    nn += 0.004 * gauss(((x - 0.05) / 0.03) ** 2 + ((tt + 0.026) / 0.012) ** 2) * sn
                else:
                    nn -= 0.0015 * gauss(((x - 0.088) / 0.008) ** 2) * (0.5 + 0.5 * math.cos(tt / 0.02 * PI))
                r.append(W + (a * x + t * tt + n * nn) * hk)
            rings.append(r); ss.append(x)

        def wfn(i, j, s=s):
            x = ss[i]
            if x < 0.008:
                return blend2('forearm.' + s, 'hand.' + s, (x + 0.014) / 0.024)
            return {'hand.' + s: 1.0}
        mb.grid(rings, wfn, lambda i, j: 'skin', cap0=(W + a * (-0.02 * hk), {'forearm.' + s: 0.5, 'hand.' + s: 0.5}, 'skin'),
                cap1=(W + (a * 0.110 - n * 0.002) * hk, {'hand.' + s: 1.0}, 'skin'))
        # fingers
        for f, ch in F['chains'].items():
            finger(mb, s, f, ch, n, hk)


def finger(mb, s, f, ch, nref, hk):
    pts, dirs, r0 = ch['pts'], ch['dirs'], ch['r']
    L = [(pts[i + 1] - pts[i]).length for i in range(3)]
    cum = [0, L[0], L[0] + L[1], L[0] + L[1] + L[2]]
    tip = cum[3]
    thumb = f == 'thumb'
    base = -0.010 * hk if not thumb else -0.012 * hk
    us = [base, 0.0, 0.45 * L[0], cum[1], cum[1] + 0.5 * L[1], cum[2], cum[2] + 0.45 * L[2], tip - 0.0055 * hk, tip - 0.0018 * hk]
    rs = [0.95, 1.06, 0.97, 1.0, 0.9, 0.9, 0.86, 0.8, 0.52]
    if thumb:
        rs = [1.40, 1.25, 1.07, 1.0, 0.95, 0.9, 0.86, 0.8, 0.52]
    taper = lambda u: 1.0 - 0.22 * (u / tip)
    NF = 8
    rings = []

    def at(u):
        if u <= 0:
            return pts[0] + dirs[0] * u, dirs[0]
        for i in range(3):
            if u <= cum[i + 1] + 1e-9 or i == 2:
                p = pts[i] + dirs[i] * (u - cum[i])
                d = dirs[i]
                # blend dir at joints
                for jn in (1, 2):
                    if abs(u - cum[jn]) < 0.004:
                        d = (dirs[jn - 1] + dirs[jn]).normalized()
                return p, d
    for u, rr in zip(us, rs):
        p, d = at(u)
        up = ortho(-nref, d) if not thumb else ortho(-ch['bend'], d)
        side = d.cross(up).normalized()
        R = r0 * rr * taper(max(u, 0))
        ring = []
        for j in range(NF):
            ph = 2 * PI * j / NF
            c, sn = math.cos(ph), math.sin(ph)
            ring.append(p + side * (R * 1.08 * c) + up * (R * (0.86 if sn > 0 else 0.98) * sn))
        rings.append(ring)
    names = ['f_%s.%02d.%s' % (f, i + 1, s) for i in range(3)]

    def wfn(i, j):
        u = us[i]
        if u < 0:
            return {'hand.' + s: 0.55, names[0]: 0.45}
        if u < 0.003:
            return {'hand.' + s: 0.25, names[0]: 0.75}
        for jn in (1, 2):
            if abs(u - cum[jn]) < 0.002:
                return {names[jn - 1]: 0.5, names[jn]: 0.5}
        seg = 0 if u < cum[1] else (1 if u < cum[2] else 2)
        return {names[seg]: 1.0}
    p0, d0 = at(base - 0.004)
    pt, dt = at(tip)
    mb.grid(rings, wfn, lambda i, j: 'skin', cap0=(p0, wfn(0, 0), 'skin'), cap1=(pt, {names[2]: 1.0}, 'skin'))


# =================================================================== shoes
def shoes(S, mb, B):
    k = S['shoe_k'] * S['k']
    for s in 'LR':
        sx = 1 if s == 'L' else -1
        an = Vector(B['foot.' + s][0])
        L = 0.272 * k; zh = an.z - 0.074 * k
        NR = 14
        rings = []; us = []
        nst = 12
        for i in range(nst + 1):
            u = (1 - math.cos(PI * i / nst)) / 2
            us.append(u)
            z = zh + L * u
            w = catmull([(0, 0.028), (0.07, 0.039), (0.3, 0.042), (0.6, 0.049), (0.82, 0.046), (0.94, 0.036), (1.0, 0.018)], u) * k
            top = catmull([(0, 0.098), (0.10, 0.117), (0.28, 0.114), (0.45, 0.094), (0.62, 0.074), (0.8, 0.060), (0.93, 0.049), (1.0, 0.030)], u) * k
            bot = 0.012 * sm((u - 0.80) / 0.2) * k
            cx = an.x + sx * (0.006 * u - 0.002) * k
            ring = []
            for j in range(NR):
                ph = 2 * PI * j / NR - PI / 2
                c, sn = math.cos(ph), math.sin(ph)
                yc = (bot + top) / 2; H = (top - bot) / 2
                yy = yc + H * spow(sn, 0.35 if sn < 0 else 0.85)
                xw = w * spow(c, 0.6)
                if yy < bot + 0.024 * k:
                    xw *= 1.05
                ring.append(Vector((cx + xw, yy, z)))
            rings.append(ring)
        ff = 'foot.' + s; sh = 'shin.' + s

        def wfn(i, j):
            p = rings[i][j]
            wsh = 0.45 * sm((p.y - 0.075 * k) / 0.03) * sm((an.z + 0.03 - p.z) / 0.04)
            return {ff: 1 - wsh, sh: wsh}

        def mfn(i, j):
            p = (rings[i][j] + rings[i + 1][(j + 1) % NR]) / 2
            return 'sole' if p.y < 0.021 * k + 0.012 * sm((us[i] - 0.80) / 0.2) * k else 'shoes'
        mb.grid(rings, wfn, mfn, cap0=(Vector((an.x, 0.05 * k, zh - 0.004)), {ff: 1.0}, 'shoes'),
                cap1=(Vector((rings[-1][0].x, 0.03 * k, zh + L + 0.003)), {ff: 1.0}, 'shoes'))


# =================================================================== neck / collar
def neck(S, mb):
    k = S['k']; fem = S['fem']
    r = 0.047 if fem else 0.055
    ys = [1.46, 1.50, 1.54, 1.58, 1.625]
    rings = []
    N = 14
    for y in ys:
        yy = y * k
        rr = r * (1.0 + 0.10 * sm((1.52 - y) / 0.06))
        zc = -0.012 * k + 0.008 * sm((y - 1.47) / 0.12)
        rings.append([Vector((rr * math.sin(2 * PI * j / N), yy, zc + rr * 1.02 * math.cos(2 * PI * j / N))) for j in range(N)])

    def wfn(i, j):
        y = rings[i][j].y / k
        if y < 1.50:
            return blend2('chest', 'neck', (y - 1.44) / 0.06)
        if y > 1.57:
            return blend2('neck', 'head', (y - 1.57) / 0.05)
        return {'neck': 1.0}
    mb.grid(rings, wfn, lambda i, j: 'skin', cap0=(Vector((0, 1.45 * k, -0.01)), {'chest': 1.0}, 'skin'),
            cap1=(Vector((0, 1.635 * k, -0.004)), {'head': 1.0}, 'skin'))


def collar(S, mb):
    """shirt collar / coat collar band around the neck base (closed tube section)."""
    k = S['k']; fem = S['fem']; doc = S['doc']
    if fem:
        return
    r0 = 0.069 if not doc else 0.075
    N = 20
    prof = [(1.487, r0 + 0.005), (1.523, r0 - 0.004 + (0.007 if doc else 0)), (1.526, r0 - 0.012 + (0.005 if doc else 0)),
            (1.494, r0 - 0.009)]
    prof.append(prof[0])
    gap = RAD(42) if doc else 0.0
    rings = []
    for (y, r) in prof:
        ring = []
        for j in range(N):
            th = gap + (2 * PI - 2 * gap) * j / ((N - 1) if doc else N)
            ring.append(Vector((r * math.sin(th), y * k, -0.012 + r * math.cos(th))))
        rings.append(ring)
    m = 'coat' if doc else 'shirt'
    mb.grid(rings, lambda i, j: {'chest': 0.7, 'neck': 0.3}, lambda i, j: m, closed=not doc)


def _fix_last_orient(mb, nrings, N, closed, outward=True):
    """For non-closed ribbons built with grid(): flip the just-built faces if they point inward (on average)."""
    segs = N if closed else N - 1
    nf = (nrings - 1) * segs
    fs = list(range(len(mb.F) - nf, len(mb.F)))
    tot = 0.0
    for fi in fs:
        idx = mb.F[fi]
        p = [mb.V[i] for i in idx]
        nrm = (p[1] - p[0]).cross(p[2] - p[0])
        c = sum(p, Vector()) / len(p)
        radial = Vector((c.x, 0, c.z + 0.012))
        tot += nrm.dot(radial)
    if (tot < 0) == outward:
        for fi in fs:
            mb.F[fi] = tuple(reversed(mb.F[fi]))


# =================================================================== head
HX = [(-0.128, 0.017), (-0.120, 0.031), (-0.105, 0.044), (-0.088, 0.053), (-0.068, 0.0585), (-0.045, 0.0645),
      (-0.015, 0.0715), (0.015, 0.0765), (0.045, 0.077), (0.075, 0.072), (0.098, 0.062), (0.113, 0.046), (0.122, 0.028), (0.127, 0.010)]
HZF = [(-0.128, 0.052), (-0.120, 0.078), (-0.105, 0.087), (-0.088, 0.089), (-0.068, 0.093), (-0.045, 0.094),
       (-0.015, 0.092), (0.015, 0.091), (0.045, 0.092), (0.075, 0.084), (0.098, 0.066), (0.113, 0.044), (0.122, 0.022), (0.127, 0.006)]
HZB = [(-0.128, 0.020), (-0.120, 0.012), (-0.105, -0.004), (-0.088, -0.028), (-0.068, -0.055), (-0.045, -0.080),
       (-0.015, -0.098), (0.015, -0.108), (0.045, -0.109), (0.075, -0.099), (0.098, -0.083), (0.113, -0.061), (0.122, -0.036), (0.127, -0.012)]


def head_base(S, v, th):
    """v: head-local vertical (unscaled male units), th: angle from front (+ toward +X). returns (x, z, X, zm)"""
    vt = v if v > -0.058 else -0.058 + (v + 0.058) / 0.90
    X = catmull(HX, vt); Zf = catmull(HZF, vt); Zb = catmull(HZB, vt)
    if S['fem']:
        X *= 1.0 - 0.10 * sm((-v - 0.04) / 0.07)      # softer, narrower jaw
        Zf -= 0.004 * sm((-v - 0.08) / 0.04)
    zm = 0.45 * Zf + 0.55 * Zb
    sn, cs = math.sin(th), math.cos(th)
    p = 2.25 if cs > 0 else 2.15
    x = X * spow(sn, 2 / p)
    z = zm + ((Zf - zm) * spow(cs, 2 / p) if cs >= 0 else (zm - Zb) * spow(cs, 2 / p))
    return x, z, X, zm


def face_disp(S, x, v, front):
    """forward (z) displacement of facial features, in unscaled units."""
    fem = S['fem']
    ax = abs(x); d = 0.0
    # nose
    h = catmull([(0.034, 0.0), (0.022, 0.0040), (0.004, 0.0095), (-0.012, 0.0160), (-0.022, 0.0225), (-0.029, 0.0250),
                 (-0.035, 0.0175), (-0.040, 0.005), (-0.044, 0.0)], v) if -0.044 < v < 0.034 else 0.0
    sg = catmull([(0.034, 0.0056), (0.004, 0.0056), (-0.02, 0.0072), (-0.033, 0.0092), (-0.046, 0.0098)], v)
    nk = 0.86 if fem else 0.94
    d += h * nk * gauss((x / sg) ** 2)
    d += 0.0072 * nk * gauss(((ax - 0.0125) / 0.0058) ** 2 + ((v + 0.0320) / 0.0055) ** 2)   # alar wings
    # eye sockets + brow ridge + lid crease
    d -= 0.0110 * gauss(((ax - 0.0312) / 0.0175) ** 2 + ((v - 0.0115) / 0.0092) ** 2)
    d += 0.0016 * gauss(((ax - 0.031) / 0.012) ** 2 + ((v - 0.0215) / 0.0032) ** 2)
    d += (0.0022 if fem else 0.0045) * gauss(((ax - 0.030) / 0.022) ** 2 + ((v - 0.033) / 0.0075) ** 2)
    d += 0.0016 * gauss((x / 0.012) ** 2 + ((v - 0.026) / 0.008) ** 2)
    # cheekbones
    d += 0.0055 * gauss(((ax - 0.049) / 0.017) ** 2 + ((v + 0.006) / 0.014) ** 2)
    # mouth: upper lip, philtrum, mouth line, lower lip, sulcus, chin
    lk = 1.25 if fem else 1.0
    d += 0.0064 * lk * gauss((x / 0.0185) ** 2 + ((v + 0.0520) / 0.0058) ** 2)
    d -= 0.0012 * gauss((x / 0.0032) ** 2 + ((v + 0.0475) / 0.0050) ** 2)
    d -= 0.0042 * gauss((spow(x / 0.024, 1.0) ** 4) + ((v + 0.0585 - 0.0018 * (x / 0.021) ** 2) / 0.0026) ** 2)
    d += 0.0060 * lk * gauss((x / 0.0160) ** 2 + ((v + 0.0655) / 0.0058) ** 2)
    d -= 0.0028 * gauss((x / 0.02) ** 2 + ((v + 0.0775) / 0.0058) ** 2)
    d += (0.0045 if fem else 0.0062) * gauss((x / (0.015 if fem else 0.018)) ** 2 + ((v + 0.0985) / 0.011) ** 2)
    d -= 0.0018 * gauss(((ax - 0.0255) / 0.0045) ** 2 + ((v + 0.0585) / 0.004) ** 2)
    # temples
    d -= 0.003 * gauss(((ax - 0.066) / 0.012) ** 2 + ((v - 0.040) / 0.02) ** 2)
    return d * front


def _head_raw(S, v, th):
    x, z, X, zm = head_base(S, v, th)
    cs = math.cos(th)
    z += face_disp(S, x, v, sm((cs - 0.15) / 0.45))
    return Vector((x, v, z))


def head_point(S, v, th, extra=0.0):
    p = _head_raw(S, v, th)
    if extra:
        e = 0.002
        pv = _head_raw(S, min(v + e, 0.127), th) - _head_raw(S, max(v - e, -0.127), th)
        pt = _head_raw(S, v, th + e) - _head_raw(S, v, th - e)
        n = pt.cross(pv)
        if n.length < 1e-9 or v > 0.1235:
            n = Vector((0, 1, 0))
        n.normalize()
        if n.dot(p - Vector((0, -0.02, -0.01))) < 0:
            n = -n
        p = p + n * extra
    return S['hc'] + p * S['hs']


def th_warp(u):
    """u in [-1,1) -> angle, denser at the front"""
    return PI * (0.58 * u + 0.42 * u ** 3)


V_CHIN = -0.058 + (-0.128 + 0.058) * 0.90


def head_vs():
    vs = []
    v = V_CHIN + 0.004
    while v < 0.124:
        vs.append(v)
        if -0.09 < v < 0.045:
            dv = 0.0047
        elif -0.11 < v < 0.07:
            dv = 0.0075
        else:
            dv = 0.0115
        v += dv
    vs.append(0.1245)
    return vs


def head(S, mb):
    N = 32
    ths = [th_warp(-1 + 2 * j / N) for j in range(N)]
    vs = head_vs()
    rings = [[head_point(S, v, th) for th in ths] for v in vs]
    hs = S['hs']; hc = S['hc']
    mb.grid(rings, lambda i, j: {'head': 1.0}, lambda i, j: 'skin',
            cap0=(hc + Vector((0, V_CHIN - 0.0005, 0.034)) * hs, {'head': 1.0}, 'skin'),
            cap1=(hc + Vector((0, 0.1275, -0.006)) * hs, {'head': 1.0}, 'skin'))
    ears(S, mb)
    eyes(S, mb)
    brows_mouth(S, mb)


def find_th(S, x, v):
    lo, hi = (0.0, PI / 2) if x >= 0 else (-PI / 2, 0.0)
    for _ in range(40):
        mid = (lo + hi) / 2
        px, _, _, _ = head_base(S, v, mid)
        if (px < x) == (x >= 0):
            lo, hi = (mid, hi) if x >= 0 else (lo, mid)
        else:
            lo, hi = (lo, mid) if x >= 0 else (mid, hi)
    return (lo + hi) / 2


def head_surf(S, x, v):
    """surface point (game) and normal at unscaled face coords (x, v), front side"""
    th = find_th(S, x, v)
    p = head_point(S, v, th)
    e = 0.0015
    px = head_point(S, v, find_th(S, x + e, v)); pv = head_point(S, v + e, find_th(S, x, v + e))
    nrm = (px - p).cross(pv - p).normalized()
    if nrm.z < 0:
        nrm = -nrm
    return p, nrm


def ears(S, mb):
    hs = S['hs']; hc = S['hc']
    for sx in (1, -1):
        v0 = -0.008
        X = catmull(HX, v0)
        c = hc + Vector((sx * (X + 0.003), v0, -0.012)) * hs
        nu, nv = 10, 9
        rings = []
        for i in range(nv + 1):
            a = -PI / 2 + PI * i / nv
            ring = []
            for j in range(nu):
                b = 2 * PI * j / nu
                ly = math.sin(a) * 0.031
                lz = math.cos(a) * math.cos(b) * 0.019 - 0.002 * math.sin(a)
                lx = math.cos(a) * math.sin(b) * 0.0085
                # concha: push outer-face centre inward
                if lx > 0:
                    rr = (ly / 0.024) ** 2 + ((lz + 0.002) / 0.012) ** 2
                    lx -= 0.0105 * gauss(rr * 1.6) * math.cos(a)
                lx += 0.006   # flare from head
                # tilt back 14 deg and flare 18 deg (front edge closer to head)
                ty, tz = ly * math.cos(RAD(14)) + lz * math.sin(RAD(14)), -ly * math.sin(RAD(14)) + lz * math.cos(RAD(14))
                fl = RAD(18)
                tx, tz2 = lx * math.cos(fl) - tz * math.sin(fl) * 0.0, tz
                tx += -tz * math.sin(fl) * 0.6
                ring.append(c + Vector((sx * tx, ty, tz2)) * hs)
            rings.append(ring)
        mb.grid(rings, lambda i, j: {'head': 1.0}, lambda i, j: 'skin')


def uvsphere(mb, c, R, nu, nv, mat, w, fwd=Vector((0, 0, 1)), cap_deg=None, scale=(1, 1, 1)):
    """sphere (or cap around fwd within cap_deg) as grid with poles."""
    up = Vector((0, 1, 0)) if abs(fwd.y) < 0.9 else Vector((1, 0, 0))
    sd = fwd.cross(up).normalized(); up = sd.cross(fwd).normalized()
    a_max = PI if cap_deg is None else RAD(cap_deg)
    rings = []
    for i in range(1, nv + 1):
        a = a_max * i / nv
        ring = []
        for j in range(nu):
            b = 2 * PI * j / nu
            d = fwd * math.cos(a) + (sd * math.cos(b) * scale[0] + up * math.sin(b) * scale[1]) * math.sin(a)
            ring.append(c + d * R)
        rings.append(ring)
    pole0 = c + fwd * R
    if cap_deg is None:
        mb.grid(rings[:-1], lambda i, j: w, lambda i, j: mat, cap0=(pole0, w, mat), cap1=(c - fwd * R, w, mat))
    else:
        mb.grid(rings, lambda i, j: w, lambda i, j: mat, cap0=(pole0, w, mat))


def _orient_from(mb, nrings, nu, c, extra_faces=0):
    nf = (nrings - 1) * nu + nu
    fs = list(range(len(mb.F) - nf, len(mb.F)))
    tot = 0.0
    for fi in fs:
        p = [mb.V[i] for i in mb.F[fi]]
        nrm = (p[1] - p[0]).cross(p[2] - p[0])
        cc = sum(p, Vector()) / len(p)
        tot += nrm.dot(cc - c)
    if tot < 0:
        for fi in fs:
            mb.F[fi] = tuple(reversed(mb.F[fi]))


def eyes(S, mb):
    hs = S['hs']
    R = 0.0142 * hs
    for sx in (1, -1):
        ex, ev = sx * 0.0312, 0.0115
        th = find_th(S, ex, ev)
        p = head_point(S, ev, th)                   # socket floor (includes the socket)
        c = Vector((S['hc'].x + ex * hs, p.y, p.z + 0.0064 * hs - R))
        fwd = Vector((sx * 0.05, 0.0, 1.0)).normalized()
        uvsphere(mb, c, R, 14, 9, 'eyes', {'head': 1.0})
        uvsphere(mb, c, R * 1.008, 14, 3, 'iris', {'head': 1.0}, fwd=fwd, cap_deg=29)


def strip(mb, pts, nrms, widths, mat, off=0.0012, thick=0.0016, w={'head': 1.0}):
    """small solid ribbon (closed box section) along pts lying on a surface with normals."""
    n = len(pts)
    rings = []
    for i in range(n):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        nr = nrms[i]
        side = nr.cross(t).normalized()
        p = pts[i] + nr * off
        hw = widths[i] / 2
        rings.append([p + side * hw, p + side * hw + nr * thick, p - side * hw + nr * thick, p - side * hw])
    t0 = (pts[1] - pts[0]).normalized(); t1 = (pts[-1] - pts[-2]).normalized()
    c0 = sum(rings[0], Vector()) / 4 - t0 * 0.001; c1 = sum(rings[-1], Vector()) / 4 + t1 * 0.001
    mb.grid(rings, lambda i, j: w, lambda i, j: mat, cap0=(c0, w, mat), cap1=(c1, w, mat))


def brows_mouth(S, mb):
    fem = S['fem']; hs = S['hs']
    for sx in (1, -1):
        pts = []; nrm = []; wd = []
        K = 7
        for i in range(K):
            u = i / (K - 1)
            x = sx * (0.012 + 0.040 * u)
            v = 0.0285 + (0.0085 if fem else 0.0065) * math.sin(PI * min(1, u * 1.25)) - 0.004 * u * u + (0.0015 if fem else 0.0)
            p, n_ = head_surf(S, x, v)
            pts.append(p); nrm.append(n_)
            wd.append(((0.0050 if not fem else 0.0034) * (1 - 0.6 * u) + 0.0011) * (0.6 + 0.4 * math.sin(PI * min(1, 0.25 + u))) * hs)
        strip(mb, pts, nrm, wd, 'brows', off=0.0004, thick=0.0011 if not fem else 0.0008)
    # nostrils (small dark slits under the nose)
    for sx in (1, -1):
        pts = []; nrm = []; wd = []
        for i in range(4):
            u = i / 3
            x = sx * (0.0045 + 0.0055 * u)
            v = -0.0392 + 0.0012 * math.sin(PI * u)
            th = find_th(S, x, v)
            p = head_point(S, v, th)
            q = head_point(S, v - 0.0015, th)
            n_ = (p - q).normalized()
            pts.append(p - n_ * 0.0006); nrm.append(n_); wd.append(0.0022 * (0.6 + 0.4 * math.sin(PI * u)) * hs)
        strip(mb, pts, nrm, wd, 'iris', off=0.0, thick=0.0008)
    # mouth line
    pts = []; nrm = []; wd = []
    K = 9
    for i in range(K):
        u = -1 + 2 * i / (K - 1)
        x = 0.0240 * u
        v = -0.0585 + 0.0019 * u * u
        p, n_ = head_surf(S, x, v)
        pts.append(p - n_ * 0.0006); nrm.append(n_)
        wd.append((0.0026 * (1 - 0.55 * abs(u) ** 2)) * hs)
    strip(mb, pts, nrm, wd, 'iris' if not fem else 'lips', off=0.0, thick=0.0012)


# =================================================================== hair
def hair(S, mb):
    """Hair as a sculpted shell whose lower boundary follows the hairline exactly.
    Male: single outer surface whose edge dives under the scalp (bevelled hairline).
    Female: closed shell (outer + inner + rim) so the hanging bob has real thickness."""
    fem = S['fem']; hs = S['hs']; hc = S['hc']
    NC = 34 if fem else 36
    ths = [-PI + 2 * PI * (j + 0.5) / NC for j in range(NC)]
    vtop = 0.1235
    part_x = 0.030 if not fem else 0.026

    def vbot(th):
        a = math.degrees(th); aa = abs(a)
        if fem:
            # side part on +X: fringe sweeps over the -X side of the forehead
            front = catmull([(-60, 0.040), (-35, 0.036), (-12, 0.046), (0, 0.054), (20, 0.060), (40, 0.056), (60, 0.042)], max(-60, min(60, a)))
            if aa <= 56:
                return front
            side = catmull([(56, front), (62, 0.0), (68, -0.075), (76, -0.118), (100, -0.140), (140, -0.158), (180, -0.164)], aa)
            return side
        return catmull([(0, 0.066), (20, 0.064), (38, 0.054), (52, 0.044), (64, 0.037), (71, 0.028), (76, 0.004),
                        (80, -0.016), (85, -0.014), (89, 0.024), (110, 0.027), (121, 0.002), (132, -0.040),
                        (150, -0.066), (180, -0.076)], aa)

    def tfull(v, th):
        x, z, X, zm = head_base(S, min(max(v, -0.124), 0.124), th)
        cs = math.cos(th)
        top = sm((v - 0.03) / 0.07)
        if fem:
            t = 0.010 + 0.010 * top + 0.003 * sm((-cs - 0.2) / 0.6)
        else:
            sidef = 1 - 0.65 * sm((abs(math.sin(th)) - 0.45) / 0.45) * sm((0.10 - v) / 0.05)
            t = 0.0058 + 0.0108 * top * (0.62 + 0.38 * sm(cs + 0.3)) * sidef
            t += 0.0085 * top * sm((cs - 0.35) / 0.5) * sidef
            t += 0.002 * sm((-cs - 0.2) / 0.5) * sm((v + 0.03) / 0.06)
        dpart = x - part_x
        t -= 0.0068 * gauss((dpart / 0.0055) ** 2) * sm((v - 0.045) / 0.035) * sm((cs + 0.1) / 0.5)
        t += 0.0045 * sm(-dpart / 0.035) * top
        t += 0.0015 * math.cos(x / 0.0105 * PI + v * 35) * top
        t += 0.0010 * math.cos(th * 16 + v * 25) * (1 - top)
        return max(t, 0.002)

    def outer(v, th, vb):
        ramp = sm((v - vb) / 0.011)
        if not fem or v >= -0.010:
            vv = max(v, -0.124)
            t = tfull(vv, th)
            if not fem or vb > -0.0:
                t = t * ramp - 0.0025 * (1 - ramp)
            p = head_point(S, vv, th, extra=t + 0.001)
            if not fem:
                # front edge lifts into a soft quiff, slight forward sweep
                cs = math.cos(th)
                q = sm((cs - 0.55) / 0.35) * sm(1 - (v - vb) / 0.03) * ramp
                p = p + Vector((0.0025 * math.sin(th) - 0.002, 0.003, 0.003)) * q
            return p
        p0 = head_point(S, -0.010, th, extra=tfull(-0.010, th) + 0.001)
        rel = p0 - hc
        dv = -0.010 - v
        fl = 1.0 + 0.22 * dv + 1.2 * dv * dv
        curl = 1.0 - 0.07 * sm((v - vb) / 0.012 * -1 + 1)
        return Vector((hc.x + rel.x * fl * curl, hc.y + v * hs, hc.z + rel.z * (1 + 0.30 * dv) * curl - 0.012 * dv))

    def inner(v, th, vb):
        if v >= 0.004 or vb > -0.0:
            return head_point(S, max(v, -0.124), th, extra=-0.002)
        o = outer(v, th, vb)
        rel = Vector((o.x - hc.x, 0, o.z - hc.z)).normalized()
        tt = 0.011
        q = o - rel * tt
        if v > -0.012:
            hpnt = head_point(S, max(v, -0.124), th, extra=-0.002)
            q = q.lerp(hpnt, sm((v + 0.012) / 0.016))
        return q

    NR = 12 if fem else 11
    us = [(i / (NR - 1)) for i in range(NR)]
    fu = lambda u: u ** 1.6
    vbs = [vbot(th) for th in ths]
    O = [[outer(vb + (vtop - vb) * fu(u), th, vb) for th, vb in zip(ths, vbs)] for u in us]
    oi = [[mb.v(O[i][j], {'head': 1.0}) for j in range(NC)] for i in range(NR)]
    fs0 = len(mb.F)
    for i in range(NR - 1):
        for j in range(NC):
            j2 = (j + 1) % NC
            mb.f((oi[i][j], oi[i][j2], oi[i + 1][j2], oi[i + 1][j]), 'hair', fem)
    po = mb.v(hc + Vector((0, 0.1275 * hs + tfull(0.124, 0.0) + 0.001, -0.006)), {'head': 1.0})
    for j in range(NC):
        mb.f((oi[NR - 1][j], oi[NR - 1][(j + 1) % NC], po), 'hair', fem)
    if fem:
        I = [[inner(vb + (vtop - vb) * fu(u), th, vb) for th, vb in zip(ths, vbs)] for u in us]
        ii = [[mb.v(I[i][j], {'head': 1.0}) for j in range(NC)] for i in range(NR)]
        for i in range(NR - 1):
            for j in range(NC):
                j2 = (j + 1) % NC
                mb.f((ii[i + 1][j], ii[i + 1][j2], ii[i][j2], ii[i][j]), 'hair')
        pi_ = mb.v(hc + Vector((0, 0.1275 * hs - 0.002, -0.006)), {'head': 1.0})
        for j in range(NC):
            mb.f((ii[NR - 1][(j + 1) % NC], ii[NR - 1][j], pi_), 'hair')
        for j in range(NC):
            j2 = (j + 1) % NC
            mb.f((ii[0][j], ii[0][j2], oi[0][j2], oi[0][j]), 'hair')
    else:
        # open surface: orient outward explicitly
        idx = mb.F[fs0]; p = [mb.V[q] for q in idx]
        nrm = (p[1] - p[0]).cross(p[2] - p[0]); c = sum(p, Vector()) / 4
        if nrm.dot(c - (hc + Vector((0, 0.03, 0)))) < 0:
            for fi in range(fs0, len(mb.F)):
                mb.F[fi] = tuple(reversed(mb.F[fi]))


# =================================================================== doctor coat skirt + lapels
def coat_skirt(S, mb):
    k = S['k']
    rows = [(1.075, 0.004, 0.0), (1.00, 0.016, 0.0), (0.93, 0.028, 0.15), (0.86, 0.034, 0.35), (0.78, 0.036, 0.6),
            (0.70, 0.038, 0.85), (0.625, 0.040, 1.0)]
    gap0, gap1 = RAD(11), RAD(15)
    NA = 28
    O = []; I = []
    for (y, off, fl) in rows:
        gap = lerp(gap0, gap1, fl)
        ro = []; ri = []
        yy = max(y, 0.88)
        for j in range(NA + 1):
            th = gap + (2 * PI - 2 * gap) * j / NA
            p = torso_point(S, yy, th, 0.0)
            p.y = y
            rad = Vector((p.x, 0, p.z))
            if y < 0.88:
                # hang around the thighs: widen
                rad = Vector((p.x * (1.0 + 0.30 * fl), 0, p.z * (1.0 + 0.16 * fl)))
            dirv = Vector((rad.x, 0, rad.z)).normalized()
            po = Vector((rad.x, y, rad.z)) + dirv * (off + 0.018 * fl) + Vector((0, 0, -0.012 * fl))
            ro.append(po); ri.append(po - dirv * 0.006)
        O.append(ro); I.append(ri)

    def w(p):
        h = sm((1.0 - p.y) / 0.38)
        side = sm(0.5 + p.x / 0.16)
        front = 0.85 if p.z > -0.02 else 0.45
        wl = h * front * side; wr = h * front * (1 - side)
        return {'hips': max(1e-3, 1 - wl - wr), 'thigh.L': wl, 'thigh.R': wr}
    nr = len(rows); n = NA + 1
    oi = [[mb.v(O[i][j], w(O[i][j])) for j in range(n)] for i in range(nr)]
    ii = [[mb.v(I[i][j], w(I[i][j])) for j in range(n)] for i in range(nr)]
    fs0 = len(mb.F)
    for i in range(nr - 1):
        for j in range(n - 1):
            edge = (j == 0 or j == n - 2)
            m = 'neon' if (edge and i >= 0) or i == nr - 2 else 'coat'
            mb.f((oi[i][j], oi[i + 1][j], oi[i + 1][j + 1], oi[i][j + 1]), m)
            mb.f((ii[i][j + 1], ii[i + 1][j + 1], ii[i + 1][j], ii[i][j]), 'coat')
    for i in range(nr - 1):
        for j in (0, n - 1):
            a, b = (oi[i][j], oi[i + 1][j]), (ii[i][j], ii[i + 1][j])
            if j == 0:
                mb.f((a[0], b[0], b[1], a[1]), 'neon')
            else:
                mb.f((a[1], b[1], b[0], a[0]), 'neon')
    for j in range(n - 1):
        mb.f((oi[nr - 1][j], ii[nr - 1][j], ii[nr - 1][j + 1], oi[nr - 1][j + 1]), 'neon')
        mb.f((oi[0][j + 1], ii[0][j + 1], ii[0][j], oi[0][j]), 'coat')
    # orientation check: outer face normal must point away from the body axis
    idx = mb.F[fs0]; p = [mb.V[q] for q in idx]
    nrm = (p[1] - p[0]).cross(p[2] - p[0]); c = sum(p, Vector()) / 4
    if nrm.dot(Vector((c.x, 0, c.z))) < 0:
        for fi in range(fs0, len(mb.F)):
            mb.F[fi] = tuple(reversed(mb.F[fi]))


def lapels(S, mb, M_extra=None):
    """neon trims along the V opening of the coat and the closure line."""
    def surf(x, y):
        # find torso point at (x,y) on the front, coat offset
        lo, hi = (0.0, PI / 2) if x >= 0 else (-PI / 2, 0.0)
        for _ in range(36):
            mid = (lo + hi) / 2
            px = torso_point(S, y, mid, 0.009).x
            if (px < x) == (x >= 0):
                lo, hi = (mid, hi) if x >= 0 else (lo, mid)
            else:
                lo, hi = (lo, mid) if x >= 0 else (mid, hi)
        th = (lo + hi) / 2
        p = torso_point(S, y, th, 0.009)
        e = 0.002
        pa = torso_point(S, y, th + e, 0.009); pb = torso_point(S, y + e, th, 0.009)
        nr = (pa - p).cross(pb - p).normalized()
        if nr.z < 0:
            nr = -nr
        return p, nr

    def wt(p):
        y = p.y
        if y < 1.12:
            return blend2('hips', 'spine', (y - 1.0) / 0.12)
        if y < 1.22:
            return {'spine': 1.0}
        if y < 1.32:
            return blend2('spine', 'chest', (y - 1.22) / 0.10)
        return {'chest': 1.0}
    for sx in (1, -1):
        pts = []; nr = []; wd = []
        K = 10
        for i in range(K):
            y = V_TOP - 0.01 - (V_TOP - 0.01 - V_BOT) * i / (K - 1)
            x = sx * (VX(y) + 0.008)
            p, n_ = surf(x, y)
            pts.append(p); nr.append(n_); wd.append(0.016 + 0.008 * sm((y - 1.3) / 0.15))
        strip(mb, pts, nr, wd, 'neon', off=0.0008, thick=0.003, w=wt(pts[len(pts) // 2]))
    pts = []; nr = []; wd = []
    for i in range(6):
        y = V_BOT + 0.004 - (V_BOT + 0.004 - 1.075) * i / 5
        p, n_ = surf(0.0005, y)
        pts.append(p); nr.append(n_); wd.append(0.012)
    strip(mb, pts, nr, wd, 'neon', off=0.0008, thick=0.003, w=wt(pts[2]))


# =================================================================== materials
def make_mats(kind):
    M = {}
    M['skin'] = C.mat('skin', (0.72, 0.47, 0.35), roughness=0.55)
    M['hair'] = C.mat('hair', (0.035, 0.024, 0.018), roughness=0.5)
    M['shoes'] = C.mat('shoes', (0.05, 0.05, 0.055), roughness=0.4)
    M['sole'] = C.mat('sole', (0.62, 0.61, 0.58), roughness=0.85)
    M['eyes'] = C.mat('eyes', (0.86, 0.85, 0.82), roughness=0.12)
    M['iris'] = C.mat('iris', (0.045, 0.028, 0.016), roughness=0.08)
    M['brows'] = C.mat('brows', (0.03, 0.02, 0.014), roughness=0.75)
    if kind == 'doctor':
        M['shirt'] = C.mat('shirt', (0.02, 0.32, 0.33), roughness=0.75)
        M['pants'] = C.mat('pants', (0.02, 0.30, 0.31), roughness=0.75)
        M['coat'] = C.mat('coat', (0.88, 0.9, 0.92), roughness=0.6)
        M['neon'] = C.mat('neon', (0.0, 0.9, 1.0), roughness=0.3, emission=(0.0, 0.95, 1.0), strength=4.0)
    elif kind == 'ped_f':
        M['shirt'] = C.mat('shirt', (0.42, 0.06, 0.10), roughness=0.7)
        M['pants'] = C.mat('pants', (0.05, 0.07, 0.14), roughness=0.8)
        M['hair'] = C.mat('hair', (0.07, 0.035, 0.018), roughness=0.45)
        M['lips'] = C.mat('lips', (0.36, 0.11, 0.10), roughness=0.4)
    else:
        M['shirt'] = C.mat('shirt', (0.16, 0.2, 0.3), roughness=0.7)
        M['pants'] = C.mat('pants', (0.12, 0.12, 0.14), roughness=0.75)
    for k in ('hair', 'coat', 'neon'):
        if k in M:
            M[k].use_backface_culling = False
    return M


def slot_names(kind):
    s = ['skin', 'shirt', 'pants', 'shoes', 'sole', 'hair', 'eyes', 'iris', 'brows']
    if kind == 'doctor':
        s += ['coat', 'neon']
    if kind == 'ped_f':
        s += ['lips']
    return s


# =================================================================== armature
def build_armature(B, S, HF):
    ad = bpy.data.armatures.new('rig')
    arm = bpy.data.objects.new('rig', ad)
    bpy.context.scene.collection.objects.link(arm)
    C.set_active(arm)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for n, (h, t, p) in B.items():
        b = ad.edit_bones.new(n)
        b.head = G(*h); b.tail = G(*t); b.roll = 0.0
        eb[n] = b
    for n, (h, t, p) in B.items():
        if p:
            eb[n].parent = eb[p]
            eb[n].use_connect = (Vector(B[p][1]) - Vector(h)).length < 1e-6
    # grip.R : weapon attach bone (non deforming), placed at the fist centre of the right hand
    F = HF['R']
    g = ad.edit_bones.new('grip.R')
    gp = F['w'] + (F['a'] * 0.078 + F['n'] * 0.024) * S['hand_k']
    g.head = G(*gp)
    S['_grip_head'] = gp
    g.tail = G(*(gp + Vector((0, 0, 0.1))))     # replaced after the Aim pose is known
    g.parent = eb['hand.R']; g.use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


def set_grip_bone(arm, S, Wd_aim):
    """orient grip.R so that in the Aim pose its +Y = forward (barrel), +Z = up."""
    C.set_active(arm)
    bpy.ops.object.mode_set(mode='EDIT')
    b = arm.data.edit_bones['grip.R']
    inv = Wd_aim.inverted()
    fwd = inv @ G(0, 0, 1); up = inv @ G(0, 1, 0)
    b.tail = b.head + fwd * 0.1
    b.align_roll(up)
    bpy.ops.object.mode_set(mode='OBJECT')


# =================================================================== FK / IK
class Rig:
    def __init__(s, arm, HF, S):
        s.arm = arm; s.b = {}; s.S = S
        for bone in arm.data.bones:
            s.b[bone.name] = dict(h=bone.head_local.copy(), t=bone.tail_local.copy(),
                                  p=bone.parent.name if bone.parent else None)
        depth = lambda n: 0 if s.b[n]['p'] is None else 1 + depth(s.b[n]['p'])
        s.order = sorted(s.b.keys(), key=depth)
        s.hf = {}
        for side, F in HF.items():
            s.hf[side] = dict(a=G(*F['a']), n=G(*F['n']), t=G(*F['t']),
                              bend={f: G(*ch['bend']) for f, ch in F['chains'].items()})

    def rdir(s, n):
        d = s.b[n]; return (d['t'] - d['h']).normalized()

    def blen(s, n):
        d = s.b[n]; return (d['t'] - d['h']).length

    def fk(s, P):
        W = {}; H = {}; T = {}
        for n in s.order:
            d = s.b[n]; q = P.q.get(n, Quaternion())
            if d['p'] is None:
                W[n] = q.copy(); H[n] = d['h'] + P.loc
            else:
                p = d['p']; W[n] = W[p] @ q; H[n] = H[p] + W[p] @ (d['h'] - s.b[p]['h'])
            T[n] = H[n] + W[n] @ (d['t'] - d['h'])
        return W, H, T


class Pose:
    def __init__(s, rig):
        s.rig = rig; s.q = {}; s.loc = Vector()

    def copy(s):
        P = Pose(s.rig); P.q = {k: v.copy() for k, v in s.q.items()}; P.loc = s.loc.copy(); return P

    def add(s, bn, q):
        s.q[bn] = q @ s.q.get(bn, Quaternion()); return s

    def rot(s, bn, axis, deg):
        return s.add(bn, gq(axis, deg))

    def bend(s, bn, toward, deg):
        d = s.rig.rdir(bn); a = d.cross(G(*toward))
        if a.length < 1e-6:
            return s
        return s.add(bn, Quaternion(a.normalized(), RAD(deg)))


def two_bone(S0, T, l1, l2, pole):
    d = T - S0; dist = d.length
    dist = min(max(dist, abs(l1 - l2) + 1e-4), (l1 + l2) * 0.9995)
    u = d.normalized()
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    pp = pole - u * pole.dot(u)
    if pp.length < 1e-6:
        pp = u.orthogonal()
    pp.normalize()
    E = S0 + u * a + pp * h
    return E, S0 + u * dist


def solve_chain(P, parent, b1, b2, b3, target, pole, hinge_toward, Wd=None, twist=0.5):
    R = P.rig
    for b in (b1, b2, b3):
        P.q.pop(b, None)
    W, H, _ = R.fk(P)
    S0 = H[b1]; l1 = R.blen(b1); l2 = R.blen(b2)
    E, Tn = two_bone(S0, target, l1, l2, pole)
    dir1 = (E - S0).normalized(); dir2 = (Tn - E).normalized()
    Wp = W[parent]
    r1 = R.rdir(b1); r2 = R.rdir(b2)
    q1 = r1.rotation_difference(Wp.inverted() @ dir1)
    W1 = Wp @ q1
    hr = r1.cross(hinge_toward)
    hp = W1 @ hr; hd = dir1.cross(dir2)
    if hd.length > 1e-3 and hp.length > 1e-6:
        hp = ortho(hp, dir1); hd = ortho(hd, dir1)
        ang = math.atan2(dir1.dot(hp.cross(hd)), hp.dot(hd))
        W1 = Quaternion(dir1, ang) @ W1
        q1 = Wp.inverted() @ W1
    q2 = r2.rotation_difference(W1.inverted() @ dir2)
    W2 = W1 @ q2
    P.q[b1] = q1; P.q[b2] = q2
    if Wd is not None:
        q3 = W2.inverted() @ Wd
        if twist > 0:
            ax = r2
            v = Vector((q3.x, q3.y, q3.z))
            ang = 2 * math.atan2(v.dot(ax), q3.w)
            ang = (ang + PI) % (2 * PI) - PI
            half = Quaternion(ax, ang * twist)
            q2 = q2 @ half; q3 = half.inverted() @ q3
            P.q[b2] = q2
        P.q[b3] = q3


def hand_quat(R, s, a_d, n_d):
    """world (rest-relative) rotation for hand s so that its axis = a_d, palm normal = n_d (game vectors)."""
    hf = R.hf[s]
    A = G(*a_d).normalized(); N = ortho(G(*n_d), A)
    T = N.cross(A) if s == 'L' else A.cross(N)
    Md = Matrix((A, N, T)).transposed()
    Mr = Matrix((hf['a'], hf['n'], hf['t'])).transposed()
    return (Md @ Mr.inverted()).to_quaternion()


PRESETS = {
    'relax': [4, 8, 10, 10, 16, 10, 13, 20, 12, 16, 24, 14, 19, 26, 15],
    'fist': [28, 38, 42, 84, 100, 62, 88, 100, 62, 90, 100, 60, 92, 98, 58],
    'grip': [22, 30, 28, 66, 74, 42, 70, 78, 42, 74, 80, 42, 78, 82, 42],
    'gun': [22, 22, 22, 14, 24, 14, 86, 100, 60, 90, 100, 60, 92, 98, 58],
    'support': [8, 12, 15, 52, 60, 34, 58, 66, 34, 62, 70, 34, 66, 72, 34],
    'open': [0, 3, 3, 2, 4, 2, 3, 5, 3, 4, 6, 3, 5, 6, 3],
    'run': [16, 26, 30, 50, 66, 40, 55, 70, 40, 60, 72, 40, 64, 74, 40],
}


def pmix(a, b, t):
    A = PRESETS[a] if isinstance(a, str) else a; Bp = PRESETS[b] if isinstance(b, str) else b
    return [x + (y - x) * t for x, y in zip(A, Bp)]


def set_fingers(P, s, ang):
    R = P.rig
    if isinstance(ang, str):
        ang = PRESETS[ang]
    hf = R.hf[s]
    for fi, f in enumerate(FINGERS):
        toward = hf['bend'][f]
        for i in range(3):
            bn = 'f_%s.%02d.%s' % (f, i + 1, s)
            d = R.rdir(bn); ax = d.cross(toward)
            P.q[bn] = Quaternion(ax.normalized(), RAD(ang[fi * 3 + i]))


# ---------------------------------------------------- FK base poses
def arms_down(P, S, down=36.0, elbow=12.0, fwd=4.0):
    for s in 'LR':
        sg = 1 if s == 'L' else -1
        P.rot('upperarm.' + s, (0, 0, 1), -sg * down)
        P.rot('upperarm.' + s, (1, 0, 0), -fwd)
        P.bend('forearm.' + s, (0, 0, 1), elbow)
        P.rot('hand.' + s, (0, 0, 1), -sg * 6)


def idle_pose(R, S, ph=0.0):
    P = Pose(R)
    b = math.sin(2 * PI * ph)
    arms_down(P, S, 37.0 + 1.0 * b, 10.0 + 1.5 * b)
    P.bend('chest', (0, 0, -1), 1.2 * b)
    P.bend('spine', (0, 0, 1), 0.5 * b)
    P.rot('hips', (0, 0, 1), 1.2 * math.sin(2 * PI * ph + 0.6))
    P.rot('chest', (0, 0, 1), -1.0 * math.sin(2 * PI * ph + 0.6))
    P.rot('neck', (0, 1, 0), 3.0 * math.sin(2 * PI * ph))
    P.bend('head', (0, 0, 1), 1.5 * b)
    for sd in 'LR':
        sg = 1 if sd == 'L' else -1
        P.rot('thigh.' + sd, (0, 0, 1), sg * 2.0)
        P.rot('foot.' + sd, (0, 0, 1), -sg * 2.0)
        P.rot('foot.' + sd, (0, 1, 0), sg * 6.0)
        set_fingers(P, sd, pmix('relax', 'open', 0.15 + 0.1 * b))
    P.loc = G(0, -0.004 * (1 - b) / 2, 0)
    return P


def walk_pose(R, S, phase, run=False):
    s_ = math.sin(2 * PI * phase); c = math.cos(2 * PI * phase)
    P = Pose(R)
    if not run:
        arms_down(P, S, 37.0, 14.0)
        th_f, th_b, knee_sw, knee_c, arm_sw, bob = 25, 17, 50, 6, 18, 0.024
    else:
        arms_down(P, S, 31.0, 0.0)
        th_f, th_b, knee_sw, knee_c, arm_sw, bob = 48, 22, 98, 18, 36, 0.045
    for sd, sg in (('L', 1), ('R', -1)):
        cc = c * sg; ss = s_ * sg
        swing = th_f * max(cc, 0) - th_b * max(-cc, 0)
        knee = knee_c + knee_sw * max(-ss, 0) ** 1.5
        if cc > 0.6:
            knee = knee_c * 0.5 + 4
        P.rot('thigh.' + sd, (1, 0, 0), -swing)
        P.bend('shin.' + sd, (0, 0, -1), knee)
        P.rot('foot.' + sd, (1, 0, 0), -(10 * max(cc, 0) - 16 * max(-cc, 0) ** 2))
        P.rot('upperarm.' + sd, (1, 0, 0), arm_sw * cc)
        if run:
            P.bend('forearm.' + sd, (0, 0, 1), 82 + 12 * max(-cc, 0))
            set_fingers(P, sd, 'run')
        else:
            P.bend('forearm.' + sd, (0, 0, 1), 10 * max(-cc, 0))
            set_fingers(P, sd, pmix('relax', 'open', 0.1))
    lean = 4 if not run else 12
    P.bend('spine', (0, 0, 1), lean * 0.5)
    P.bend('chest', (0, 0, 1), lean * 0.5)
    P.rot('hips', (0, 1, 0), 6 * c)
    P.rot('chest', (0, 1, 0), -9 * c)
    P.rot('hips', (0, 0, 1), 2.0 * s_)
    P.bend('neck', (0, 0, -1), lean * 0.4)
    P.loc = G(0, -bob * abs(c) + bob * 0.35 - (0.03 if run else 0.0), 0)
    return P


# ---------------------------------------------------- IK pose specs
SPEC_SEG = ('hips', 'spine', 'chest', 'neck', 'head')


def fk_to_spec(R, P):
    W, H, T = R.fk(P)
    sp = {'hip': GI(H['hips'])}
    for bn in SPEC_SEG:
        sp[bn] = P.q.get(bn, Quaternion()).copy()
    for s in 'LR':
        sp['ank' + s] = GI(T['shin.' + s]); sp['footq' + s] = W['foot.' + s].copy()
        kn = H['shin.' + s]; mid = (H['thigh.' + s] + T['shin.' + s]) / 2
        sp['knee' + s] = GI(kn - mid).normalized() if (kn - mid).length > 1e-4 else Vector((0, 0, 1))
        sp['wri' + s] = GI(T['forearm.' + s]); sp['handq' + s] = W['hand.' + s].copy()
        el = H['forearm.' + s]; mid = (H['upperarm.' + s] + T['forearm.' + s]) / 2
        sp['elb' + s] = GI(el - mid).normalized() if (el - mid).length > 1e-4 else Vector((0, -1, -0.3))
        sp['f' + s] = [math.degrees(2 * math.acos(max(-1, min(1, P.q.get('f_%s.%02d.%s' % (f, i + 1, s), Quaternion()).w))))
                       for f in FINGERS for i in range(3)]
    return sp


def seg_q(f=0.0, l=0.0, t=0.0):
    return gq((0, 1, 0), t) @ gq((1, 0, 0), f) @ gq((0, 0, 1), -l)


def build_from_spec(R, sp):
    P = Pose(R)
    P.loc = G(*sp['hip']) - R.b['hips']['h']
    for bn in SPEC_SEG:
        P.q[bn] = sp[bn].copy()
    for s in 'LR':
        solve_chain(P, 'hips', 'thigh.' + s, 'shin.' + s, 'foot.' + s, G(*sp['ank' + s]), G(*sp['knee' + s]),
                    G(0, 0, -1), sp['footq' + s], twist=0.0)
        solve_chain(P, 'chest', 'upperarm.' + s, 'forearm.' + s, 'hand.' + s, G(*sp['wri' + s]), G(*sp['elb' + s]),
                    G(0, 0, 1), sp['handq' + s], twist=0.5)
        set_fingers(P, s, sp['f' + s])
    return P


def grip_wrist(R, S, s, grip, a_d, n_d, ga=0.078, gn=0.024):
    hk = S['hand_k']
    A = Vector(a_d).normalized(); N = ortho(Vector(n_d), A)
    return Vector(grip) - A * ga * hk - N * gn * hk, hand_quat(R, s, a_d, n_d)


def spec_keys():
    return ['hip'] + list(SPEC_SEG) + [k + s for s in 'LR' for k in ('ank', 'footq', 'knee', 'wri', 'handq', 'elb', 'f')]


def flatten(sp):
    out = []
    for k in spec_keys():
        v = sp[k]
        if isinstance(v, Quaternion):
            out += [v.w, v.x, v.y, v.z]
        else:
            out += list(v)
    return out


def unflatten(vals, ref):
    sp = {}; i = 0
    for k in spec_keys():
        v = ref[k]
        if isinstance(v, Quaternion):
            q = Quaternion(vals[i:i + 4]); q.normalize(); sp[k] = q; i += 4
        elif isinstance(v, Vector):
            n = len(v); sp[k] = Vector(vals[i:i + n]); i += n
        else:
            n = len(v); sp[k] = list(vals[i:i + n]); i += n
    return sp


def interp_specs(keys, frames):
    """keys: list of (frame, spec). returns list of (frame, spec) sampled at frames (catmull per component)."""
    # sign-align quaternions
    for kk in spec_keys():
        if isinstance(keys[0][1][kk], Quaternion):
            for i in range(1, len(keys)):
                if keys[i][1][kk].dot(keys[i - 1][1][kk]) < 0:
                    keys[i][1][kk] = -keys[i][1][kk]
    flat = [(f, flatten(sp)) for f, sp in keys]
    n = len(flat[0][1])
    out = []
    for fr in frames:
        vals = [catmull([(f, v[c]) for f, v in flat], fr) for c in range(n)]
        out.append((fr, unflatten(vals, keys[0][1])))
    return out


# ---------------------------------------------------- animation keying
def key_pose(arm, R, P, frame, prev):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        Rm = arm.data.bones[pb.name].matrix_local.to_3x3()
        q = (Rm.inverted() @ P.q.get(pb.name, Quaternion()).to_matrix() @ Rm).to_quaternion()
        if pb.name in prev and prev[pb.name].dot(q) < 0:
            q = -q
        prev[pb.name] = q
        pb.rotation_quaternion = q
        pb.keyframe_insert('rotation_quaternion', frame=frame, group=pb.name)
        if pb.name == 'hips':
            pb.location = Rm.inverted() @ P.loc
            pb.keyframe_insert('location', frame=frame, group=pb.name)


def apply_pose(arm, P):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        Rm = arm.data.bones[pb.name].matrix_local.to_3x3()
        pb.rotation_quaternion = (Rm.inverted() @ P.q.get(pb.name, Quaternion()).to_matrix() @ Rm).to_quaternion()
        pb.location = Rm.inverted() @ P.loc if pb.name == 'hips' else Vector()
    bpy.context.view_layer.update()


def fcurves_of(act):
    try:
        return list(act.fcurves)
    except Exception:
        fcs = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    fcs.extend(cb.fcurves)
        return fcs


def make_action(arm, R, name, keys, length, cyclic=True, interp='BEZIER'):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    prev = {}
    for f, P in keys:
        key_pose(arm, R, P, f, prev)
    act.use_frame_range = True
    act.frame_start = 0; act.frame_end = length
    act.use_cyclic = cyclic
    for fc in fcurves_of(act):
        for kp in fc.keyframe_points:
            kp.interpolation = interp
            kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'
        if cyclic:
            fc.modifiers.new('CYCLES')
        fc.update()
    tr = arm.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 0, act)
    tr.mute = True
    arm.animation_data.action = None
    return act


def mesh_bounds(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg); me = ev.to_mesh()
    zs = [ob.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    lo = Vector((min(v.x for v in zs), min(v.y for v in zs), min(v.z for v in zs)))
    hi = Vector((max(v.x for v in zs), max(v.y for v in zs), max(v.z for v in zs)))
    return lo, hi


# ---------------------------------------------------- all actions
def build_actions(arm, R, S, mesh):
    k = S['k']; HH = R.b['hips']['h'].z       # standing hip height (blender z)
    acts = []
    # ---------------- Idle 2 s
    keys = [(f, idle_pose(R, S, f / 60.0)) for f in range(0, 61, 10)]
    acts.append(make_action(arm, R, 'Idle', keys, 60))
    idle0 = keys[0][1]
    # ---------------- Walk 1 s, Run 0.667 s
    keys = [(f, walk_pose(R, S, f / 30.0)) for f in (0, 4, 7.5, 11, 15, 19, 22.5, 26, 30)]
    acts.append(make_action(arm, R, 'Walk', keys, 30))
    keys = [(f, walk_pose(R, S, f / 20.0, run=True)) for f in (0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20)]
    acts.append(make_action(arm, R, 'Run', keys, 20))
    # ---------------- Sit (car seat contract)
    base = fk_to_spec(R, idle0)

    def sit_spec(b=0.0):
        sp = dict(base)
        sp['hip'] = Vector((0, 0.50, 0))
        SITP = SITP_ARG or ([17, 6, 6, 10, 6] if S['fem'] else [25, 0, 1, 13, 9])
        sp['hips'] = seg_q(f=-SITP[0])
        sp['spine'] = seg_q(f=SITP[1])
        sp['chest'] = seg_q(f=SITP[2] + 1.0 * b)
        sp['neck'] = seg_q(f=SITP[3] - 0.6 * b)
        sp['head'] = seg_q(f=SITP[4])
        for s, sg in (('L', 1), ('R', -1)):
            sp['ank' + s] = Vector((sg * 0.112 * k, 0.105 * k, 0.505 * k))
            sp['footq' + s] = gq((0, 1, 0), sg * 4) @ gq((1, 0, 0), -14)
            sp['knee' + s] = Vector((sg * 0.15, 0.45, 1.0))
            w, q = grip_wrist(R, S, s, (sg * 0.18, 0.95, 0.42), (0, -0.423, 0.906), (-sg * 1.0, 0, 0))
            sp['wri' + s] = w; sp['handq' + s] = q
            sp['elb' + s] = Vector((sg * 0.75, -1.0, -0.25))
            sp['f' + s] = PRESETS['grip']
        return sp
    sit0 = sit_spec(0)
    keys = [(0, build_from_spec(R, sit0)), (15, build_from_spec(R, sit_spec(1))), (30, build_from_spec(R, sit0))]
    acts.append(make_action(arm, R, 'Sit', keys, 30))
    sitP = keys[0][1]
    # ---------------- Punch 0.5 s
    def punch_spec(e):
        sp = dict(base)
        sp['hip'] = Vector((0, HH - 0.035, 0))
        sp['hips'] = seg_q(f=2, t=-12 + 4 * e)
        sp['spine'] = seg_q(f=4, t=4 + 6 * e)
        sp['chest'] = seg_q(f=4, t=6 + 16 * e)
        sp['neck'] = seg_q(f=-2, t=-6 - 12 * e)
        sp['head'] = seg_q(f=4, t=-2)
        for s, sg in (('L', 1), ('R', -1)):
            sp['ank' + s] = Vector((sg * 0.135, 0.09 * k, sg * 0.13))
            sp['footq' + s] = gq((0, 1, 0), -sg * 18 - 12)
            sp['knee' + s] = Vector((sg * 0.3, 0, 1))
            sp['f' + s] = PRESETS['fist']
        gL, qL = grip_wrist(R, S, 'L', (0.12, 1.44 * k, 0.24), (0.0, 0.85, 0.5), (-1, 0, 0), ga=0.07, gn=0.02)
        sp['wriL'], sp['handqL'] = gL, qL; sp['elbL'] = Vector((0.6, -1, -0.2))
        guardR = Vector((-0.10, 1.41 * k, 0.19)); jabR = Vector((-0.05, 1.45 * k, 0.60))
        pR = guardR.lerp(jabR, e)
        aR = Vector((0, 0.85, 0.5)).lerp(Vector((0, 0.0, 1.0)), e).normalized()
        nR = Vector((1, 0, 0)).lerp(Vector((0, -1, 0)), e).normalized()
        gR, qR = grip_wrist(R, S, 'R', pR, aR, nR, ga=0.07, gn=0.02)
        sp['wriR'], sp['handqR'] = gR, qR; sp['elbR'] = Vector((-0.6, -1.0, -0.3 + 0.2 * e))
        return sp
    pk = [(0, punch_spec(0)), (3, punch_spec(0.12)), (6, punch_spec(1.0)), (8, punch_spec(0.96)), (15, punch_spec(0))]
    keys = [(f, build_from_spec(R, sp)) for f, sp in interp_specs(pk, list(range(0, 16)))]
    acts.append(make_action(arm, R, 'Punch', keys, 15, cyclic=False))
    # ---------------- Aim (two-handed pistol)
    aR_d = Vector((0, -0.30, 0.95)).normalized(); nR_d = Vector((1, 0, 0))
    def aim_spec(b):
        sp = dict(base)
        sp['hip'] = Vector((0, HH - 0.02, 0))
        sp['hips'] = seg_q(f=3, t=-4)
        sp['spine'] = seg_q(f=2)
        sp['chest'] = seg_q(f=3 + 0.6 * b, t=4)
        sp['neck'] = seg_q(f=-2)
        sp['head'] = seg_q(f=6)
        for s, sg in (('L', 1), ('R', -1)):
            sp['ank' + s] = Vector((sg * 0.13, 0.09 * k, 0.06 * sg))
            sp['footq' + s] = gq((0, 1, 0), sg * 10)
            sp['knee' + s] = Vector((sg * 0.45, 0, 1))
        gR, qR = grip_wrist(R, S, 'R', (-0.03, 1.47 * k, 0.55 * k), aR_d, nR_d)
        sp['wriR'], sp['handqR'] = gR, qR; sp['elbR'] = Vector((-0.5, -1, 0))
        sp['fR'] = PRESETS['gun']
        gL, qL = grip_wrist(R, S, 'L', (0.022, 1.435 * k, 0.53 * k), Vector((-0.15, -0.45, 0.88)).normalized(),
                            Vector((-1, 0.45, 0.0)).normalized())
        sp['wriL'], sp['handqL'] = gL, qL; sp['elbL'] = Vector((0.6, -1, 0))
        sp['fL'] = PRESETS['support']
        return sp
    keys = [(0, build_from_spec(R, aim_spec(0))), (15, build_from_spec(R, aim_spec(1))), (30, build_from_spec(R, aim_spec(0)))]
    acts.append(make_action(arm, R, 'Aim', keys, 30))
    S['_Wd_aim'] = hand_quat(R, 'R', aR_d, nR_d)
    # ---------------- CarEnter 1.3 s / CarExit 1.1 s
    OUT = Vector((1.15, 0, -0.15))
    stand = fk_to_spec(R, idle0)
    def shifted(sp, d):
        q = dict(sp)
        for kk in ('hip', 'ankL', 'ankR', 'wriL', 'wriR'):
            q[kk] = sp[kk] + d
        return q
    st0 = shifted(stand, OUT)
    ankL0, ankR0 = st0['ankL'], st0['ankR']

    def mid(hip, yaw, fl, lat, ankL, ankR, wl, wr, neckf=0, fL=None, fR=None, footL=None, footR=None, kneeL=None, kneeR=None):
        sp = dict(st0)
        sp['hip'] = Vector(hip)
        sp['hips'] = seg_q(f=fl * 0.35, l=-lat * 0.3, t=yaw)
        sp['spine'] = seg_q(f=fl * 0.3, l=-lat * 0.35)
        sp['chest'] = seg_q(f=fl * 0.35, l=-lat * 0.35)
        sp['neck'] = seg_q(f=neckf * 0.6)
        sp['head'] = seg_q(f=neckf * 0.4)
        sp['ankL'] = Vector(ankL); sp['ankR'] = Vector(ankR)
        sp['footqL'] = footL or gq((0, 1, 0), yaw * 0.5)
        sp['footqR'] = footR or gq((0, 1, 0), yaw * 0.7)
        yr = RAD(yaw)
        fwd = Vector((math.sin(yr), 0, math.cos(yr)))
        sp['kneeL'] = kneeL or (fwd + Vector((0.2, 0.2, 0))).normalized()
        sp['kneeR'] = kneeR or (fwd + Vector((-0.2, 0.2, 0))).normalized()
        sp['wriL'], sp['handqL'] = wl[0], wl[1]
        sp['wriR'], sp['handqR'] = wr[0], wr[1]
        sp['elbL'] = Vector((0.7, -1, -0.3)); sp['elbR'] = Vector((-0.7, -1, -0.3))
        sp['fL'] = fL or PRESETS['relax']; sp['fR'] = fR or PRESETS['relax']
        return sp
    relaxL = grip_wrist(R, S, 'L', (0, 0, 0), (0.15, -1, 0.2), (-1, 0, 0))[1]
    relaxR = grip_wrist(R, S, 'R', (0, 0, 0), (-0.15, -1, 0.2), (1, 0, 0))[1]
    wheelL = (sit0['wriL'], sit0['handqL']); wheelR = (sit0['wriR'], sit0['handqR'])
    hy = HH
    seq = [
        (0.00, st0),
        (0.24, mid((1.11, hy - 0.035, -0.13), -16, 6, 4, ankL0, ankR0,
                   (Vector((1.33, 0.86 * k, -0.06)), relaxL), (Vector((0.80, 1.05 * k, 0.12)), hand_quat(R, 'R', (-0.6, -0.3, 0.75), (0.5, -0.5, 0.3))),
                   neckf=6)),
        (0.50, mid((0.93, hy - 0.16, -0.08), -34, 34, 20, ankL0, (0.38, 0.24, 0.30),
                   (Vector((1.20, 0.95 * k, 0.10)), hand_quat(R, 'L', (-0.3, 0.2, 0.93), (-0.7, -0.6, 0.2))),
                   (Vector((0.30, 0.78, 0.22)), hand_quat(R, 'R', (-0.7, -0.5, 0.5), (0.3, -0.9, 0.1))),
                   neckf=26, footR=gq((0, 1, 0), -30) @ gq((1, 0, 0), 25), kneeR=Vector((-0.3, 0.6, 1)).normalized())),
        (0.72, mid((0.55, 0.66, -0.04), -26, 38, 16, ankL0 + Vector((-0.03, 0.0, 0.0)), (0.10, 0.09 * k, 0.45),
                   (Vector((0.95, 0.88 * k, 0.12)), hand_quat(R, 'L', (-0.4, 0.0, 0.9), (-0.6, -0.8, 0.0))),
                   (Vector((-0.02, 0.80, 0.25)), hand_quat(R, 'R', (-0.5, -0.6, 0.6), (0.3, -0.9, 0.1))),
                   neckf=24, footR=gq((0, 1, 0), -10))),
        (0.93, mid((0.16, 0.525, -0.01), -10, 14, 6, (0.78, 0.30, 0.20), (-0.112 * k, 0.088 * k, 0.48),
                   (Vector((0.42, 0.90, 0.25)), hand_quat(R, 'L', (0.0, -0.3, 0.95), (-1, 0, 0))),
                   (Vector((-0.20, 0.86, 0.22)), hand_quat(R, 'R', (0.0, -0.4, 0.9), (1, 0, 0))),
                   neckf=12, footL=gq((0, 1, 0), -20) @ gq((1, 0, 0), 30), kneeL=Vector((0.3, 0.8, 1)).normalized(),
                   footR=sit0['footqR'], fL=pmix('relax', 'grip', 0.4), fR=pmix('relax', 'grip', 0.5))),
        (1.12, mid((0.025, 0.503, 0.0), -2, 0, 0, (0.14, 0.13, 0.47), sit0['ankR'],
                   (sit0['wriL'] + Vector((0.02, -0.03, -0.04)), sit0['handqL']), (sit0['wriR'] + Vector((-0.01, -0.02, -0.03)), sit0['handqR']),
                   neckf=6, footL=sit0['footqL'], footR=sit0['footqR'], kneeL=sit0['kneeL'], kneeR=sit0['kneeR'],
                   fL=pmix('relax', 'grip', 0.85), fR=pmix('relax', 'grip', 0.9))),
        (1.30, sit0),
    ]
    # the mid() keys share segment params; final/initial keys are exact
    ek = [(round(t * FPS, 3), sp) for t, sp in seq]
    frames = list(range(0, 40, 1))
    keys = [(f, build_from_spec(R, sp)) for f, sp in interp_specs(ek, frames)]
    keys[-1] = (39, build_from_spec(R, sit0))
    acts.append(make_action(arm, R, 'CarEnter', keys, 39, cyclic=False))
    # exit: reversed motion, retimed to 1.1 s
    rseq = []
    T0 = 1.30
    for t, sp in reversed(seq):
        rseq.append((T0 - t, sp))
    remap = lambda t: 1.1 * (t / T0) ** 0.92
    ek = [(round(remap(t) * FPS, 3), sp) for t, sp in rseq]
    frames = list(range(0, 34, 1))
    keys = [(f, build_from_spec(R, sp)) for f, sp in interp_specs(ek, frames)]
    end = idle0.copy(); end.loc = end.loc + G(*OUT)
    keys[-1] = (33, end)
    keys[0] = (0, build_from_spec(R, sit0))
    acts.append(make_action(arm, R, 'CarExit', keys, 33, cyclic=False))
    # ---------------- Dead (lying on back)
    def dead_pose(hip_y=0.115):
        P = Pose(R)
        P.rot('hips', (1, 0, 0), -90)
        P.rot('hips', (0, 1, 0), 6)
        P.bend('spine', (0, 0, 1), 2); P.bend('chest', (0, 0, 1), 1)
        P.rot('neck', (0, 1, 0), 28); P.rot('neck', (0, 0, 1), -8); P.bend('head', (0, 0, 1), -6)
        for s, sg in (('L', 1), ('R', -1)):
            P.rot('upperarm.' + s, (0, 0, 1), sg * (18 if s == 'L' else 8))
            P.bend('forearm.' + s, (0, 1, 0), 28 if s == 'L' else 12)
            P.rot('hand.' + s, (0, 0, 1), sg * 10)
            P.rot('thigh.' + s, (0, 0, 1), sg * (7 if s == 'L' else 4))
            P.rot('thigh.' + s, (1, 0, 0), -(10 if s == 'L' else 4))
            P.bend('shin.' + s, (0, 0, -1), 14 if s == 'L' else 6)
            P.rot('foot.' + s, (1, 0, 0), 38)
            P.rot('foot.' + s, (0, 1, 0), sg * 22)
            set_fingers(P, s, pmix('open', 'relax', 0.7))
        P.loc = G(0, hip_y, -0.25) - R.b['hips']['h'] + G(0, 0, 0) * 0
        P.loc = Vector((0, 0, 0)) + (G(0, hip_y, -0.25) - R.b['hips']['h'])
        return P
    P = dead_pose(0.115)
    apply_pose(arm, P)
    lo, hi = mesh_bounds(mesh)
    hip_y = 0.115 - lo.z + 0.002
    deadP = dead_pose(hip_y)
    dead2 = deadP.copy()
    set_fingers(dead2, 'L', pmix('open', 'relax', 0.72))
    acts.append(make_action(arm, R, 'Dead', [(0, deadP), (15, dead2), (30, deadP)], 30))
    # ---------------- Fall 0.6 s (knocked back, ends in Dead)
    def fall_mid(t):
        P = Pose(R)
        if t == 1:
            arms_down(P, S, 10, 30)
            P.rot('upperarm.L', (1, 0, 0), -40); P.rot('upperarm.R', (1, 0, 0), -55)
            P.bend('spine', (0, 0, -1), 10); P.bend('chest', (0, 0, -1), 14); P.bend('neck', (0, 0, 1), 18)
            P.rot('hips', (1, 0, 0), 4)
            for s in 'LR':
                P.rot('thigh.' + s, (1, 0, 0), -8); P.bend('shin.' + s, (0, 0, -1), 14)
                set_fingers(P, s, 'open')
            P.loc = G(0, -0.03, -0.06)
        elif t == 2:
            arms_down(P, S, -10, 25)
            P.rot('upperarm.L', (1, 0, 0), -60); P.rot('upperarm.R', (1, 0, 0), -45)
            P.rot('hips', (1, 0, 0), -38)
            P.bend('chest', (0, 0, 1), 8); P.bend('neck', (0, 0, 1), 22)
            for s, sg in (('L', 1), ('R', -1)):
                P.rot('thigh.' + s, (1, 0, 0), -(60 if s == 'L' else 45)); P.bend('shin.' + s, (0, 0, -1), 70 if s == 'L' else 55)
                P.rot('foot.' + s, (1, 0, 0), 20)
                set_fingers(P, s, 'open')
            P.loc = G(0, 0.56, -0.20) - R.b['hips']['h']
        elif t == 3:
            arms_down(P, S, -25, 20)
            P.rot('upperarm.L', (1, 0, 0), -30); P.rot('upperarm.R', (1, 0, 0), -20)
            P.rot('hips', (1, 0, 0), -74)
            P.bend('chest', (0, 0, 1), 10); P.bend('neck', (0, 0, 1), 20)
            for s in 'LR':
                P.rot('thigh.' + s, (1, 0, 0), -40); P.bend('shin.' + s, (0, 0, -1), 50)
                P.rot('foot.' + s, (1, 0, 0), 28)
                set_fingers(P, s, 'open')
            P.loc = G(0, 0.22, -0.25) - R.b['hips']['h']
        elif t == 4:
            P = deadP.copy()
            P.rot('neck', (1, 0, 0), -12)
            P.rot('upperarm.L', (0, 0, 1), 12); P.rot('upperarm.R', (0, 0, 1), -12)
            P.loc = P.loc + G(0, 0.012, 0)
        return P
    keys = [(0, idle0), (3, fall_mid(1)), (8, fall_mid(2)), (12, fall_mid(3)), (15, fall_mid(4)), (18, deadP)]
    acts.append(make_action(arm, R, 'Fall', keys, 18, cyclic=False))
    # ---------------- Jump 0.8 s
    def jump_spec(hip_dy, lean, arm_mode, ank_lift=0.0, knee_f=0.0, fz=0.0):
        sp = dict(stand)
        sp['hip'] = stand['hip'] + Vector((0, hip_dy, fz))
        sp['hips'] = seg_q(f=lean * 0.5)
        sp['spine'] = seg_q(f=lean * 0.25)
        sp['chest'] = seg_q(f=lean * 0.25)
        sp['neck'] = seg_q(f=-lean * 0.3)
        sp['head'] = seg_q(f=-lean * 0.15)
        for s, sg in (('L', 1), ('R', -1)):
            a0 = stand['ank' + s]
            sp['ank' + s] = a0 + Vector((0, ank_lift, -0.06 * min(1, ank_lift / 0.2)))
            sp['footq' + s] = stand['footq' + s] if ank_lift < 0.01 else gq((1, 0, 0), 25 * min(1, ank_lift / 0.15))
            sp['knee' + s] = Vector((sg * 0.15, 0.1, 1)).normalized()
            sh = Vector((sg * 0.2, 1.43 * k + hip_dy, 0))
            if arm_mode == 'back':
                w = Vector((sg * 0.25, 0.95 * k + hip_dy, -0.30)); aq = hand_quat(R, s, (0.1 * sg, -0.7, -0.7), (-sg, 0, 0))
            elif arm_mode == 'up':
                w = Vector((sg * 0.28, 1.62 * k + hip_dy, 0.30)); aq = hand_quat(R, s, (0.2 * sg, 0.6, 0.75), (-sg, 0, 0))
            elif arm_mode == 'fwd':
                w = Vector((sg * 0.30, 1.20 * k + hip_dy, 0.32)); aq = hand_quat(R, s, (0.2 * sg, -0.3, 0.9), (-sg, 0, 0))
            else:
                w = stand['wri' + s]; aq = stand['handq' + s]
                w = w + Vector((0, hip_dy, 0))
            sp['wri' + s] = w; sp['handq' + s] = aq
            sp['elb' + s] = Vector((sg * 0.6, -1, -0.4))
            sp['f' + s] = PRESETS['relax'] if arm_mode != 'up' else PRESETS['open']
        return sp
    jk = [(0, stand), (4, jump_spec(-0.13, 22, 'back')), (8, jump_spec(0.02, 6, 'up')),
          (13, jump_spec(0.05, 10, 'up', ank_lift=0.26)), (18, jump_spec(0.02, 6, 'fwd', ank_lift=0.06)),
          (20, jump_spec(-0.11, 18, 'fwd')), (24, stand)]
    keys = [(f, build_from_spec(R, sp)) for f, sp in interp_specs(jk, list(range(0, 25)))]
    keys[0] = (0, idle0); keys[-1] = (24, idle0)
    acts.append(make_action(arm, R, 'Jump', keys, 24, cyclic=False))
    S['_sitP'] = sitP; S['_deadP'] = deadP
    return acts


# =================================================================== build
def build(kind, previews=True):
    C.reset(); C._MATS.clear()
    sc = bpy.context.scene; sc.render.fps = FPS
    S = make_spec(kind)
    M = make_mats(kind)
    B, HF = make_bones(S)
    mb = MB()
    torso(S, mb)
    neck(S, mb)
    collar(S, mb)
    arms(S, mb, B)
    hands(S, mb, HF)
    legs(S, mb, B)
    shoes(S, mb, B)
    head(S, mb)
    hair(S, mb)
    if S['doc']:
        coat_skirt(S, mb)
        lapels(S, mb)
    name = {'ped': 'ped', 'doctor': 'doctor', 'ped_f': 'ped_f'}[kind]
    mesh = mb.build(name, slot_names(kind), M)
    if FACEONLY:
        hy = S['hc'].y
        sc.render.engine = 'BLENDER_EEVEE'
        C.preview('%s/_dbg_%s_face.png' % (C.PREV_DIR, kind), target=(0, 0, hy - 0.01), dist=0.62, azim=-30, elev=6, size=(700, 700))
        C.preview('%s/_dbg_%s_face2.png' % (C.PREV_DIR, kind), target=(0, 0, hy - 0.01), dist=0.62, azim=0, elev=0, size=(700, 700))
        C.preview('%s/_dbg_%s_face3.png' % (C.PREV_DIR, kind), target=(0, 0, hy), dist=0.62, azim=-62, elev=8, size=(700, 700))
        return
    arm = build_armature(B, S, HF)
    mesh.parent = arm
    md = mesh.modifiers.new('arm', 'ARMATURE'); md.object = arm
    R = Rig(arm, HF, S)
    acts = build_actions(arm, R, S, mesh)
    set_grip_bone(arm, S, S['_Wd_aim'])
    tris = C.tri_count(mesh)
    lo, hi = C.bbox_world([mesh])
    print('BUILD', kind, 'tris', tris, 'verts', len(mesh.data.vertices), 'bbox', tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi),
          'mats', [m.name for m in mesh.data.materials], 'bones', len(arm.data.bones))
    # seated measurements
    apply_pose(arm, S['_sitP'])
    slo, shi = mesh_bounds(mesh)
    print('SIT bounds (game y min/max)', round(slo.z, 3), round(shi.z, 3), 'z(front) max', round(-slo.y, 3))
    W, H, T = R.fk(S['_sitP'])
    print('SIT hips head', tuple(round(x, 3) for x in GI(H['hips'])))
    for s, sg in (('L', 1), ('R', -1)):
        F = R.hf[s]
        Wh = W['hand.' + s]
        gp = H['hand.' + s] + (Wh @ F['a']) * 0.078 * S['hand_k'] + (Wh @ F['n']) * 0.024 * S['hand_k']
        print('SIT grip', s, tuple(round(x, 3) for x in GI(gp)), 'target', (sg * 0.18, 0.95, 0.42))
    apply_pose(arm, Pose(R))
    path = '%s/%s.glb' % (C.OUT_DIR, kind)
    C.export_glb(path, [mesh, arm])
    import glb_compact
    glb_compact.compact(path)
    if previews:
        render_previews(kind, arm, mesh, sc)
    C.verify(path)


def show_action(arm, name, frame):
    for t in arm.animation_data.nla_tracks:
        t.mute = True
    arm.animation_data.action = bpy.data.actions[name]
    bpy.context.scene.frame_set(int(frame))


def render_previews(kind, arm, mesh, sc):
    tgt = (0, 0, 0.92)
    pd = C.PREV_DIR
    C.preview('%s/%s_rest.png' % (pd, kind), target=tgt, dist=4.0, azim=-28, elev=8)
    show_action(arm, 'Idle', 0)
    C.preview('%s/%s_idle.png' % (pd, kind), target=tgt, dist=4.0, azim=-28, elev=8, frame=0)
    hy = 1.655 * (1.68 / 1.78 if kind == 'ped_f' else 1.0)
    C.preview('%s/%s_face.png' % (pd, kind), target=(0, 0, hy), dist=0.75, azim=-22, elev=4, size=(700, 700))
    C.preview('%s/%s_face_side.png' % (pd, kind), target=(0, 0, hy), dist=0.75, azim=-80, elev=4, size=(700, 700))
    C.preview('%s/%s_back.png' % (pd, kind), target=(0, 0, hy - 0.1), dist=1.2, azim=160, elev=10, size=(700, 700))
    for an, fr, az in (('Walk', 4, -60), ('Run', 5, -60), ('Sit', 0, -60), ('Aim', 0, -50), ('Punch', 6, -60), ('Dead', 0, -50),
                       ('Jump', 13, -60), ('Fall', 9, -70), ('CarEnter', 15, -40), ('CarEnter', 24, -40), ('CarExit', 20, -40)):
        show_action(arm, an, fr)
        C.preview('%s/%s_%s_%d.png' % (pd, kind, an.lower(), fr), target=tgt if an != 'Dead' else (0, 0.4, 0.2),
                  dist=4.2, azim=az, elev=10 if an != 'Dead' else 35, frame=fr)
    # hand close-ups
    for an, fr, s in (('Idle', 0, 'L'), ('Punch', 6, 'R'), ('Aim', 0, 'R'), ('Sit', 0, 'L')):
        show_action(arm, an, fr)
        pb = arm.pose.bones['hand.' + s]
        c = arm.matrix_world @ (pb.head + (pb.tail - pb.head) * 0.9)
        C.preview('%s/%s_hand_%s.png' % (pd, kind, an.lower()), target=tuple(c), dist=0.55, azim=-50 if s == 'L' else 30,
                  elev=15, size=(600, 600), frame=fr)
    arm.animation_data.action = None


FACEONLY = 'faceonly' in ARGS
_sp = next((a for a in ARGS if a.startswith('sitp=')), None)
SITP_ARG = [float(x) for x in _sp[5:].split(',')] if _sp else None
if __name__ == '__main__':
    prev = 'nopreview' not in ARGS
    kinds = [a for a in ARGS if a not in ('nopreview', 'faceonly') and not a.startswith('sitp=')]
    if not kinds or kinds[0] == 'all':
        kinds = ['ped', 'doctor', 'ped_f']
    for kd in kinds:
        build(kd, prev)
