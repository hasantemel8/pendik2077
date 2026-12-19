"""Gövde içi anatomi (kitap ölçüleri) → models/anatomy.glb + models/anatomy_vol.bin (2 mm etiket hacmi).

Oyun koordinatı (procedures.js hastası): x<0 hastanın SAĞI, y yukarı (masa 0, ön yüz +y), z baş(-)/ayak(+), metre.
Gövde elipsoidi merkez (0,0.11,0) yarıçap (0.2,0.12,0.36); pelvis (0,0.1,0.3) (0.19,0.1,0.16).
Ölçüler (Reardon Pocket Atlas of Emergency US, Gray's, standart radyoloji normalleri):
  karaciğer sağ lob kraniokaudal ~15 cm, AP ~12 cm · safra kesesi 7-10 x 3-4 cm, duvar <3 mm
  böbrek 10-12 x 5-6 x 3-4 cm, üst kutup mediale+arkaya eğik, sağ böbrek ~1.5 cm aşağıda
  dalak 12 x 7 x 4 cm, 9-11. kaburgalar altında · aort çapı ~2 cm, bifurkasyon göbek (L4)
  VCİ aortun sağında · pankreas başı VCİ önünde, kuyruğu dalak hilusunda · mesane dolu ~400 ml
Çalıştır: blender -b -P tools/blender/anatomy.py
"""
import bpy, bmesh, math, os, sys, json, gzip
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
from common import G, reset

ROOT = 'C:/Users/Monster/Desktop/acilde-bir-gun'
reset()

