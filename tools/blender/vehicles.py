"""Procedural vehicles: sedan (car / taxi / police), dolmus minibus and the 112 ambulance.
Usage: blender -b --factory-startup --python-exit-code 1 -P vehicles.py -- car|taxi|police|dolmus|ambulance [all]

Node contract (glTF, game space +Y up, +Z front, +X = left):
  wheel_FL/FR/RL/RR      top level, pivot at wheel centre
  body                   everything else; origin at (0, wheel_r, 0)
    door_FL / door_FR    front doors, pivot on the front hinge line. Base rotation 180 deg about X
                         (quaternion [1,0,0,0]) so that rotation.y = +a opens door_FL outward, -a door_FR.
    door_RL / door_RR    ambulance rear doors, pivot on the outer hinge line, same base rotation:
                         +a opens door_RL, -a opens door_RR.
    steering             steering wheel, pivot at its centre, local +Z = column axis pointing at the driver
    seat_driver          empty on the floor point under the driver's hip point (Sit pose: hips at +0.50)
    taxi_sign / lightbar(-> siren_red, siren_blue)
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C
from common import G, catmull

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['car']
PI = math.pi


def gp(v):
    """blender point -> game Vector"""
    return Vector((v.x, v.z, -v.y))


# =============================================================== specs
_RAISE = 0.08   # sedan roof raised for seated head room


def _rz(y):
    return y + _RAISE * max(0.0, (y - 1.02) / 0.43)


SEDAN = dict(
    L=4.5, axle_f=1.33, axle_r=-1.32, track=0.79, wheel_r=0.32, tire_w=0.21, rim_r=0.215,
    stations=30,
    W=[(-2.25, 0.66), (-2.20, 0.80), (-2.08, 0.875), (-1.7, 0.9), (0.0, 0.905), (1.6, 0.9), (2.0, 0.875), (2.17, 0.80), (2.25, 0.62)],
    yb=[(-2.25, 0.42), (-2.17, 0.30), (-2.0, 0.24), (-1.6, 0.21), (1.6, 0.21), (2.0, 0.24), (2.17, 0.30), (2.25, 0.40)],
    yt=[(-2.25, 0.82), (-2.20, 0.93), (-2.05, 0.985), (-1.5, 1.0), (-1.2, 0.99), (0.9, 0.975), (1.2, 0.935), (1.7, 0.875), (2.05, 0.825), (2.19, 0.78), (2.25, 0.70)],
    n_top=5.0, m_top=4.2, m_bot=7.0,
    cabin=[(0.90, 0.97, -1.50, 0.80), (0.975, 0.945, -1.43, 0.83), (1.02, 0.90, -1.37, 0.815),
           (_rz(1.14), 0.72, -1.21, 0.78), (_rz(1.26), 0.55, -1.05, 0.745), (_rz(1.35), 0.40, -0.92, 0.715),
           (_rz(1.40), 0.30, -0.83, 0.69), (_rz(1.432), 0.19, -0.74, 0.655), (_rz(1.45), 0.06, -0.62, 0.60)],
    win_lo=1.02, win_hi=_rz(1.40), rc=0.17, crown=0.10, crown_r=0.08,
    side=[0.0, 0.14, 0.31, 0.465, 0.515, 0.70, 0.955, 1.0],
    side_absz={3: -0.27, 4: -0.22},
    side_mat=['paint', 'glass', 'glass', 'trim', 'glass', 'glass', 'paint'],
    arch_r=0.385, arch_y=0.335,
    door=dict(zr=-0.22, ybot=0.30, zf_lo=0.90, ybrk=None, zf_hi=0.90, xmin=0.5, a_div=6),
    seat=(0.37, 0.21, -0.18), tilt=25.0,
)

VAN = dict(
    L=6.0, axle_f=2.08, axle_r=-1.62, track=0.86, wheel_r=0.36, tire_w=0.225, rim_r=0.2,
    stations=33,
    W=[(-3.0, 0.90), (-2.96, 0.975), (-2.85, 0.995), (0.0, 1.0), (2.3, 0.995), (2.75, 0.965), (2.93, 0.90), (3.0, 0.80)],
    yb=[(-3.0, 0.48), (-2.9, 0.40), (-2.6, 0.36), (2.5, 0.36), (2.85, 0.40), (3.0, 0.50)],
    yt=[(-3.0, 1.12), (-2.95, 1.17), (-2.8, 1.19), (2.0, 1.19), (2.35, 1.17), (2.6, 1.12), (2.85, 1.05), (2.97, 0.98), (3.0, 0.92)],
    n_top=7.0, m_top=5.0, m_bot=8.0,
    cabin=[(1.10, 2.42, -2.985, 0.995), (1.17, 2.38, -2.985, 0.99), (1.24, 2.30, -2.98, 0.985),
           (1.55, 2.05, -2.975, 0.975), (1.85, 1.84, -2.97, 0.965), (2.12, 1.68, -2.965, 0.955),
           (2.30, 1.58, -2.96, 0.945), (2.42, 1.50, -2.955, 0.93), (2.48, 1.42, -2.94, 0.905), (2.50, 1.30, -2.92, 0.86)],
    win_lo=1.24, win_hi=2.12, rc=0.13, crown=0.05, crown_r=0.02,
    side_abs=[-2.74, -1.95, -1.87, -1.06, -0.98, -0.20, -0.12, 0.62, 0.70, 1.12, 1.20],
    side_mat=['paint', 'glass', 'trim', 'glass', 'trim', 'glass', 'trim', 'glass', 'trim', 'glass', 'trim', 'glass'],
    arch_r=0.43, arch_y=0.37,
    door=dict(zr=1.20, ybot=0.45, zf_lo=1.62, ybrk=0.86, zf_hi=2.10, xmin=0.6, a_div=None),
    seat=(0.55, 0.40, 1.30), tilt=30.0,
)

AMB = dict(
    L=6.4, axle_f=2.20, axle_r=-1.55, track=0.865, wheel_r=0.38, tire_w=0.235, rim_r=0.215,
    stations=26, wsegs=16,
    W=[(-3.2, 0.97), (-3.17, 1.0), (-3.1, 1.01), (2.6, 1.01), (2.95, 0.995), (3.12, 0.96), (3.2, 0.88)],
    yb=[(-3.2, 0.50), (-3.1, 0.44), (-2.9, 0.42), (2.8, 0.42), (3.1, 0.46), (3.2, 0.52)],
    yt=[(-3.2, 1.27), (2.45, 1.27), (2.75, 1.22), (2.95, 1.14), (3.1, 1.06), (3.2, 0.98)],
    n_top=9.0, m_top=6.0, m_bot=9.0,
    cabin=[(1.10, 2.85, -3.185, 1.005), (1.20, 2.62, -3.185, 1.005), (1.30, 2.44, -3.185, 1.003),
           (1.50, 2.20, -3.185, 1.0), (1.70, 1.96, -3.185, 0.995), (1.90, 1.73, -3.185, 0.99),
           (2.00, 1.64, -3.185, 0.988), (2.10, 1.62, -3.185, 0.986), (2.30, 1.64, -3.185, 0.984),
           (2.48, 1.60, -3.18, 0.975), (2.56, 1.52, -3.16, 0.95), (2.60, 1.40, -3.12, 0.90), (2.62, 1.25, -3.06, 0.82)],
    win_lo=1.30, win_hi=1.90, rc=0.12, crown=0.05, crown_r=0.0,
    side_abs=[1.10, 1.17],
    side_mat=['paint', 'trim', 'glass'],
    rear_glass=False,
    arch_r=0.47, arch_y=0.40,
    door=dict(zr=1.17, ybot=0.55, zf_lo=1.68, ybrk=0.98, zf_hi=2.28, xmin=0.6, a_div=None),
    rear=dict(z=-3.0, x_out=0.86, ybot=0.58, ytop=2.35),
    seat=(0.52, 0.48, 1.45), tilt=30.0,
)


# =============================================================== materials
def make_mats(kind):
    paint_col = {'car': (0.6, 0.6, 0.6), 'taxi': C.hexcol('#f2c200'), 'police': (0.86, 0.87, 0.89),
                 'dolmus': C.hexcol('#f2c200'), 'ambulance': (0.90, 0.91, 0.92)}[kind]
    M = {}
    met = {'car': 0.6, 'police': 0.3, 'ambulance': 0.05}.get(kind, 0.12)
    M['paint'] = C.mat('paint', paint_col, metallic=met, roughness=0.3, coat=0.5)
    M['glass'] = C.mat('glass', (0.03, 0.045, 0.06), metallic=0.2, roughness=0.05, alpha=0.6)
    M['trim'] = C.mat('trim', (0.025, 0.025, 0.028), roughness=0.55)
    M['chrome'] = C.mat('chrome', (0.9, 0.9, 0.92), metallic=1.0, roughness=0.12)
    M['tire'] = C.mat('tire', (0.03, 0.03, 0.032), roughness=0.85)
    M['rim'] = C.mat('rim', (0.62, 0.63, 0.66), metallic=1.0, roughness=0.28)
    M['light_head'] = C.mat('light_head', (0.9, 0.92, 1.0), roughness=0.1, emission=(1, 0.97, 0.9), strength=3.0)
    M['light_tail'] = C.mat('light_tail', (0.5, 0.02, 0.02), roughness=0.2, emission=(1, 0.04, 0.03), strength=3.0)
    M['interior'] = C.mat('interior', (0.05, 0.05, 0.055), roughness=0.8)
    for k in ('paint', 'glass', 'trim'):
        M[k].use_backface_culling = False
    for k in ('tire', 'rim', 'chrome', 'light_head', 'light_tail', 'interior'):
        M[k].use_backface_culling = True
    if kind == 'taxi':
        M['sign'] = C.mat('sign', (1.0, 0.8, 0.1), roughness=0.3, emission=(1.0, 0.78, 0.05), strength=2.5)
    if kind == 'police':
        M['stripe'] = C.mat('stripe', (0.01, 0.04, 0.22), metallic=0.3, roughness=0.35)
    if kind == 'ambulance':
        M['stripe'] = C.mat('stripe', (0.78, 0.015, 0.02), roughness=0.4)
        M['stripe2'] = C.mat('stripe2', (0.55, 0.95, 0.02), roughness=0.4, emission=(0.55, 0.95, 0.02), strength=0.12)
    if kind in ('police', 'ambulance'):
        M['siren_red'] = C.mat('siren_red', (0.8, 0.02, 0.02), roughness=0.2, emission=(1, 0.02, 0.02), strength=4.0)
        M['siren_blue'] = C.mat('siren_blue', (0.02, 0.1, 0.9), roughness=0.2, emission=(0.03, 0.2, 1.0), strength=4.0)
    return M


# =============================================================== body
def lower_body(S, M):
    L = S['L'] - 0.05; half = L / 2
    N = 24
    rings = []
    ts = [2 * math.pi * k / N - math.pi / 2 for k in range(N)]   # start at bottom centre

    def ring(z, scale=1.0, dz=0.0):
        W = catmull(S['W'], z) * scale
        yb = catmull(S['yb'], z); yt = catmull(S['yt'], z)
        yc = (yb + yt) / 2; H = (yt - yb) / 2 * scale
        pts = []
        for t in ts:
            c, s = math.cos(t), math.sin(t)
            m = S['m_top'] if s > 0 else S['m_bot']
            x = W * math.copysign(abs(c) ** (2 / S['n_top']), c)
            y = yc + H * math.copysign(abs(s) ** (2 / m), s)
            pts.append(G(x, y, z + dz))
        return pts

    ns = S['stations']
    zs = [-half + L * (1 - math.cos(math.pi * k / (ns - 1))) / 2 for k in range(ns)]
    rings.append(ring(zs[0], 0.78, -0.018)); rings.append(ring(zs[0], 0.93, -0.009))
    for z in zs:
        rings.append(ring(z))
    rings.append(ring(zs[-1], 0.93, 0.009)); rings.append(ring(zs[-1], 0.78, 0.018))
    body = C.loft('body_lower', rings, mats=[M['paint']])
    for k in ('trim', 'interior'):
        body.data.materials.append(M[k])
    cab = S['cabin']
    zf0, zr0 = cab[2][1] - 0.05, cab[2][2] + 0.05
    for p in body.data.polygons:
        c = p.center; n = p.normal
        gx, gy, gz = c.x, c.z, -c.y
        if n.z < -0.55:
            p.material_index = 1
        elif gy < S['yb'][len(S['yb']) // 2][1] + 0.10:
            p.material_index = 1
        elif gz > half - 0.25 and gy < catmull(S['yb'], gz) + 0.07:
            p.material_index = 1
        elif gz < -half + 0.25 and gy < catmull(S['yb'], gz) + 0.07:
            p.material_index = 1
        if n.z > 0.6 and abs(gx) < cab[2][3] - 0.04 and zr0 < gz < zf0:
            p.material_index = 2
    src = body.copy(); src.data = body.data.copy(); bpy.context.scene.collection.objects.link(src)
    src.data.shade_smooth()
    cutters = []
    for az in (S['axle_f'], S['axle_r']):
        for sx in (1, -1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=S['arch_r'], depth=0.7,
                                                location=G(sx * (S['track'] + 0.42), S['arch_y'], az),
                                                rotation=(0, math.pi / 2, 0))
            cu = bpy.context.active_object
            cu.data.materials.append(M['trim'])
            cutters.append(cu)
    cut = C.join(cutters, 'cutter')
    b = body.modifiers.new('arch', 'BOOLEAN')
    b.operation = 'DIFFERENCE'; b.object = cut; b.solver = 'EXACT'
    try:
        b.material_mode = 'TRANSFER'
    except Exception:
        pass
    C.apply_mods(body)
    bpy.data.objects.remove(cut)
    for p in body.data.polygons:
        c = p.center
        for az in (S['axle_f'], S['axle_r']):
            d = math.hypot(-c.y - az, c.z - S['arch_y'])
            if d < S['arch_r'] + 0.004 and abs(c.x) > S['track'] - 0.3:
                if p.material_index == 0 and abs(p.normal.x) < 0.5:
                    p.material_index = 1
    body.data.shade_smooth()
    vg = body.vertex_groups.new(name='skin')
    keep = []
    for v in body.data.vertices:
        inner = False
        for az in (S['axle_f'], S['axle_r']):
            d = math.hypot(-v.co.y - az, v.co.z - S['arch_y'])
            if d < S['arch_r'] - 0.002 and abs(v.co.x) < S['track'] + 0.2:
                inner = True
        if not inner:
            keep.append(v.index)
    vg.add(keep, 1.0, 'REPLACE')
    dt = body.modifiers.new('dt', 'DATA_TRANSFER')
    dt.object = src; dt.use_loop_data = True; dt.data_types_loops = {'CUSTOM_NORMAL'}
    dt.loop_mapping = 'POLYINTERP_NEAREST'; dt.vertex_group = 'skin'
    C.apply_mods(body)
    body.vertex_groups.clear()
    src.hide_render = True
    bpy.context.view_layer.update()
    # hollow cabin: remove the top skin inside the cabin footprint
    bm = bmesh.new(); bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 2], context='FACES')
    bm.to_mesh(body.data); bm.free()
    return body, src


def transfer_normals(S, ob, src):
    """re-transfer smooth custom normals from the uncut loft (fixes shading after bisect / split)"""
    vg = ob.vertex_groups.new(name='skin')
    keep = []
    for v in ob.data.vertices:
        inner = False
        for az in (S['axle_f'], S['axle_r']):
            d = math.hypot(-v.co.y - az, v.co.z - S['arch_y'])
            if d < S['arch_r'] + 0.01 and abs(v.co.x) < S['track'] + 0.25:
                inner = True
        if not inner:
            keep.append(v.index)
    vg.add(keep, 1.0, 'REPLACE')
    dt = ob.modifiers.new('dt', 'DATA_TRANSFER')
    dt.object = src; dt.use_loop_data = True; dt.data_types_loops = {'CUSTOM_NORMAL'}
    dt.loop_mapping = 'POLYINTERP_NEAREST'; dt.vertex_group = 'skin'
    C.apply_mods(ob)
    ob.vertex_groups.clear()


def side_fracs(S, crz, cfz):
    if 'side_abs' not in S:
        out = list(S['side'])
        for k, z in S.get('side_absz', {}).items():
            out[k] = (z - crz) / (cfz - crz)
        for k in range(1, len(out) - 1):
            out[k] = min(max(out[k], out[k - 1] + 0.002), 0.998)
        return out
    out = [0.0]
    for z in S['side_abs']:
        f = (z - crz) / (cfz - crz)
        f = min(max(f, out[-1] + 0.002), 0.998)
        out.append(f)
    out.append(1.0)
    for k in range(len(out) - 2, 0, -1):
        out[k] = min(out[k], out[k + 1] - 0.002)
    return out


def ring_z(S, row):
    y, zf, zr, W = row; rc = S['rc']
    cfz = zf - S['crown'] * ((W - rc) / W) ** 2 - rc
    crz = zr + S['crown_r'] * ((W - rc) / W) ** 2 + rc
    return cfz, crz


def cabin_ring(y, zf, zr, W, S):
    rc = S['rc']; crown = S['crown']; crown_r = S['crown_r']
    pts = []; tags = []
    nf = 4
    xs_f = [(W - rc) * k / nf for k in range(nf + 1)]
    fz = lambda x: zf - crown * (x / W) ** 2
    rz = lambda x: zr + crown_r * (x / W) ** 2
    narc = 3
    for x in xs_f[:-1]:
        pts.append((x, fz(x))); tags.append(('front', 0))
    cfz = fz(W - rc) - rc
    for k in range(narc + 1):
        a = math.pi / 2 * (1 - k / narc)
        pts.append((W - rc + rc * math.cos(a), cfz + rc * math.sin(a))); tags.append(('corner', 0) if k < narc else ('side', 0))
    crz = rz(W - rc) + rc
    side = side_fracs(S, crz, cfz)
    for k in range(len(side) - 2, 0, -1):
        f = side[k]
        pts.append((W, crz + (cfz - crz) * f)); tags.append(('side', k - 1))
    for k in range(narc + 1):
        a = -math.pi / 2 * k / narc
        pts.append((W - rc + rc * math.cos(a), crz + rc * math.sin(a))); tags.append(('corner', 0))
    for x in reversed(xs_f[:-1]):
        pts.append((x, rz(x))); tags.append(('rear', 0))
    left = list(zip(pts, tags))
    full = list(left)
    for (p, t) in reversed(left):
        if abs(p[0]) < 1e-9:
            continue
        full.append(((-p[0], p[1]), t))
    out = [G(p[0], y, p[1]) for p, _ in full]
    return out, [t for _, t in full]


def cabin(S, M):
    rings = []
    for (y, zf, zr, W) in S['cabin']:
        r, t = cabin_ring(y, zf, zr, W, S)
        rings.append(r)
    n = len(rings[0])
    mats = [M['paint'], M['glass'], M['trim']]
    idx = {'paint': 0, 'glass': 1, 'trim': 2}
    ys = [c[0] for c in S['cabin']]

    def fmat(i, j):
        if i < 0:
            return 0
        if not (ys[i] >= S['win_lo'] - 1e-6 and ys[i + 1] <= S['win_hi'] + 1e-6):
            return 0
        p0 = rings[i][j]; p1 = rings[i][(j + 1) % n]
        mx = (p0.x + p1.x) / 2; mz = (-p0.y - p1.y) / 2
        W = S['cabin'][i][3]
        rc = S['rc']
        if abs(mx) < W - rc - 1e-4:            # front or rear edge
            if mz < 0 and not S.get('rear_glass', True):
                return 0
            return 1
        if abs(abs(p0.x) - W) < 1e-4 and abs(abs(p1.x) - W) < 1e-4:   # side
            cfz, crz = ring_z(S, S['cabin'][i])
            f = (mz - crz) / (cfz - crz)
            sd = side_fracs(S, crz, cfz)
            for k in range(len(sd) - 1):
                if sd[k] <= f <= sd[k + 1]:
                    return idx[S['side_mat'][k]]
            return 0
        return 0
    ob = C.loft('cabin', rings, mats=mats, face_mat_fn=fmat, cap_start=False)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    glass = [f for f in bm.faces if f.material_index == 1]
    res = bmesh.ops.inset_region(bm, faces=glass, thickness=0.018, depth=-0.008, use_even_offset=True, use_boundary=True)
    for f in res['faces']:
        f.material_index = 2
    bm.to_mesh(ob.data); bm.free()
    C.weighted_normals(ob, 35)
    C.apply_mods(ob)
    # headliner (interior, facing down) under the roof cap
    top = rings[-1]
    hl = C.mesh_obj('headliner', [p + Vector((0, 0, -0.012)) for p in top], [tuple(range(len(top)))], [M['interior']], smooth=False)
    if hl.data.polygons[0].normal.z > 0:
        bm = bmesh.new(); bm.from_mesh(hl.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(hl.data); bm.free()
    return ob, hl


# =============================================================== surface decals via ray casting
class Surf:
    def __init__(self, obs):
        dg = bpy.context.evaluated_depsgraph_get()
        self.trees = []
        for o in obs:
            ev = o.evaluated_get(dg)
            me = ev.to_mesh()
            verts = [o.matrix_world @ v.co for v in me.vertices]
            polys = [tuple(p.vertices) for p in me.polygons]
            self.trees.append(BVHTree.FromPolygons(verts, polys))
            ev.to_mesh_clear()

    def hit(self, orig, d):
        best = None
        for t in self.trees:
            loc, nor, idx, dist = t.ray_cast(orig, d)
            if loc is not None and (best is None or dist < best[2]):
                best = (loc, nor, dist)
        if best is None:
            for t in self.trees:
                loc, nor, idx, dist = t.find_nearest(orig + d * 2.0)
                if loc is not None and (best is None or dist < best[2]):
                    best = (loc, nor, dist)
        return best


def decal(surf, name, material, ray_fn, nu, nv, offset=0.004, thick=0.0, mat2=None, pattern=None):
    verts = []
    for j in range(nv + 1):
        for i in range(nu + 1):
            o, d = ray_fn(i / nu, j / nv)
            h = surf.hit(o, d)
            verts.append(h[0] + h[1] * offset)
    faces = []; fm = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
            fm.append(pattern(i, j) if pattern else 0)
    mats = [material] + ([mat2] if mat2 else [])
    ob = C.mesh_obj(name, verts, faces, mats, fm)
    o, d = ray_fn(0.5, 0.5)
    me = ob.data
    avg = sum((p.normal for p in me.polygons), Vector())
    if avg.dot(d) > 0:
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
    if thick > 0:
        s = ob.modifiers.new('sol', 'SOLIDIFY'); s.thickness = thick; s.offset = -1.0
        s.use_rim = True
        C.apply_mods(ob)
    C.sharp_by_angle(ob, 45)
    return ob


def radial_ray(cx, cz, y_fn, phi0, phi1, mirror=False):
    def f(u, v):
        phi = math.radians(phi0 + (phi1 - phi0) * u)
        y = y_fn(u, v)
        sx = -1 if mirror else 1
        dx, dz = math.sin(phi) * sx, math.cos(phi)
        o = G(sx * cx + dx * 3.0, y, cz + dz * 3.0)
        return o, (G(sx * cx, y, cz) - o).normalized()
    return f


def side_ray(sx, path_fn):
    def f(u, v):
        y, z = path_fn(u, v)
        return G(sx * 3.0, y, z), Vector((-sx, 0, 0))
    return f


def top_ray(path_fn):
    def f(u, v):
        x, z = path_fn(u, v)
        return G(x, 4.0, z), Vector((0, 0, -1))
    return f


def front_ray(path_fn, sign=1):
    def f(u, v):
        x, y = path_fn(u, v)
        return G(x, y, sign * 5.0), (G(x, y, 0) - G(x, y, sign * 5.0)).normalized()
    return f


def line_strip(surf, name, mat, pts_fn, ray_maker, width=0.007, n=10, offset=0.005):
    def fn(u, v):
        a0, b0 = pts_fn(max(0, u - 0.01)); a1, b1 = pts_fn(min(1, u + 0.01))
        da, db = a1 - a0, b1 - b0; l = math.hypot(da, db) or 1
        na, nb = -db / l, da / l
        a, b = pts_fn(u)
        return ray_maker(a + na * width * (v - 0.5), b + nb * width * (v - 0.5))
    return decal(surf, name, mat, fn, n, 1, offset)


def polyline(pts):
    segs = [math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1)]
    tot = sum(segs)
    def f(u):
        d = u * tot
        for i, s in enumerate(segs):
            if d <= s or i == len(segs) - 1:
                t = min(1, d / s if s else 0)
                return (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t)
            d -= s
    return f


def side_seam(surf, M, sx, pts, n=6, w=0.006):
    return line_strip(surf, 'seam', M['trim'], polyline(pts), lambda a, b, sx=sx: side_ray(sx, lambda u, v: (a, b))(0, 0), w, n)


def poly_decal(surf, name, mat, poly2d, ray_maker, offset=0.005):
    """flat convex polygon decal; poly2d: list of (a,b) mapped through ray_maker(a,b)->(orig,dir)"""
    verts = []
    for a, b in poly2d:
        o, d = ray_maker(a, b)
        h = surf.hit(o, d)
        verts.append(h[0] + h[1] * offset)
    ob = C.mesh_obj(name, verts, [tuple(range(len(verts)))], [mat], smooth=False)
    o, d = ray_maker(*poly2d[0])
    if ob.data.polygons[0].normal.dot(d) > 0:
        bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    return ob


def clip_poly(poly, a, b, c):
    """keep part with a*x + b*y <= c"""
    out = []
    n = len(poly)
    for i in range(n):
        p = poly[i]; q = poly[(i + 1) % n]
        fp = a * p[0] + b * p[1] - c; fq = a * q[0] + b * q[1] - c
        if fp <= 0:
            out.append(p)
        if (fp < 0) != (fq < 0) and abs(fp - fq) > 1e-12:
            t = fp / (fp - fq)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


# =============================================================== text
def text_mesh(s, size, mat, space=1.0, bold=0.0, res=2):
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body = s; cu.size = size; cu.extrude = 0.0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.resolution_u = res; cu.space_character = space
    if bold:
        cu.offset = bold * size
    to = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(to)
    to.data.materials.append(mat)
    C.set_active(to)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    return o


def place_text(o, origin, xdir, normal, mirror=False):
    X = Vector(xdir).normalized(); N = Vector(normal).normalized(); Y = N.cross(X)
    me = o.data
    if mirror:
        for v in me.vertices:
            v.co.x = -v.co.x
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    m = Matrix((G(*X), G(*Y), G(*N))).transposed().to_4x4()
    me.transform(m)
    me.transform(Matrix.Translation(G(*origin)))
    o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0)
    return o


def side_text(surf, s, size, mat, sx, y, z, off=0.005, space=1.0, bold=0.0, res=2):
    o = text_mesh(s, size, mat, space, bold, res)
    h = surf.hit(G(sx * 3, y, z), Vector((-sx, 0, 0)))
    p = gp(h[0]) + Vector((sx * off, 0, 0))
    return place_text(o, p, (0, 0, -sx), (sx, 0, 0))


# =============================================================== wheels
def wheel(S, M, name, side):
    R = S['wheel_r']; hw = S['tire_w'] / 2; rr = S['rim_r']
    segs = S.get('wsegs', 18)
    prof = [(rr - 0.005, -hw + 0.012), (R - 0.035, -hw), (R - 0.008, -hw + 0.02),
            (R, -hw + 0.05), (R, hw - 0.05), (R - 0.008, hw - 0.02), (R - 0.035, hw), (rr + 0.01, hw - 0.004),
            (rr - 0.005, hw - 0.012)]
    tire = C.lathe(name + '_t', prof, segs, 'X', [M['tire']])
    rim_prof = [(rr - 0.004, hw - 0.008), (rr - 0.012, hw - 0.002), (rr - 0.024, hw - 0.012), (rr - 0.026, hw - 0.04),
                (rr - 0.026, -hw + 0.012), (rr - 0.005, -hw + 0.01)]
    rim = C.lathe(name + '_r', rim_prof, segs, 'X', [M['rim']])
    disc = C.lathe(name + '_d', [(0.0, 0.0), (rr - 0.02, 0.0)], segs, 'X', [M['trim']])
    hub = C.lathe(name + '_h', [(0.0, hw - 0.01), (0.03, hw - 0.012), (0.045, hw - 0.022), (0.06, 0.0)], 12, 'X', [M['rim']])
    parts = [tire, rim, disc, hub]
    nsp = 5
    for k in range(nsp):
        a = 2 * math.pi * k / nsp
        sp = C.box(name + '_s%d' % k, (0.026, 0.034, rr - 0.06), material=M['rim'], bevel_w=0.0, segs=1)
        sp.location = (hw - 0.03, 0, 0)
        me = sp.data
        for v in me.vertices:
            t = (v.co.z + (rr - 0.06) / 2) / (rr - 0.06)
            v.co.y *= 1.25 - 0.45 * t
            v.co.x -= 0.018 * t
            v.co.z += 0.03 + (rr - 0.06) / 2
        sp.rotation_euler = (a, 0, 0)
        C.apply_mods(sp)
        parts.append(sp)
    w = C.join(parts, name)
    bpy.context.view_layer.objects.active = w
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if side < 0:
        for v in w.data.vertices:
            v.co.x = -v.co.x
        bm = bmesh.new(); bm.from_mesh(w.data)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(w.data); bm.free()
    C.weighted_normals(w, 45)
    return w


def set_tf(o):
    C.set_active(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def bx(name, size_g, loc_g, mat, bevel=0.0, rot_x=0.0, segs=1):
    """box from game-space size (sx, sy, sz) at game loc, tilted about the X axis by rot_x degrees
    (positive = top leans back toward -Z)."""
    o = C.box(name, (size_g[0], size_g[2], size_g[1]), material=mat, bevel_w=bevel, segs=segs)
    o.location = G(*loc_g)
    o.rotation_euler = (math.radians(-rot_x), 0, 0)
    C.apply_mods(o); set_tf(o)
    return o


def cyl(name, p0, p1, r, mat, verts=10):
    p0 = G(*p0); p1 = G(*p1); d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.active_object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    o.data.materials.append(mat)
    set_tf(o)
    return o


# =============================================================== details
def door_front(D, y):
    return D['zf_lo'] if (D.get('ybrk') and y < D['ybrk']) else D['zf_hi']


def door_seams(surf, M, S, sx, kind):
    D = S['door']; g = 0.0045
    ytop = S['win_lo'] - 0.005
    out = []
    zfl = D['zf_lo']
    out.append(side_seam(surf, M, sx, [(D['ybot'], D['zr'] - g), (ytop, D['zr'] - g)]))
    out.append(side_seam(surf, M, sx, [(D['ybot'] - g, D['zr'] - 0.004), (D['ybot'] - g, zfl + 0.004)], 8))
    if D.get('ybrk'):
        out.append(side_seam(surf, M, sx, [(D['ybot'], zfl + g), (D['ybrk'], zfl + g)]))
        out.append(side_seam(surf, M, sx, [(D['ybrk'] - g, zfl), (D['ybrk'] - g, D['zf_hi'] + 0.004)]))
        out.append(side_seam(surf, M, sx, [(D['ybrk'], D['zf_hi'] + g), (ytop, D['zf_hi'] + g)]))
    else:
        out.append(side_seam(surf, M, sx, [(D['ybot'], zfl + g), (ytop, zfl + g)]))
    if kind in ('car', 'taxi', 'police'):
        out.append(side_seam(surf, M, sx, [(0.30, -0.92), (ytop, -0.92)]))
        out.append(side_seam(surf, M, sx, [(0.30 - g, -0.22), (0.30 - g, -0.92)], 8))
    elif kind == 'dolmus':
        out.append(side_seam(surf, M, sx, [(0.45, -0.95), (2.20, -0.95)]))
        out.append(side_seam(surf, M, sx, [(0.446, -0.95), (0.446, 1.19)], 8))
    return out


def mirror_obj(M, sx, mz, my, mx, hs, mat):
    hous = C.box('mirror', hs, material=mat, bevel_w=0.03, segs=1)
    hous.location = G(sx * mx, my, mz)
    glassm = C.box('mirror_g', (hs[0] * 0.86, 0.01, hs[2] * 0.8), material=M['chrome'], bevel_w=0.003, segs=1)
    glassm.location = G(sx * mx, my, mz - hs[1] / 2 - 0.002)
    stalk = C.box('mirror_s', (0.14, 0.05, 0.03), material=M['trim'], bevel_w=0.008, segs=1)
    stalk.location = G(sx * (mx - 0.11), my - 0.03, mz + 0.01)
    objs = [hous, glassm, stalk]
    for o in objs:
        C.apply_mods(o); set_tf(o)
    return C.join(objs, 'mirror')


def handle_obj(surf, M, sx, y, z, mat):
    h = surf.hit(G(sx * 3, y, z), Vector((-sx, 0, 0)))
    hd = C.box('handle', (0.03, 0.13, 0.026), material=mat, bevel_w=0.009, segs=1)
    hd.location = h[0] + h[1] * 0.008
    C.apply_mods(hd); set_tf(hd)
    return hd


def details(S, M, kind, body, cab):
    """returns (small whole objects, surface decals)"""
    surf = Surf([body, cab])
    small = []; dec = []
    van = kind == 'dolmus'
    for sx in (1, -1):
        mir = sx < 0
        if not van:
            hl = decal(surf, 'headlight', M['light_head'],
                       radial_ray(0.22, 1.55, lambda u, v: (0.69 + 0.05 * u) + v * (0.06 + 0.03 * u), 14, 57, mir), 10, 2, 0.011, 0.016)
            tl = decal(surf, 'taillight', M['light_tail'],
                       radial_ray(0.25, -1.55, lambda u, v: (0.80 + 0.03 * u) + v * (0.085 - 0.025 * u), 168, 116, mir), 10, 2, 0.011, 0.016)
        else:
            hl = decal(surf, 'headlight', M['light_head'],
                       radial_ray(0.45, 2.2, lambda u, v: 0.86 + 0.035 * u + v * (0.10 - 0.02 * u), 20, 58, mir), 14, 4, 0.007, 0.014)
            tl = decal(surf, 'taillight', M['light_tail'],
                       front_ray(lambda u, v: (sx * (0.84 + 0.1 * u), 0.62 + 0.42 * v), -1), 4, 8, 0.007, 0.014)
        dec += [hl, tl]
    if not van:
        dec.append(decal(surf, 'grille', M['trim'], front_ray(lambda u, v: ((-0.40 + 0.8 * u) * (1 - 0.12 * v), 0.52 + 0.13 * v)), 8, 2, 0.003, 0.01))
        dec.append(decal(surf, 'grille_bar', M['chrome'], front_ray(lambda u, v: (-0.36 + 0.72 * u, 0.585 + 0.012 * v)), 8, 1, 0.012))
        dec.append(decal(surf, 'rear_chrome', M['chrome'], front_ray(lambda u, v: (-0.45 + 0.9 * u, 0.775 + 0.014 * v), -1), 10, 1, 0.004))
        dec.append(decal(surf, 'plate_r', M['trim'], front_ray(lambda u, v: (-0.27 + 0.54 * u, 0.56 + 0.13 * v), -1), 2, 1, 0.002))
        dec.append(decal(surf, 'intake', M['trim'], front_ray(lambda u, v: ((-0.58 + 1.16 * u) * (1 - 0.1 * (1 - v)), 0.30 + 0.11 * v)), 12, 1, 0.004, 0.01))
        dec.append(decal(surf, 'diffuser', M['trim'], front_ray(lambda u, v: (-0.7 + 1.4 * u, 0.33 + 0.08 * v), -1), 12, 1, 0.004, 0.01))
    else:
        dec.append(decal(surf, 'grille', M['trim'], front_ray(lambda u, v: (-0.48 + 0.96 * u, 0.74 + 0.16 * v)), 6, 2, 0.003, 0.012))
        dec.append(decal(surf, 'grille_bar', M['chrome'], front_ray(lambda u, v: (-0.46 + 0.92 * u, 0.815 + 0.014 * v)), 6, 1, 0.016))
        dec.append(decal(surf, 'bumper_r', M['trim'], front_ray(lambda u, v: (-0.98 + 1.96 * u, 0.40 + 0.14 * v), -1), 10, 1, 0.003))
    for sx in (1, -1):
        dec += door_seams(surf, M, S, sx, kind)
    seam_w = 0.006
    if not van:
        tr = lambda a, b: top_ray(lambda u, v: (a, b))(0, 0)
        dec.append(line_strip(surf, 'seam', M['trim'], polyline([(-0.6, 2.06), (0.6, 2.06)]), tr, seam_w, 10))
        for sx in (1, -1):
            dec.append(line_strip(surf, 'seam', M['trim'], polyline([(sx * 0.6, 2.06), (sx * 0.66, 1.08)]), tr, seam_w, 8))
            dec.append(line_strip(surf, 'seam', M['trim'], polyline([(sx * 0.7, -1.36), (sx * 0.72, -2.12)]), tr, seam_w, 8))
        dec.append(line_strip(surf, 'seam', M['trim'], polyline([(-0.7, -1.36), (0.7, -1.36)]), tr, seam_w, 10))
    else:
        dec.append(line_strip(surf, 'seam', M['trim'], polyline([(0.0, 0.5), (0.0, 2.35)]), lambda a, b: front_ray(lambda u, v: (a, b), -1)(0, 0), seam_w, 6))
    hy = 0.86 if not van else 1.05
    hz = [-0.10, -0.80] if not van else [1.32, -0.80]
    for sx in (1, -1):
        for z in hz:
            small.append(handle_obj(surf, M, sx, hy, z, M['chrome'] if kind != 'police' else M['trim']))
    for sx in (1, -1):
        if not van:
            small.append(mirror_obj(M, sx, 0.80, 1.03, 0.985, (0.16, 0.10, 0.12), M['paint']))
        else:
            small.append(mirror_obj(M, sx, 1.95, 1.62, 1.12, (0.16, 0.12, 0.26), M['trim']))
    return small, dec


# =============================================================== interior
def seat_objs(I, x, hy, hz, floor, w=0.50, rec=20.0, back_h=0.60, head=True, name='seat'):
    ct = hy - 0.09
    objs = [bx(name + '_c', (w, 0.11, 0.50), (x, ct - 0.055, hz + 0.11), I, 0.035, rot_x=-6)]
    ph = ct - 0.11 - floor
    if ph > 0.03:
        objs.append(bx(name + '_p', (w * 0.7, ph, 0.36), (x, floor + ph / 2, hz + 0.12), I, 0.0))
    r = math.radians(rec)
    u = Vector((0, math.cos(r), -math.sin(r)))
    B = Vector((x, ct, hz - 0.16))
    c = B + u * (back_h / 2) + Vector((0, 0, -0.05)) * 0.0
    objs.append(bx(name + '_b', (w, back_h, 0.10), tuple(c), I, 0.035, rot_x=rec))
    if head:
        hc = B + u * (back_h + 0.09)
        objs.append(bx(name + '_h', (0.26, 0.16, 0.09), tuple(hc), I, 0.03, rot_x=rec))
    return objs


def steering_wheel(M, cg, tilt, R=0.185):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=0.016, major_segments=20, minor_segments=5,
                                     location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    rim = bpy.context.active_object; set_tf(rim); rim.data.materials.append(M['trim'])
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.058, depth=0.05, location=(0, -0.035, 0), rotation=(math.pi / 2, 0, 0))
    hub = bpy.context.active_object; set_tf(hub); hub.data.materials.append(M['trim'])
    parts = [rim, hub]
    for a in (0, 180, 270):
        ar = math.radians(a)
        sp = C.box('spoke', (R - 0.05, 0.018, 0.034), material=M['trim'], bevel_w=0.006, segs=1)
        rr = 0.03 + (R - 0.05) / 2
        sp.location = (math.cos(ar) * rr, -0.018, math.sin(ar) * rr)
        sp.rotation_euler = (0, -ar, 0)
        C.apply_mods(sp); set_tf(sp)
        parts.append(sp)
    ob = C.join(parts, 'steering')
    ob.data.shade_smooth()
    t = math.radians(tilt)
    X = Vector((1, 0, 0)); Y = Vector((0, -math.cos(t), -math.sin(t))); Z = X.cross(Y)
    m = Matrix((X, Y, Z)).transposed().to_4x4()
    m.translation = G(*cg)
    ob.matrix_world = m
    return ob


def interior(S, M, kind):
    I = M['interior']
    sx_, fy, sz = S['seat']
    hy = fy + 0.50
    objs = []
    t = math.radians(S['tilt'])
    wc = (sx_, fy + 0.95, sz + 0.42)
    col_dir = Vector((0, -math.sin(t), math.cos(t)))      # game: from wheel into the dash
    if kind in ('car', 'taxi', 'police'):
        objs.append(C.mesh_obj('floor', [G(-0.62, fy, -1.30), G(0.62, fy, -1.30), G(0.62, fy, 0.80), G(-0.62, fy, 0.80)], [(0, 1, 2, 3)], [I], smooth=False))
        for s in (1, -1):
            objs.append(bx('sill', (0.18, 0.08, 2.05), (s * 0.69, fy + 0.075, -0.25), I, 0.01))
        objs.append(bx('tunnel', (0.24, 0.14, 1.9), (0, fy + 0.07, -0.30), I, 0.03))
        objs.append(bx('console', (0.20, 0.20, 0.55), (0, fy + 0.24, 0.12), I, 0.03))
        objs.append(bx('firewall', (1.40, 0.75, 0.04), (0, fy + 0.40, 0.80), I, 0.0, rot_x=-25))
        objs.append(bx('dash', (1.24, 0.16, 0.26), (0, 0.99, 0.55), I, 0.04))
        objs.append(bx('dash_lo', (1.40, 0.22, 0.20), (0, 0.84, 0.62), I, 0.04))
        objs.append(bx('binnacle', (0.40, 0.08, 0.14), (sx_, 1.12, 0.52), I, 0.03))
        for s in (1, -1):
            objs += seat_objs(I, s * sx_, hy, sz, fy, name='seat')
        objs += seat_objs(I, 0.0, fy + 0.49, -0.92, fy, w=1.30, rec=24, back_h=0.52, head=False, name='rseat')
        objs.append(bx('shelf', (1.30, 0.02, 0.32), (0, 1.0, -1.36), I, 0.0))
    elif kind == 'dolmus':
        objs.append(C.mesh_obj('floor', [G(-0.92, fy, -2.92), G(0.92, fy, -2.92), G(0.92, fy, 2.12), G(-0.92, fy, 2.12)], [(0, 1, 2, 3)], [I], smooth=False))
        objs.append(bx('firewall', (1.85, 0.70, 0.04), (0, fy + 0.35, 2.12), I, 0.0, rot_x=-25))
        objs.append(bx('dash', (1.86, 0.22, 0.36), (0, 1.22, 2.02), I, 0.04))
        objs.append(bx('binnacle', (0.42, 0.09, 0.14), (sx_, 1.36, 1.92), I, 0.03))
        objs.append(bx('engcover', (0.50, 0.28, 0.55), (0, fy + 0.14, 1.70), I, 0.04))
        for s in (1, -1):
            objs += seat_objs(I, s * sx_, hy, sz, fy, name='seat')
        for zz in (0.35, -0.45, -1.25, -2.05):
            objs += seat_objs(I, -0.12, hy, zz, fy, w=1.45, rec=12, back_h=0.62, head=False, name='bench')
    else:  # ambulance
        objs.append(C.mesh_obj('floor', [G(-0.94, fy, -3.12), G(0.94, fy, -3.12), G(0.94, fy, 2.32), G(-0.94, fy, 2.32)], [(0, 1, 2, 3)], [I], smooth=False))
        objs.append(bx('firewall', (1.85, 0.65, 0.04), (0, fy + 0.33, 2.30), I, 0.0, rot_x=-25))
        objs.append(bx('dash', (1.86, 0.22, 0.38), (0, 1.27, 2.20), I, 0.04))
        objs.append(bx('binnacle', (0.42, 0.09, 0.14), (sx_, 1.42, 2.07), I, 0.03))
        objs.append(bx('console', (0.30, 0.30, 0.60), (0, fy + 0.15, 1.75), I, 0.03))
        for s in (1, -1):
            objs += seat_objs(I, s * sx_, hy, sz, fy, name='seat')
        objs.append(bx('bulkhead', (1.90, 1.95, 0.04), (0, fy + 0.975, 0.95), I, 0.0))
        # patient compartment: stretcher, bench, cabinets
        objs.append(bx('str_frame', (0.58, 0.06, 1.95), (-0.30, fy + 0.30, -1.85), M['chrome'], 0.01))
        objs.append(bx('str_mat', (0.56, 0.10, 1.90), (-0.30, fy + 0.38, -1.85), M['paint'], 0.03))
        objs.append(bx('bench', (0.42, 0.45, 1.70), (0.70, fy + 0.225, -1.70), I, 0.03))
        objs.append(bx('cabinet', (0.30, 0.55, 2.2), (-0.80, 1.85, -1.60), M['paint'], 0.02))
    # steering column (static, part of body)
    c0 = Vector(wc) + col_dir * 0.03; c1 = Vector(wc) + col_dir * 0.30
    objs.append(cyl('column', tuple(c0), tuple(c1), 0.032, I))
    return objs, wc


# =============================================================== variants
def taxi_sign(S, M, roof_y, roof_z):
    sign = C.box('taxi_sign', (0.52, 0.13, 0.16), material=M['sign'], bevel_w=0.025, segs=2)
    sign.location = G(0, roof_y + 0.075, roof_z)
    base = C.box('taxi_base', (0.56, 0.025, 0.2), material=M['trim'], bevel_w=0.008, segs=1)
    base.location = G(0, roof_y + 0.008, roof_z)
    parts = [sign, base]
    for sx in (1, -1):
        cu = bpy.data.curves.new('txt', 'FONT')
        cu.body = 'TAKSİ'
        cu.size = 0.085; cu.extrude = 0.0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
        cu.resolution_u = 2
        to = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(to)
        to.data.materials.append(M['trim'])
        to.location = G(sx * 0.0, roof_y + 0.072, roof_z + sx * 0.082)
        to.rotation_euler = (math.radians(90), 0, 0 if sx > 0 else math.pi)
        C.set_active(to)
        bpy.ops.object.convert(target='MESH')
        parts.append(bpy.context.active_object)
    for p in parts:
        if p.modifiers:
            C.apply_mods(p)
    s = C.join(parts, 'taxi_sign')
    C.set_active(s)
    bpy.context.scene.cursor.location = G(0, roof_y, roof_z)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return s


def lightbar(S, M, roof_y, roof_z, width=1.1, kid_w=0.5, depth=0.24):
    base = C.box('lightbar', (width, depth, 0.06), material=M['trim'], bevel_w=0.02, segs=2)
    base.location = G(0, roof_y + 0.035, roof_z)
    C.apply_mods(base); set_tf(base)
    C.set_active(base)
    bpy.context.scene.cursor.location = G(0, roof_y, roof_z)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    kids = []
    off = width / 4 + 0.005
    for nm, sx in (('siren_red', 1), ('siren_blue', -1)):
        k = C.box(nm, (kid_w, depth - 0.04, 0.085), material=M[nm], bevel_w=0.03, segs=2)
        k.location = G(sx * off, roof_y + 0.1, roof_z)
        C.apply_mods(k); set_tf(k)
        C.set_active(k)
        bpy.context.scene.cursor.location = G(sx * off, roof_y + 0.1, roof_z)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        k.parent = base
        k.matrix_parent_inverse = base.matrix_world.inverted()
        kids.append(k)
    return base, kids


def police_extras(S, M, body, cab):
    surf = Surf([body])
    objs = []
    for sx in (1, -1):
        st = decal(surf, 'stripe', M['stripe'], side_ray(sx, lambda u, v: (0.745 + 0.085 * v + 0.012 * u, 1.80 - 3.85 * u)), 22, 2, 0.01)
        objs.append(st)
        objs.append(side_text(surf, 'POLİS', 0.16, M['stripe'], sx, 0.60, -0.08, 0.004, 1.1))
    return objs


def amb_details(S, M, body, cab):
    surf = Surf([body, cab])
    small = []; dec = []
    R = S['rear']
    half = S['L'] / 2
    for sx in (1, -1):
        mir = sx < 0
        dec.append(decal(surf, 'headlight', M['light_head'],
                         radial_ray(0.50, 2.75, lambda u, v: 0.98 + 0.03 * u + v * (0.13 - 0.03 * u), 22, 62, mir), 8, 2, 0.008, 0.014))
        dec.append(decal(surf, 'taillight', M['light_tail'],
                         front_ray(lambda u, v: (sx * (0.885 + 0.10 * u), 0.62 + 0.75 * v), -1), 2, 5, 0.007, 0.012))
        dec.append(decal(surf, 'taillight', M['light_tail'],
                         front_ray(lambda u, v: (sx * (0.885 + 0.10 * u), 2.30 + 0.12 * v), -1), 2, 1, 0.007, 0.012))
    # front
    dec.append(decal(surf, 'grille', M['trim'], front_ray(lambda u, v: (-0.52 + 1.04 * u, 0.70 + 0.24 * v)), 8, 2, 0.004, 0.012))
    dec.append(decal(surf, 'grille_bar', M['chrome'], front_ray(lambda u, v: (-0.50 + 1.0 * u, 0.815 + 0.016 * v)), 8, 1, 0.016))
    dec.append(decal(surf, 'bumper_f', M['trim'], front_ray(lambda u, v: (-0.96 + 1.92 * u, 0.46 + 0.20 * v)), 10, 1, 0.006, 0.02))
    dec.append(decal(surf, 'bumper_r', M['trim'], front_ray(lambda u, v: (-0.98 + 1.96 * u, 0.44 + 0.13 * v), -1), 12, 1, 0.006, 0.02))
    # rear door windows + chevrons
    for sx in (1, -1):
        dec.append(decal(surf, 'rwin', M['glass'], front_ray(lambda u, v, sx=sx: (sx * (0.16 + 0.56 * u), 1.72 + 0.48 * v), -1), 2, 2, 0.004))
        x0, x1, y0, y1 = 0.03, 0.78, 0.66, 1.28
        rect = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        w = 0.17
        k = 0
        s = x0 + y0
        while s < x1 + y1:
            pol = clip_poly(rect, -1, -1, -s)          # x + y >= s
            pol = clip_poly(pol, 1, 1, s + w)           # x + y <= s + w
            if len(pol) >= 3:
                p2 = [(sx * a, b) for a, b in pol]
                if sx < 0:
                    p2 = list(reversed(p2))
                dec.append(poly_decal(surf, 'chev', M['stripe'] if k % 2 == 0 else M['stripe2'], p2,
                                      lambda a, b: front_ray(lambda u, v: (a, b), -1)(0, 0), 0.006))
            s += w; k += 1
    # battenburg band (2 rows of squares) + red line
    for sx in (1, -1):
        z0, z1 = 2.52, -3.12
        cell = 0.18
        nu = int(round((z0 - z1) / cell))
        dec.append(decal(surf, 'batten', M['stripe'], side_ray(sx, lambda u, v: (0.88 + 0.36 * v, z0 + (z1 - z0) * u)), nu, 2, 0.006,
                         mat2=M['stripe2'], pattern=lambda i, j: (i + j) % 2))
        dec.append(decal(surf, 'redline', M['stripe'], side_ray(sx, lambda u, v: (1.25 + 0.035 * v, 2.20 + (-3.12 - 2.20) * u)), 26, 1, 0.006))
        dec.append(decal(surf, 'roofline', M['stripe'], side_ray(sx, lambda u, v: (2.30 + 0.07 * v, 1.66 + (-3.12 - 1.66) * u)), 26, 1, 0.006))
        dec.append(side_text(surf, '112', 0.50, M['stripe'], sx, 1.80, -2.05, 0.006, 1.0, 0.05, 2))
        dec.append(side_text(surf, 'AMBULANS', 0.26, M['stripe'], sx, 1.80, -0.40, 0.006, 1.08, 0.05, 1))
        # seams
        dec += door_seams(surf, M, S, sx, 'ambulance')
    dec = [d for d in dec if d is not None]
    # right side sliding door seams
    for pts, n in (([(0.56, -0.15), (2.28, -0.15)], 6), ([(0.56, 1.10), (2.28, 1.10)], 6), ([(0.556, -0.15), (0.556, 1.10)], 6), ([(2.284, -0.15), (2.284, 1.10)], 6)):
        dec.append(side_seam(surf, M, -1, pts, n))
    # rear: door split + outer edges
    fr = lambda a, b: front_ray(lambda u, v: (a, b), -1)(0, 0)
    dec.append(line_strip(surf, 'seam', M['trim'], polyline([(0.0, R['ybot']), (0.0, R['ytop'])]), fr, 0.008, 8))
    for sx in (1, -1):
        dec.append(line_strip(surf, 'seam', M['trim'], polyline([(sx * (R['x_out'] + 0.005), R['ybot']), (sx * (R['x_out'] + 0.005), R['ytop'])]), fr, 0.006, 8))
    dec.append(line_strip(surf, 'seam', M['trim'], polyline([(-R['x_out'], R['ytop'] + 0.005), (R['x_out'], R['ytop'] + 0.005)]), fr, 0.006, 8))
    # hood text (mirrored, reads in a rear-view mirror)
    h = surf.hit(G(0, 1.10, 6.0), Vector((0, 1, 0)))
    n_g = gp(h[1]).normalized()
    t = text_mesh('AMBULANS', 0.15, M['stripe'], 1.05, 0.05, 1)
    dec.append(place_text(t, gp(h[0]) + n_g * 0.006, (1, 0, 0), n_g, mirror=True))
    # handles, mirrors, step, flashers
    for sx in (1, -1):
        small.append(handle_obj(surf, M, sx, 1.16, 1.30, M['trim']))
        small.append(mirror_obj(M, sx, 2.05, 1.70, 1.16, (0.14, 0.12, 0.30), M['trim']))
        hd = C.box('rhandle', (0.03, 0.16, 0.026), material=M['trim'], bevel_w=0.008, segs=1)
        hd.location = G(sx * 0.10, 1.20, -half - 0.03); hd.rotation_euler = (0, 0, math.pi / 2)
        C.apply_mods(hd); set_tf(hd); small.append(hd)
    small.append(bx('step', (1.30, 0.05, 0.10), (0, 0.42, -half - 0.01), M['trim'], 0.01))
    for sx in (1, -1):
        small.append(bx('flash_r', (0.12, 0.10, 0.05), (sx * 0.93, 2.50, -half - 0.005), M['siren_red' if sx > 0 else 'siren_blue'], 0.0))
        small.append(bx('flash_f', (0.16, 0.05, 0.03), (sx * 0.35, 0.78, half - 0.01), M['siren_blue'], 0.0))
        small.append(bx('flash_s', (0.05, 0.10, 0.14), (sx * 1.0, 2.50, -2.6), M['siren_red' if sx > 0 else 'siren_blue'], 0.0))
        small.append(bx('flash_s', (0.05, 0.10, 0.14), (sx * 1.0, 2.50, 0.2), M['siren_blue'], 0.0))
    return small, dec


# =============================================================== door separation
def bisect_ob(ob, planes, filt):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for co, no in planes:
        sel = [f for f in bm.faces if filt(gp(f.calc_center_median()))]
        if not sel:
            continue
        geom = set(sel)
        for f in sel:
            geom.update(f.edges); geom.update(f.verts)
        bmesh.ops.bisect_plane(bm, geom=list(geom), dist=1e-6, plane_co=G(*co), plane_no=G(*no))
    bm.to_mesh(ob.data); bm.free(); ob.data.update()


def split_by(ob, pred, name):
    """move faces with pred(center_game, face) into a new object (world coords). Returns None if none."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    mask = [pred(gp(f.calc_center_median()), f) for f in bm.faces]
    if not any(mask):
        bm.free(); return None
    me2 = ob.data.copy()
    bmesh.ops.delete(bm, geom=[f for f, m in zip(bm.faces, mask) if m], context='FACES')
    bm.to_mesh(ob.data); bm.free()
    bm = bmesh.new(); bm.from_mesh(me2)
    bmesh.ops.delete(bm, geom=[f for f, m in zip(bm.faces, mask) if not m], context='FACES')
    bm.to_mesh(me2); bm.free()
    o2 = bpy.data.objects.new(name, me2); bpy.context.scene.collection.objects.link(o2)
    o2.matrix_world = ob.matrix_world.copy()
    return o2


def side_planes(D):
    pl = [((0, 0, D['zr']), (0, 0, 1)), ((0, 0, D['zf_lo']), (0, 0, 1)), ((0, D['ybot'], 0), (0, 1, 0))]
    if D.get('ybrk'):
        pl += [((0, 0, D['zf_hi']), (0, 0, 1)), ((0, D['ybrk'], 0), (0, 1, 0))]
    return pl


def in_side_door(D, c, sx):
    return c.x * sx > D['xmin'] and D['zr'] < c.z < door_front(D, c.y) and D['ybot'] < c.y < D.get('ytop', 9.0)


def cabin_door_pred(S, D, sx):
    rows = S['cabin']; ys = [r[0] for r in rows]

    def za(k):
        cfz, crz = ring_z(S, rows[k])
        if D.get('a_div'):
            sd = side_fracs(S, crz, cfz)
            return cfz, crz + (cfz - crz) * sd[D['a_div']]
        return cfz, cfz

    def pred(c, f):
        if c.x * sx <= 0:
            return False
        i = None
        for k in range(len(ys) - 1):
            if ys[k] - 1e-4 <= c.y <= ys[k + 1] + 1e-4:
                i = k; break
        if i is None:
            return False
        if abs(c.x) < min(rows[i][3], rows[i + 1][3]) - 0.03:
            return False
        cf0, a0 = za(i); cf1, a1 = za(i + 1)
        if ys[i + 1] <= S['win_lo'] + 1e-6:
            return D['zr'] < c.z < min((cf0 + cf1) / 2, door_front(D, c.y))
        if ys[i] >= S['win_lo'] - 1e-6 and ys[i + 1] <= S['win_hi'] + 1e-6:
            return D['zr'] < c.z < (a0 + a1) / 2
        return False
    return pred