# ------------------------------------------------------------ yardımcılar
def ell(c, r, d=None, seg=40):
    """c,r oyun koordinatında; d verilirse r[2] (uzun eksen) bu yöne döner."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1)
    o = bpy.context.active_object
    o.scale = (r[0], r[2], r[1])                      # blender X=oyun x, Y=oyun z, Z=oyun y
    if d is not None:
        bd = Vector((d[0], -d[2], d[1])).normalized()
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(bd)
    o.location = G(*c)
    return o

def seg_ell(a, b, rx, ry):
    """a→b uzanan elipsoid (kapsül benzeri)."""
    a, b = Vector(a), Vector(b); c = (a + b) / 2; L = (b - a).length / 2
    return ell(tuple(c), (rx, ry, L), tuple(b - a))

def tube(pts, r, name):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): v = G(*p); sp.points[i].co = (v.x, v.y, v.z, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); return bpy.context.active_object

def apply_all(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def union(parts, name, minus=(), voxel=0.003, smooth=6):
    """parçaları birleştir (voxel remesh) → organik tek yüzey; minus: çıkarılacak elipsoidler."""
    for p in list(parts) + list(minus): apply_all(p)
    base = parts[0]
    for p in parts[1:]:
        m = base.modifiers.new('u', 'BOOLEAN'); m.operation = 'UNION'; m.object = p; m.solver = 'EXACT'
        bpy.context.view_layer.objects.active = base; bpy.ops.object.modifier_apply(modifier=m.name); bpy.data.objects.remove(p)
    for p in minus:
        m = base.modifiers.new('d', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = p; m.solver = 'EXACT'
        bpy.context.view_layer.objects.active = base; bpy.ops.object.modifier_apply(modifier=m.name); bpy.data.objects.remove(p)
    m = base.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    bpy.context.view_layer.objects.active = base; bpy.ops.object.modifier_apply(modifier=m.name)
    if smooth:
        m = base.modifiers.new('s', 'SMOOTH'); m.factor = 0.6; m.iterations = smooth; bpy.ops.object.modifier_apply(modifier=m.name)
    base.name = name; return base

O = {}   # ad → obje

# ------------------------------------------------------------ KARACİĞER (sağ lob büyük, sol lob epigastrede ince)
O['karaciger'] = union([
    ell((-0.075, 0.135, -0.145), (0.085, 0.066, 0.075)),            # sağ lob kubbesi
    ell((-0.1, 0.122, -0.08), (0.055, 0.05, 0.05)),                 # sağ lob alt ucu (Riedel'e doğru)
    seg_ell((-0.04, 0.16, -0.16), (0.07, 0.18, -0.19), 0.03, 0.022), # sol lob
    ell((-0.005, 0.165, -0.165), (0.05, 0.035, 0.05)),
], 'karaciger', minus=[
    ell((-0.1, 0.05, -0.075), (0.045, 0.04, 0.06)),                 # böbrek izi (arka-alt yüz)
    ell((0.03, 0.075, -0.12), (0.05, 0.045, 0.07)),                 # VCİ/omurga önü
])

# ------------------------------------------------------------ SAFRA KESESİ (fundus karaciğer alt kenarında, boyun hilusa)
gb_f, gb_n = (-0.07, 0.158, -0.045), (-0.045, 0.142, -0.1)
O['safra'] = union([ell(gb_f, (0.017, 0.015, 0.02)), seg_ell(gb_f, gb_n, 0.013, 0.012), ell(gb_n, (0.008, 0.008, 0.012))], 'safra', voxel=0.002, smooth=4)

# ------------------------------------------------------------ BÖBREKLER (fasulye: medial hilus çukuru, sinüs yağı)
def kidney(top, bot, side, name):
    t, b = Vector(top), Vector(bot); c = (t + b) / 2
    k = seg_ell(top, bot, 0.026, 0.02)
    hil = ell(tuple(c + Vector((0.03 * -side, 0.006, 0))), (0.014, 0.012, 0.022))
    O[name] = union([k], name, minus=[hil], voxel=0.002, smooth=4)
    O[name + '_sinus'] = union([seg_ell(tuple(c + (t - c) * 0.6 + Vector((0.006 * -side, 0, 0))), tuple(c + (b - c) * 0.6 + Vector((0.006 * -side, 0, 0))), 0.01, 0.008)], name + '_sinus', voxel=0.002, smooth=3)
kidney((-0.08, 0.058, -0.115), (-0.108, 0.072, -0.01), -1, 'sagbobrek')
kidney((0.075, 0.062, -0.14), (0.1, 0.074, -0.035), 1, 'solbobrek')

# ------------------------------------------------------------ DALAK (sol üst, posterolateral hilal)
O['dalak'] = union([seg_ell((0.105, 0.075, -0.19), (0.13, 0.115, -0.1), 0.03, 0.04)], 'dalak', minus=[ell((0.075, 0.105, -0.14), (0.04, 0.05, 0.07))], voxel=0.0025)

# ------------------------------------------------------------ PANKREAS (baş VCİ önünde, kuyruk dalak hilusunda) ve MİDE
O['pankreas'] = union([ell((-0.03, 0.118, -0.07), (0.02, 0.014, 0.024)), seg_ell((-0.02, 0.123, -0.075), (0.05, 0.123, -0.095), 0.009, 0.01),
                       seg_ell((0.05, 0.12, -0.095), (0.095, 0.11, -0.125), 0.008, 0.009)], 'pankreas', voxel=0.0025)
O['mide'] = union([seg_ell((0.02, 0.165, -0.12), (0.075, 0.16, -0.2), 0.04, 0.03), ell((0.045, 0.17, -0.1), (0.035, 0.025, 0.03))], 'mide', voxel=0.003)

# ------------------------------------------------------------ KALP (taban sağ-arka-üst, apeks sol-ön-alt) + boşluklar
hb, ha = Vector((-0.01, 0.1, -0.295)), Vector((0.065, 0.15, -0.225)); hax = (ha - hb).normalized()
O['kalp'] = union([seg_ell(tuple(hb), tuple(ha), 0.05, 0.043), ell(tuple(hb + Vector((0, -0.004, -0.005))), (0.045, 0.035, 0.035))], 'kalp', voxel=0.0025)
O['kalpboslugu'] = union([
    seg_ell(tuple(hb + hax * 0.025 + Vector((0.008, -0.004, 0))), tuple(ha - hax * 0.02), 0.019, 0.017),   # sol ventrikül
    seg_ell(tuple(hb + hax * 0.03 + Vector((-0.012, 0.022, 0))), tuple(ha - hax * 0.035 + Vector((-0.012, 0.012, 0))), 0.022, 0.009),  # sağ ventrikül (önde, hilal)
    ell(tuple(hb + Vector((0.008, -0.018, -0.006))), (0.02, 0.014, 0.016)),   # sol atriyum (arkada)
    ell(tuple(hb + Vector((-0.03, 0.002, 0.004))), (0.016, 0.017, 0.02)),     # sağ atriyum
], 'kalpboslugu', voxel=0.002, smooth=3)

# ------------------------------------------------------------ DAMARLAR
O['aort'] = tube([(0.005, 0.105, -0.3), (0.012, 0.1, -0.24), (0.012, 0.1, -0.1), (0.012, 0.1, 0.0), (0.012, 0.098, 0.03)], 0.0115, 'aort')
O['iliak'] = tube([(0.012, 0.098, 0.028), (0.045, 0.09, 0.12), (0.07, 0.085, 0.22)], 0.0065, 'iliak')
O['iliak2'] = tube([(0.012, 0.098, 0.028), (-0.025, 0.09, 0.12), (-0.055, 0.085, 0.22)], 0.0065, 'iliak2')
O['vci'] = tube([(-0.024, 0.1, 0.03), (-0.026, 0.1, -0.1), (-0.028, 0.105, -0.2), (-0.015, 0.11, -0.27)], 0.0105, 'vci')
O['damar'] = tube([(-0.026, 0.11, -0.2), (-0.1, 0.15, -0.14)], 0.0045, 'damar')
for i, p in enumerate([[(-0.026, 0.11, -0.2), (-0.05, 0.17, -0.12)], [(-0.026, 0.11, -0.2), (0.02, 0.165, -0.17)], [(-0.03, 0.115, -0.09), (-0.11, 0.135, -0.1)], [(-0.03, 0.115, -0.09), (-0.03, 0.118, -0.065)]]):
    O[f'damar{i}'] = tube(p, 0.004 if i < 2 else 0.006, f'damar{i}')

# ------------------------------------------------------------ KEMİKLER: omurga, kaburgalar, sternum, pelvis
verts = []
z = -0.34
while z < 0.22:
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.022 + 0.004 * max(0, z) / 0.2, depth=0.026, location=G(0, 0.055, z + 0.013), rotation=(math.pi / 2, 0, 0))
    verts.append(bpy.context.active_object); z += 0.034
for v in verts: apply_all(v)
bpy.ops.object.select_all(action='DESELECT')
for v in verts: v.select_set(True)
bpy.context.view_layer.objects.active = verts[0]; bpy.ops.object.join(); O['omurga'] = bpy.context.active_object; O['omurga'].name = 'omurga'

ribs = []
for k in range(11):
    z0 = -0.335 + 0.03 * k
    for side in (-1, 1):
        pts = []
        for i in range(40):
            ph = 0.12 + i * (math.pi - 0.12) / 39
            zz = z0 + 0.09 * ph / math.pi
            q = max(0.05, 1 - (zz / 0.36) ** 2) ** 0.5
            x = side * 0.2 * 0.9 * q * math.sin(ph); y = 0.11 - 0.12 * 0.9 * q * math.cos(ph)
            if ph > 1.6 and (abs(x) < 0.03 or zz > -0.06 + abs(x) * 0.45): break   # sternuma ya da kosta kavsine ulaştı
            pts.append((x, y, zz))
        if len(pts) > 3: ribs.append(tube(pts, 0.0055, f'kaburga{k}{side}'))
bpy.ops.object.select_all(action='DESELECT')
for r in ribs: r.select_set(True)
bpy.context.view_layer.objects.active = ribs[0]; bpy.ops.object.join(); O['kaburga'] = bpy.context.active_object; O['kaburga'].name = 'kaburga'
O['sternum'] = union([seg_ell((0, 0.218, -0.36), (0, 0.214, -0.215), 0.018, 0.007)], 'sternum', voxel=0.002, smooth=2)
O['pelviskemik'] = union([seg_ell((0.12, 0.1, 0.2), (0.14, 0.075, 0.3), 0.012, 0.05), seg_ell((-0.12, 0.1, 0.2), (-0.14, 0.075, 0.3), 0.012, 0.05),
                          seg_ell((0.1, 0.06, 0.33), (0.02, 0.1, 0.4), 0.01, 0.01), seg_ell((-0.1, 0.06, 0.33), (-0.02, 0.1, 0.4), 0.01, 0.01)], 'pelviskemik', voxel=0.003)

# ------------------------------------------------------------ MESANE (dolu, pubis arkasında)
O['mesane'] = union([ell((0, 0.125, 0.315), (0.05, 0.036, 0.045)), ell((0, 0.11, 0.33), (0.04, 0.03, 0.04))], 'mesane', voxel=0.0025)

# ------------------------------------------------------------ ETİKET HACMİ
LAB = ['bos', 'karaciger', 'safra', 'sagbobrek', 'sagbobrek_sinus', 'solbobrek', 'solbobrek_sinus', 'dalak', 'kalp', 'kalpboslugu', 'aort', 'vci', 'damar',
       'omurga', 'kaburga', 'sternum', 'mesane', 'pelviskemik', 'pankreas', 'mide', 'morison', 'morison_ic', 'splenorenal', 'splenorenal_ic', 'douglas',
       'perikard_ic', 'perikard_dis', 'safraduvar', 'safra_dis1', 'safra_dis2', 'perirenal']
ID = {k: i for i, k in enumerate(LAB)}
H = 0.002; X0, Y0, Z0 = -0.2, 0.0, -0.36; NX, NY, NZ = 200, 120, 400
vol = np.zeros((NZ, NY, NX), np.uint8)
zs = Z0 + (np.arange(NZ) + 0.5) * H

def fill(o, lab, only_empty=False):
    dg = bpy.context.evaluated_depsgraph_get(); oe = o.evaluated_get(dg); me = oe.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world); bvh = BVHTree.FromBMesh(bm)
    xs = [v.co.x for v in bm.verts]; zz = [v.co.z for v in bm.verts]; ys = [-v.co.y for v in bm.verts]   # blender z = oyun y, -blender y = oyun z
    bm.free(); oe.to_mesh_clear()
    ix0, ix1 = max(0, int((min(xs) - X0) / H) - 1), min(NX, int((max(xs) - X0) / H) + 2)
    iy0, iy1 = max(0, int((min(zz) - Y0) / H) - 1), min(NY, int((max(zz) - Y0) / H) + 2)
    zmin, zmax = min(ys) - 0.01, max(ys) + 0.01
    for ix in range(ix0, ix1):
        gx = X0 + (ix + 0.5) * H
        for iy in range(iy0, iy1):
            gy = Y0 + (iy + 0.5) * H
            # oyun z boyunca ışın (blender -y): tüm kesişimleri topla, çift-tek kuralıyla doldur
            org = Vector((gx, -zmin, gy)); dr = Vector((0, -1, 0)); hits = []; dist = zmax - zmin
            while True:
                loc, nrm, idx, d = bvh.ray_cast(org, dr, dist)
                if loc is None: break
                hits.append(-loc.y); org = loc + dr * 1e-5; dist -= d + 1e-5
                if len(hits) > 40: break
            for a, b in zip(hits[0::2], hits[1::2]):
                k0, k1 = max(0, int(math.ceil((a - Z0) / H - 0.5))), min(NZ, int(math.floor((b - Z0) / H - 0.5)) + 1)
                if k1 > k0:
                    seg = vol[k0:k1, iy, ix]
                    if only_empty: seg[seg == 0] = lab
                    else: seg[:] = lab
    print('  ', o.name, int((vol == lab).sum()), 'voxel', flush=True)

ORDER = ['karaciger', 'dalak', 'pankreas', 'mide', 'sagbobrek', 'sagbobrek_sinus', 'solbobrek', 'solbobrek_sinus', 'kalp', 'kalpboslugu', 'safra', 'mesane',
         'damar', 'damar0', 'damar1', 'damar2', 'damar3', 'vci', 'aort', 'iliak', 'iliak2', 'omurga', 'kaburga', 'sternum', 'pelviskemik']
for k in ORDER:
    lab = ID['damar'] if k.startswith('damar') else ID['aort'] if k.startswith('iliak') else ID[k]
    fill(O[k], lab)

def dil(mask, n):
    m = mask.copy()
    for _ in range(n):
        e = m.copy()
        e[1:] |= m[:-1]; e[:-1] |= m[1:]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]; e[:, :, 1:] |= m[:, :, :-1]; e[:, :, :-1] |= m[:, :, 1:]
        m = e
    return m
empty = vol == 0
L, RK, LK, SP, HE, GB, BL = (vol == ID[k] for k in ['karaciger', 'sagbobrek', 'solbobrek', 'dalak', 'kalp', 'safra', 'mesane'])
RK |= vol == ID['sagbobrek_sinus']; LK |= vol == ID['solbobrek_sinus']; HE |= vol == ID['kalpboslugu']
# potansiyel boşluklar (normalde ince parlak arayüz; travmada sıvı dolar)
vol[empty & dil(L, 4) & dil(RK, 5)] = ID['morison']
vol[(vol == ID['morison']) & dil(L, 2) & dil(RK, 2)] = ID['morison_ic']
empty = vol == 0
vol[empty & dil(SP, 4) & dil(LK, 5)] = ID['splenorenal']
vol[(vol == ID['splenorenal']) & dil(SP, 2) & dil(LK, 2)] = ID['splenorenal_ic']
empty = vol == 0
yy = (np.arange(NY) + 0.5) * H
post = (yy < 0.118)[None, :, None] & (zs > 0.3)[:, None, None]
vol[empty & dil(BL, 7) & post] = ID['douglas']
empty = vol == 0
pi_ = dil(HE, 3) & ~HE; vol[(empty | (vol == ID['karaciger'])) & pi_ & (vol != ID['kalp'])] = ID['perikard_ic']
empty = vol == 0
vol[empty & dil(HE, 4) & ~dil(HE, 3)] = ID['perikard_dis']
# safra kesesi: dış 1 voksel = duvar; dışında iki kabuk (kolesistitte kalın duvar + perikolesistik sıvı)
inner = GB & ~dil(~GB, 1); vol[GB & ~inner] = ID['safraduvar']
d1 = dil(GB, 2) & ~GB; d2 = dil(GB, 3) & ~dil(GB, 2)
vol[d1 & ((vol == 0) | (vol == ID['karaciger']))] = ID['safra_dis1']
vol[d2 & ((vol == 0) | (vol == ID['karaciger']))] = ID['safra_dis2']
vol[(vol == 0) & dil(RK | LK, 4)] = ID['perirenal']
for k in LAB[1:]: print(f'{k:16s} {int((vol == ID[k]).sum())}')

os.makedirs(ROOT + '/models', exist_ok=True)
with gzip.open(ROOT + '/models/anatomy_vol.bin.gz', 'wb', compresslevel=9) as f: f.write(vol.tobytes())
meta = {'h': H, 'x0': X0, 'y0': Y0, 'z0': Z0, 'nx': NX, 'ny': NY, 'nz': NZ, 'labels': LAB,
        'landmarks': {'gb_fundus': gb_f, 'gb_neck': gb_n, 'heart_base': tuple(hb), 'heart_apex': tuple(ha)}}
json.dump(meta, open(ROOT + '/models/anatomy_vol.json', 'w'), indent=1)

# ------------------------------------------------------------ GLB (anatomi görünümü + cerrahi)
COL = {'karaciger': (0.45, 0.12, 0.08), 'safra': (0.2, 0.55, 0.15), 'sagbobrek': (0.55, 0.2, 0.12), 'solbobrek': (0.55, 0.2, 0.12), 'sagbobrek_sinus': (0.9, 0.8, 0.4), 'solbobrek_sinus': (0.9, 0.8, 0.4),
       'dalak': (0.4, 0.08, 0.2), 'pankreas': (0.85, 0.65, 0.4), 'mide': (0.8, 0.5, 0.45), 'kalp': (0.6, 0.06, 0.08), 'kalpboslugu': (0.35, 0.0, 0.02), 'aort': (0.8, 0.05, 0.05), 'iliak': (0.8, 0.05, 0.05), 'iliak2': (0.8, 0.05, 0.05),
       'vci': (0.15, 0.15, 0.55), 'omurga': (0.9, 0.87, 0.78), 'kaburga': (0.9, 0.87, 0.78), 'sternum': (0.9, 0.87, 0.78), 'pelviskemik': (0.9, 0.87, 0.78), 'mesane': (0.85, 0.75, 0.3)}
for k, o in O.items():
    c = COL.get(k, (0.3, 0.2, 0.6))
    m = bpy.data.materials.new('m_' + k); m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = 0.45
    o.data.materials.clear(); o.data.materials.append(m)
    if o.type == 'MESH' and len(o.data.polygons) > 6000:
        d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = max(0.08, 6000 / len(o.data.polygons))
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=d.name)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()
bpy.ops.object.select_all(action='DESELECT')
for k, o in O.items(): o.name = k; o.select_set(True)   # yalnız organlar (boolean artığı küreler hariç)
bpy.ops.export_scene.gltf(filepath=ROOT + '/models/anatomy.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_draco_mesh_compression_enable=False)
print('OK', os.path.getsize(ROOT + '/models/anatomy.glb'), os.path.getsize(ROOT + '/models/anatomy_vol.bin.gz'))