def in_rear_door(R, c, sx):
    return c.z < R['z'] and 0 < c.x * sx < R['x_out'] and R['ybot'] < c.y < R['ytop']


def rear_planes(R):
    return [((0, 0, 0), (1, 0, 0)), ((R['x_out'], 0, 0), (1, 0, 0)), ((-R['x_out'], 0, 0), (1, 0, 0)),
            ((0, R['ybot'], 0), (0, 1, 0)), ((0, R['ytop'], 0), (0, 1, 0))]


def obj_center_game(o):
    lo, hi = C.bbox_world([o])
    return gp((lo + hi) / 2)


def finish_door(name, shells, extras, M, rear=False, sx=1):
    shells = [s for s in shells if s is not None]
    shell = C.join(shells, name)
    names = [m.name for m in shell.data.materials]
    if 'interior' not in names:
        shell.data.materials.append(M['interior'])
    gl = split_by(shell, lambda c, f: shell.data.materials[f.material_index].name == 'glass', name + '_glass')
    dsrc = shell.copy(); dsrc.data = shell.data.copy(); bpy.context.scene.collection.objects.link(dsrc)
    shell.vertex_groups.new(name='shell'); shell.vertex_groups.new(name='rim')
    sol = shell.modifiers.new('sol', 'SOLIDIFY'); sol.thickness = 0.035; sol.offset = -1.0
    sol.use_rim = True; sol.use_even_offset = True
    sol.shell_vertex_group = 'shell'; sol.rim_vertex_group = 'rim'
    C.apply_mods(shell)
    gi = shell.vertex_groups['shell'].index
    inner = set(v.index for v in shell.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups))
    mats = [m.name for m in shell.data.materials]
    ii = mats.index('interior')
    for p in shell.data.polygons:
        if all(v in inner for v in p.vertices):
            p.material_index = ii
    shell.vertex_groups.clear()
    # solidify spoils the outer custom normals: copy them back from the un-solidified surface
    vg = shell.vertex_groups.new(name='outer')
    vg.add([v.index for v in shell.data.vertices if v.index not in inner], 1.0, 'REPLACE')
    dt = shell.modifiers.new('dt', 'DATA_TRANSFER')
    dt.object = dsrc; dt.use_loop_data = True; dt.data_types_loops = {'CUSTOM_NORMAL'}
    dt.loop_mapping = 'POLYINTERP_NEAREST'; dt.vertex_group = 'outer'
    C.apply_mods(shell)
    shell.vertex_groups.clear()
    bpy.data.objects.remove(dsrc); bpy.context.view_layer.update()
    parts = [shell] + ([gl] if gl else []) + [e for e in extras if e is not None]
    door = C.join(parts, name)
    # pivot on the hinge line
    vs = [gp(v.co) for v in door.data.vertices]
    ymin = min(v.y for v in vs); ymax = max(v.y for v in vs)
    if not rear:
        zmax = max(v.z for v in vs)
        xo = max(v.x * sx for v in vs if v.z > zmax - 0.15)
        P = Vector((sx * (xo - 0.015), (ymin + ymax) / 2, zmax - 0.02))
    else:
        xo = max(v.x * sx for v in vs)
        zmin = min(v.z for v in vs)
        P = Vector((sx * (xo - 0.02), (ymin + ymax) / 2, zmin + 0.02))
    Pb = G(*P)
    door.data.transform(Matrix.Rotation(PI, 4, 'X') @ Matrix.Translation(-Pb))
    door.location = Pb; door.rotation_euler = (PI, 0, 0)
    return door, P


def separate_doors(S, M, body, src, cab, small, dec):
    D = S['door']
    D['ytop'] = S['win_hi'] + 0.01
    doors = []
    for nm, sx in (('door_FL', 1), ('door_FR', -1)):
        near = lambda c, sx=sx: c.x * sx > D['xmin'] - 0.15 and D['zr'] - 0.4 < c.z < D['zf_hi'] + 0.4 and c.y > D['ybot'] - 0.3
        pl = side_planes(D)
        bisect_ob(body, pl, near)
        shells = [split_by(body, lambda c, f, sx=sx: in_side_door(D, c, sx), nm + '_lo')]
        if shells[0] is not None:
            transfer_normals(S, shells[0], src)
        bisect_ob(cab, [p for p in pl if p[1] == (0, 0, 1)], lambda c, sx=sx: near(c) and c.y < S['win_lo'])
        shells.append(split_by(cab, cabin_door_pred(S, D, sx), nm + '_cab'))
        extras = []
        for d in list(dec):
            bisect_ob(d, pl, near)
            e = split_by(d, lambda c, f, sx=sx: in_side_door(D, c, sx), nm + '_dec')
            if e is not None:
                extras.append(e)
        for o in list(small):
            c = obj_center_game(o)
            if c.x * sx > D['xmin'] and D['zr'] < c.z < D['zf_hi'] + 0.1 and c.y > D['ybot']:
                extras.append(o); small.remove(o)
        door, P = finish_door(nm, shells, extras, M, sx=sx)
        doors.append((door, P))
    R = S.get('rear')
    if R:
        for nm, sx in (('door_RL', 1), ('door_RR', -1)):
            near = lambda c: c.z < R['z'] + 0.1
            pl = rear_planes(R)
            bisect_ob(body, pl, near)
            bisect_ob(cab, pl, near)
            pred = lambda c, f, sx=sx: in_rear_door(R, c, sx)
            shells = [split_by(body, pred, nm + '_lo'), split_by(cab, pred, nm + '_cab')]
            if shells[0] is not None:
                transfer_normals(S, shells[0], src)
            extras = []
            for d in list(dec):
                bisect_ob(d, pl, near)
                e = split_by(d, pred, nm + '_dec')
                if e is not None:
                    extras.append(e)
            for o in list(small):
                c = obj_center_game(o)
                if in_rear_door(R, c, sx) or (c.z < R['z'] and 0 < c.x * sx < R['x_out'] and R['ybot'] < c.y < R['ytop']):
                    extras.append(o); small.remove(o)
            door, P = finish_door(nm, shells, extras, M, rear=True, sx=sx)
            doors.append((door, P))
    dec[:] = [d for d in dec if len(d.data.polygons) > 0]
    transfer_normals(S, body, src)
    return doors


# =============================================================== build
def build(kind):
    C.reset(); C._MATS.clear()
    S = {'dolmus': VAN, 'ambulance': AMB}.get(kind, SEDAN)
    M = make_mats(kind)
    body, src = lower_body(S, M)
    cab, headliner = cabin(S, M)
    if kind == 'ambulance':
        small, dec = amb_details(S, M, body, cab)
    else:
        small, dec = details(S, M, kind, body, cab)
    if kind == 'police':
        dec += police_extras(S, M, body, cab)
    doors = separate_doors(S, M, body, src, cab, small, dec)
    bpy.data.objects.remove(src); bpy.context.view_layer.update()
    inner, wc = interior(S, M, kind)
    steer = steering_wheel(M, wc, S['tilt'])
    if os.environ.get('VDEBUG'):
        from collections import defaultdict
        acc = defaultdict(int)
        for o in [body, cab, headliner] + small + dec + inner:
            acc[o.name.split('.')[0]] += C.tri_count(o)
            lo_, hi_ = C.bbox_world([o])
            if hi_.z > 2.64 or abs(hi_.y) > 3.25 or abs(lo_.y) > 3.25:
                print('DBG extent', o.name, tuple(round(v, 3) for v in lo_), tuple(round(v, 3) for v in hi_))
        print('DBG tris', sorted(acc.items(), key=lambda kv: -kv[1]))
    bodyo = C.join([body, cab, headliner] + small + dec + inner, 'body')
    seat = bpy.data.objects.new('seat_driver', None)
    seat.empty_display_type = 'PLAIN_AXES'; seat.empty_display_size = 0.2
    bpy.context.scene.collection.objects.link(seat)
    seat.location = G(*S['seat'])
    wheels = []
    for nm, sx, az in (('wheel_FL', 1, S['axle_f']), ('wheel_FR', -1, S['axle_f']),
                       ('wheel_RL', 1, S['axle_r']), ('wheel_RR', -1, S['axle_r'])):
        w = wheel(S, M, nm, sx)
        w.location = G(sx * S['track'], S['wheel_r'], az)
        wheels.append(w)
    roof_y = S['cabin'][-1][0]
    roof_z = (S['cabin'][-1][1] + S['cabin'][-1][2]) / 2
    extra_top = []; extra_all = []
    if kind == 'taxi':
        ts = taxi_sign(S, M, roof_y - 0.003, roof_z); extra_top.append(ts); extra_all.append(ts)
    if kind == 'police':
        lb, kids = lightbar(S, M, roof_y - 0.003, roof_z); extra_top.append(lb); extra_all += [lb] + kids
    if kind == 'ambulance':
        lb, kids = lightbar(S, M, roof_y - 0.003, 1.02, width=1.50, kid_w=0.68, depth=0.30); extra_top.append(lb); extra_all += [lb] + kids
    door_objs = [d for d, _ in doors]
    tops = [bodyo] + wheels + door_objs + [steer, seat] + extra_top
    allo = [bodyo] + wheels + door_objs + [steer, seat] + extra_all
    lo, hi = C.bbox_world([o for o in allo if o.type == 'MESH'])
    off = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
    for o in tops:
        o.location += off
    bpy.context.view_layer.update()
    # body origin at axle height / car centre, then parent the movable parts
    O = G(0, S['wheel_r'], 0)
    bodyo.data.transform(Matrix.Translation(bodyo.location - O))
    bodyo.location = O
    bpy.context.view_layer.update()
    for o in door_objs + [steer, seat] + extra_top:
        mw = o.matrix_world.copy()
        o.parent = bodyo
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_world = mw
    bpy.context.view_layer.update()
    tris = sum(C.tri_count(o) for o in allo if o.type == 'MESH')
    lo, hi = C.bbox_world([o for o in allo if o.type == 'MESH'])
    print('BUILD', kind, 'tris', tris, 'bbox', tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi))
    for o in allo:
        if o.type == 'MESH':
            print('  part', o.name, C.tri_count(o))
    path = '%s/%s.glb' % (C.OUT_DIR, kind)
    C.export_glb(path, allo)
    previews(kind, S, bodyo, door_objs, seat)
    j = C.verify(path)
    check_json(j)


# =============================================================== previews / checks
def mannequin(seat):
    """stand-in driver (not exported): hip +0.50, thighs forward, grips at (+-0.18, 0.95, 0.42), head top +1.29"""
    sk = C.mat('__skin', (0.7, 0.45, 0.33), roughness=0.6)
    base = gp(seat.matrix_world.translation)
    B = lambda p: tuple(Vector(p) + base)
    objs = []
    r20 = math.radians(20)
    neck = (0, 0.50 + 0.52 * math.cos(r20), -0.52 * math.sin(r20))
    objs.append(cyl('__m', B((0, 0.48, 0)), B(neck), 0.13, sk))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.105, location=G(*B((0, 1.185, -0.23))))
    hd = bpy.context.active_object; hd.data.materials.append(sk); objs.append(hd)
    for s in (1, -1):
        objs.append(cyl('__m', B((s * 0.09, 0.50, 0)), B((s * 0.11, 0.55, 0.42)), 0.07, sk))
        objs.append(cyl('__m', B((s * 0.11, 0.55, 0.42)), B((s * 0.12, 0.09, 0.50)), 0.05, sk))
        objs.append(cyl('__m', B((s * 0.12, 0.05, 0.46)), B((s * 0.12, 0.05, 0.70)), 0.045, sk))
        sh = (s * 0.19, 0.97, -0.16); el = (s * 0.24, 0.80, 0.12); gr = (s * 0.18, 0.95, 0.42)
        objs.append(cyl('__m', B(sh), B(el), 0.045, sk))
        objs.append(cyl('__m', B(el), B(gr), 0.038, sk))
    return objs


def set_door(d, a):
    d.rotation_mode = 'QUATERNION'
    d.rotation_quaternion = Quaternion((1, 0, 0), PI) @ Quaternion((0, 0, 1), a)


def previews(kind, S, bodyo, doors, seat):
    P = C.PREV_DIR
    big = kind in ('dolmus', 'ambulance')
    tgt = (0, 0, 0.7 if not big else 1.2)
    dist = 9.0 if not big else 12.5
    C.preview('%s/%s_34.png' % (P, kind), target=tgt, dist=dist, azim=40, elev=18)
    C.preview('%s/%s_rear.png' % (P, kind), target=tgt, dist=dist, azim=145, elev=20)
    C.preview('%s/%s_side.png' % (P, kind), target=tgt, dist=dist, azim=90, elev=4)
    man = mannequin(seat)
    for d in doors:
        set_door(d, 1.1 if d.name.endswith('L') else -1.1)
    bpy.context.view_layer.update()
    C.preview('%s/%s_open.png' % (P, kind), target=tgt, dist=dist, azim=55, elev=22)
    if 'rear' in S:
        C.preview('%s/%s_open_rear.png' % (P, kind), target=tgt, dist=dist, azim=150, elev=18)
    st = gp(seat.matrix_world.translation)
    C.preview('%s/%s_interior.png' % (P, kind), target=G(st.x, st.y + 0.75, st.z + 0.1), dist=3.0 if not big else 3.6, azim=80, elev=12, lens=35)
    # fit check: side view with the left door hidden
    for d in doors:
        if d.name == 'door_FL':
            d.hide_render = True
    C.preview('%s/%s_fit.png' % (P, kind), target=G(st.x, st.y + 0.75, st.z + 0.15), dist=3.2 if not big else 3.6, azim=90, elev=2, lens=40)
    for d in doors:
        d.hide_render = False
        set_door(d, 0.0)
    for o in man:
        bpy.data.objects.remove(o)


def qmul(a, b):
    ax, ay, az, aw = a; bx_, by, bz, bw = b
    return (aw * bx_ + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx_,
            aw * bz + ax * by - ay * bx_ + az * bw, aw * bw - ax * bx_ - ay * by - az * bz)


def qrot(q, v):
    x, y, z, w = q
    qv = qmul(qmul(q, (v[0], v[1], v[2], 0.0)), (-x, -y, -z, w))
    return Vector(qv[:3])


def check_json(j):
    nodes = j['nodes']
    byname = {n.get('name'): i for i, n in enumerate(nodes)}
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []):
            parent[c] = i
    def world_T(i):
        n = nodes[i]
        t = Vector(n.get('translation', [0, 0, 0]))
        q = tuple(n.get('rotation', [0, 0, 0, 1]))
        if i in parent:
            pt, pq = world_T(parent[i])
            return pt + qrot(pq, t), qmul(pq, q)
        return t, q
    print('CHECK hierarchy')
    for i, n in enumerate(nodes):
        if i not in parent:
            def pr(k, d):
                nn = nodes[k]
                t, q = world_T(k)
                print('   ' + '  ' * d + '%s  world_t=(%.3f, %.3f, %.3f) rot=%s' % (nn.get('name'), t.x, t.y, t.z,
                      [round(v, 4) for v in nn.get('rotation', [0, 0, 0, 1])]))
                for c in nn.get('children', []):
                    pr(c, d + 1)
            pr(i, 0)
    for nm in ('door_FL', 'door_FR', 'door_RL', 'door_RR'):
        if nm not in byname:
            continue
        i = byname[nm]; n = nodes[i]
        acc = j['accessors'][j['meshes'][n['mesh']]['primitives'][0]['attributes']['POSITION']]
        # gather bounds over all primitives
        lo = [1e9] * 3; hi = [-1e9] * 3
        for pr_ in j['meshes'][n['mesh']]['primitives']:
            a = j['accessors'][pr_['attributes']['POSITION']]
            lo = [min(lo[k], a['min'][k]) for k in range(3)]; hi = [max(hi[k], a['max'][k]) for k in range(3)]
        t, q = world_T(i)
        # far edge from the hinge in local coords: the point with the largest |local offset| horizontally
        cands = [Vector((x, (lo[1] + hi[1]) / 2, z)) for x in (lo[0], hi[0]) for z in (lo[2], hi[2])]
        far = max(cands, key=lambda p: math.hypot(p.x, p.z))
        closed = t + qrot(q, far)
        for a in (1.1, -1.1):
            qy = (0.0, math.sin(a / 2), 0.0, math.cos(a / 2))
            op = t + qrot(qmul(q, qy), far)
            print('CHECK %s rot.y=%+.1f far edge closed (%.2f, %.2f) -> open (%.2f, %.2f)  outward=%s' %
                  (nm, a, closed.x, closed.z, op.x, op.z,
                   (abs(op.x) > abs(closed.x) + 0.2) if nm in ('door_FL', 'door_FR') else (op.z < closed.z - 0.2)))
    if 'steering' in byname:
        t, q = world_T(byname['steering'])
        print('CHECK steering centre (%.3f, %.3f, %.3f) local+Z world=%s' % (t.x, t.y, t.z, tuple(round(v, 3) for v in qrot(q, (0, 0, 1)))))
    if 'seat_driver' in byname:
        t, q = world_T(byname['seat_driver'])
        print('CHECK seat_driver (%.3f, %.3f, %.3f)' % (t.x, t.y, t.z))


if __name__ == '__main__':
    kinds = ARGS if ARGS and ARGS[0] != 'all' else ['car', 'taxi', 'police', 'dolmus', 'ambulance']
    for k in kinds:
        build(k)
