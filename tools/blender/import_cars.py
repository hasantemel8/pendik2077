# Dışarıdan gelen araç GLB'lerini oyun gövdesine (skin) çevirir.
# - marka arması / logo parçalarını ve dokudaki yazıları siler (oyunda gerçek marka yok)
# - modelin kendi tekerleklerini çıkarır; aks konumu ve lastik yarıçapını ölçüp JSON'a yazar (oyun kendi tekerleğini takar)
# - önü glTF +Z (Blender -Y) olacak şekilde döndürür, istenen boya ölçekler, tabanı lastik altına (y=0) oturtur
# - gövde malzemesini 'paint' adlandırır (oyun her araca kendi rengini verir), ağır modeli sadeleştirir
# Kullanım: blender -b --factory-startup -P import_cars.py -- <girdi.glb> <çıktı.glb> <ayar adı>
import bpy, bmesh, sys, json, math, mathutils, os
from mathutils.bvhtree import BVHTree

CFG = {
    # forward: modelin önünün baktığı Blender ekseni; length: hedef boy (m)
    'lux': dict(forward='+Y', length=4.70, wheel_mats=['mat_0000_rotor_j', 'Material.012', 'mat_0001_tire_j'],
                paint=['Material.011', 'Material.005'], drop_mats=['Material'], decimate=None,   # 'Material': ızgara arması
                tex_blackout={'Image_4': [(33, 85, 122, 107)]},
                drop_faces=[('mat_0003_chrom', -0.42, 0.42, 2.15, 2.7, 0.48, 0.82)]),   # ızgaradaki halka + çapraz çubuk   # bagajdaki marka yazısı
    'coupe': dict(forward='+X', length=4.49, wheel_mats=['wheel.001', 'tire', 'rotor0'],
                  paint=['skin_0.001'], drop_mats=['badges.001'], drop_name_mats=['dam'], decimate=None, tex_blackout={}),
    'panel': dict(forward='-Y', length=5.55, wheel_mats=None, paint=['Car_Paint'],
                  drop_mats=['MetalOrnamental_Blue_R0.5'], decimate=0.3, tex_blackout={},
                # (malzeme öneki, merkez kutusu xmin,xmax,ymin,ymax,zmin,zmax, en büyük boyut): ön/arka arma halkası ve arka model yazısı
                drop_boxes=[('Metal_Chrome', -0.3, 0.3, -3.1, -2.6, 0.5, 1.3, 0.45), ('Plastic_Black', -0.2, 0.2, -3.0, -2.8, 0.85, 1.03, 0.3), ('Metal_Chrome', -1.2, 1.2, 2.25, 2.6, 0.4, 2.0, 0.6)]),
}

# kullanıcının kendi ürettiği modeller (3d modelle/outputs/araclar): tekerlekler 'teker_*' adlı, önü glTF +Z
CFG['klasik'] = dict(forward='-Y', length=4.11, wheel_mats=None, wheel_names='teker_', paint=['paint'],
                     drop_mats=['stickers', 'license'], decimate=0.45, tex_blackout={})
CFG['bozkurt'] = dict(forward='-Y', length=5.6, wheel_mats=None, wheel_names='teker_', paint=['RaptorPaaint'],
                      drop_mats=['Logo', 'Logo_D'], decimate=0.45, tex_blackout={})
CFG['ruzgar'] = dict(forward='-Y', length=4.29, wheel_mats=['tire', 'tire_side', 'material_48', 'rimbolt', 'rimlogo', 'brakedisk'], split_loose=True,
                     paint=['McLaren_F1_1993'], decimate=None, tex_blackout={},
                     drop_mats=['floor', 'material', 'F1_nip_logo', 'McLAREN_sidelogo', 'McLAREN_sidelogo_FBUMP', 'McLaren_logo', 'McLaren_supportlogo', 'plate_F', 'plate_R', 'door_stitch', 'F1_side'], strip_tex=['windo_F'])   # ön camdaki marka şeridi dokuda
DOORS = {'lux': (0.82, -0.28, 0.3, 1.42), 'coupe': (0.95, -0.52, 0.3, 1.3), 'klasik': (0.69, -0.44, 0.3, 1.25), 'ruzgar': (0.78, -0.42, 0.44, 1.1), 'bozkurt': (1.3, 0.14, 0.45, 1.95), 'panel': (1.62, 0.45, 0.45, 2.1)}   # ön kapı bölgesi (oyun ekseni z ileri): menteşe z, arka kenar z, alt y, üst y
DOOR_UP = set()   # yukarı açılan kapı
argv = sys.argv[sys.argv.index('--') + 1:]
src, dst, key = argv[:3]
C = CFG[key]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)

# dönüşümleri uygula (hiyerarşiyi düzleştir)
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH':
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.type == 'MESH': o.select_set(True)
bpy.context.view_layer.objects.active = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)

def mats(o): return [m.name for m in o.data.materials if m]
def wbox(o):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    if not vs: return None
    mn = mathutils.Vector(map(min, *[(v.x, v.y, v.z) for v in vs])) if len(vs) > 1 else vs[0]
    mx = mathutils.Vector(map(max, *[(v.x, v.y, v.z) for v in vs])) if len(vs) > 1 else vs[0]
    return mn, mx

obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

# 1) marka parçaları ve hasar kopyaları
dropped = 0
for o in list(obs):
    ms = mats(o)
    if any(m in C['drop_mats'] for m in ms) or any(any(t in m for t in C.get('drop_name_mats', [])) for m in ms):
        bpy.data.objects.remove(o, do_unlink=True); dropped += 1
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for (pre, x0, x1, y0, y1, z0, z1, mxs) in C.get('drop_boxes', []):
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        b = wbox(o)
        if not b or not any(m.startswith(pre) for m in mats(o)): continue
        c = (b[0] + b[1]) / 2; sz = (b[1] - b[0])
        if x0 <= c.x <= x1 and y0 <= c.y <= y1 and z0 <= c.z <= z1 and max(sz) <= mxs:
            print('DROPBOX', o.name, tuple(round(v, 2) for v in c), tuple(round(v, 2) for v in sz)); bpy.data.objects.remove(o, do_unlink=True); dropped += 1
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

for (mname, x0, x1, y0, y1, z0, z1) in C.get('drop_faces', []):
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH']:
        idx = [i for i, m in enumerate(o.data.materials) if m and m.name == mname]
        if not idx: continue
        bm = bmesh.new(); bm.from_mesh(o.data); mw = o.matrix_world
        kill = [f for f in bm.faces if f.material_index in idx and (lambda c: x0 <= c.x <= x1 and y0 <= c.y <= y1 and z0 <= c.z <= z1)(mw @ f.calc_center_median())]
        bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(o.data); bm.free(); print('DROPFACES', o.name, len(kill))
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

if C.get('split_loose'):   # dört tekerlek tek mesh'te: kopuk parçalara ayır ki köşelere göre gruplansın
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and any(m in C['wheel_mats'] for m in mats(o))]:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

# 2) tekerlekleri bul: verilen malzemeler ya da (panel) lastik gibi duran, alt köşelerdeki silindirik parçalar
if C.get('wheel_names'):
    wheels = [o for o in obs if o.name.startswith(C['wheel_names'])]
elif C['wheel_mats']:
    wheels = [o for o in obs if any(m in C['wheel_mats'] for m in mats(o))]
else:
    # gövde kutusu
    allmn = mathutils.Vector((1e9,) * 3); allmx = -allmn
    for o in obs:
        b = wbox(o)
        if b: allmn = mathutils.Vector(map(min, allmn, b[0])); allmx = mathutils.Vector(map(max, allmx, b[1]))
    H = allmx.z - allmn.z; wheels = []
    for o in obs:
        b = wbox(o)
        if not b: continue
        mn, mx = b; sz = mx - mn; cz = (mn.z + mx.z) / 2
        # aks hizasında (gövdenin alt %30'u), dış kenara yakın, yaklaşık daire kesitli (y ~ z), ince (x küçük)
        if cz < allmn.z + H * 0.3 and sz.z > 0.25 and abs(sz.y - sz.z) < 0.18 * sz.z and sz.x < 0.5 and max(abs(mn.x), abs(mx.x)) > (allmx.x - allmn.x) * 0.3:
            wheels.append(o)
print('WHEELS', len(wheels), 'dropped', dropped)

# 3) tekerlek merkezleri: (x işareti, ileri eksen) gruplaması
fa = C['forward']; ax = 'xyz'.index(fa[1].lower()); sgn = 1 if fa[0] == '+' else -1
side_ax = 1 - ax if ax in (0, 1) else 0
groups = {}
for o in wheels:
    mn, mx = wbox(o); c = (mn + mx) / 2
    k = (c[side_ax] > 0, c[ax] * sgn > 0)
    g = groups.setdefault(k, [mathutils.Vector((1e9,) * 3), -mathutils.Vector((1e9,) * 3)])
    g[0] = mathutils.Vector(map(min, g[0], mn)); g[1] = mathutils.Vector(map(max, g[1], mx))
cent = {k: ((g[0] + g[1]) / 2, (g[1].z - g[0].z) / 2, max(abs(g[0][side_ax]), abs(g[1][side_ax]))) for k, g in groups.items()}
print('GROUPS', {str(k): (tuple(round(x, 2) for x in v[0]), round(v[1], 3), round(v[2], 3)) for k, v in cent.items()})
front = [v for k, v in cent.items() if k[1]]; rear = [v for k, v in cent.items() if not k[1]]
fz = sum(v[0][ax] for v in front) / len(front) * sgn
rz = sum(v[0][ax] for v in rear) / len(rear) * sgn
rad = sum(v[1] for v in cent.values()) / len(cent)
outx = sum(v[2] for v in cent.values()) / len(cent)
groundZ = min(v[0].z - v[1] for v in cent.values())
for o in wheels: bpy.data.objects.remove(o, do_unlink=True)
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

# 4) yön + ölçek + zemin: önü Blender -Y'ye çevir, aks ortası x=0
rot = {('+Y'): math.pi, ('-Y'): 0.0, ('+X'): -math.pi / 2, ('-X'): math.pi / 2}[fa]
allmn = mathutils.Vector((1e9,) * 3); allmx = -allmn
for o in obs:
    b = wbox(o)
    if b: allmn = mathutils.Vector(map(min, allmn, b[0])); allmx = mathutils.Vector(map(max, allmx, b[1]))
L0 = (allmx - allmn)[ax]; s = C['length'] / L0
cx = (allmn + allmx) / 2
M = mathutils.Matrix.Scale(s, 4) @ mathutils.Matrix.Rotation(rot, 4, 'Z') @ mathutils.Matrix.Translation((-cx.x, -cx.y, -groundZ))
for o in obs: o.data.transform(M); o.matrix_world = mathutils.Matrix.Identity(4)
# aks konumlarını aynı dönüşümle taşı: ileri eksendeki merkez kaydırması
c_f = (fz - cx[ax] * sgn) * s; c_r = (rz - cx[ax] * sgn) * s
info = dict(f=round(c_f, 3), r0=round(c_r, 3), rad=round(rad * s, 3), x=round(outx * s, 3), len=C['length'])

# 5) aynı malzemeli parçaları birleştir (çizim çağrısı az olsun), sonra sadeleştir
bymat = {}
for o in obs:
    if len(o.data.materials) == 1 and o.data.materials[0]: bymat.setdefault(o.data.materials[0].name, []).append(o)
for name, group in bymat.items():
    if len(group) < 2: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in group: o.select_set(True)
    bpy.context.view_layer.objects.active = group[0]; bpy.ops.object.join()
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
print('MESHES', len(obs))
if C['decimate']:
    for o in obs:
        n = len(o.data.polygons)
        if n > 3000:
            md = o.modifiers.new('d', 'DECIMATE'); md.ratio = C['decimate']; md.use_collapse_triangulate = True
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
            # çökertme özel normalleri bozar: yumuşak gölgeyi açıya göre yeniden kur
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
            try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
            except Exception: pass
            try: bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
            except Exception as e: print('smooth', e)
        elif n < 20 and o.dimensions.length < 0.05:
            bpy.data.objects.remove(o, do_unlink=True)
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

# 5b) ön kapıları gövdeden kes: kapı bölgesindeki dış kabuk yüzleri (boya, cam, kol, ayna) ayrı nesne olur,
# başlangıç noktası menteşede (ön kenar) durur; oyun bu düğümü door_FL / door_FR adıyla döndürür
if key in DOORS:
    zf, zb, y0, y1 = DOORS[key]
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    BIN = 0.05; bins = {}
    for o in obs:
        for v in o.data.vertices:
            gz = -v.co.y
            if zb <= gz <= zf and y0 <= v.co.z <= y1:
                b = int(v.co.z / BIN); bins[b] = max(bins.get(b, 0), abs(v.co.x))
    def outer(z): return max(bins.get(int(z / BIN) + d, 0) for d in (-1, 0, 1))
    # büyük üçgenli gövdeler: önce kapı sınırlarından düzlemle kes (UV korunur) ki kapı tam kenarından ayrılsın
    for o in obs:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for co, no in (((0, -zf, 0), (0, 1, 0)), ((0, -zb, 0), (0, 1, 0)), ((0, 0, y0), (0, 0, 1)), ((0, 0, y1), (0, 0, 1))):
            g = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=0.0005)
        bmesh.ops.dissolve_degenerate(bm, dist=0.0004, edges=bm.edges[:])
        bm.to_mesh(o.data); bm.free()
    # yandan bakınca görünen dış yüzey: her yüzün hizasından içeri ışın at, en dıştaki isabet x'i
    trees = []
    for o in obs:
        bm = bmesh.new(); bm.from_mesh(o.data); trees.append(BVHTree.FromBMesh(bm)); bm.free()
    def skin_x(y, z, side):
        best = None
        for t in trees:
            h = t.ray_cast(mathutils.Vector((side * 4, y, z)), mathutils.Vector((-side, 0, 0)), 8)
            if h[0] is not None and (best is None or side * h[0].x > side * best): best = h[0].x
        return best
    for side, dname in ((1, 'door_FL'), (-1, 'door_FR')):
        before = set(o.name for o in bpy.context.scene.objects)
        for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('door_')]:
            bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); n = 0
            T = 0.03
            def inwin(p): return zb - T < -p.y < zf + T and y0 - T < p.z < y1 + T and p.x * side > 0
            # bağımsız parçalar (kapı paneli, kol, ayna, cam ayrı modellenmişse): tamamen pencerenin içindeyse bütün olarak kapıya
            seen = set(); whole = set()
            for f0 in bm.faces:
                if f0.index in seen: continue
                comp = []; st = [f0]; seen.add(f0.index)
                while st:
                    f = st.pop(); comp.append(f)
                    for e in f.edges:
                        for g in e.link_faces:
                            if g.index not in seen: seen.add(g.index); st.append(g)
                vs = {v for f in comp for v in f.verts}
                if len(comp) < 4000 and all(inwin(v.co) for v in vs) and max(abs(v.co.x) for v in vs) > outer(sum(v.co.z for v in vs) / len(vs)) - 0.2:
                    whole.update(f.index for f in comp)
            for f in bm.faces:
                if f.index in whole: sel = True
                else:   # büyük kabuk: yalnız TÜM köşeleri pencerede kalan dış yüzler (sınırı aşan uzun üçgenler gövdede kalır, kıymık olmaz)
                    sel = False
                    if all(inwin(v.co) for v in f.verts) and abs(f.normal.z) < 0.9:
                        c = f.calc_center_median(); hx = skin_x(c.y, c.z, side)
                        sel = hx is not None and side * c.x >= side * hx - 0.05   # dış kabuk (ya da hemen arkasındaki cam/kol)
                f.select_set(sel); n += sel
            bm.select_flush_mode(); bm.to_mesh(o.data); bm.free()
            if not n: continue
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
        parts = [o for o in bpy.context.scene.objects if o.name not in before and o.type == 'MESH']
        if not parts: print('DOOR none', dname); continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts: o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        if len(parts) > 1: bpy.ops.object.join()
        d = bpy.context.view_layer.objects.active; d.name = dname
        hy = (y0 + y1) / 2; hx = side * outer(hy)
        if key in DOOR_UP: hy = y1 - 0.12; hx = side * (outer(hy) - 0.05)   # kelebek kapı: menteşe ön camın üst köşesinde
        bpy.context.scene.cursor.location = (hx, -zf, hy)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        # tek katlı dış kabuk açılınca içten saydam görünüyordu: kalınlık ver (iç yüz de aynı malzeme/dokuyla dolu)
        md = d.modifiers.new('kalinlik', 'SOLIDIFY'); md.thickness = 0.03; md.offset = -1; md.use_rim = True; md.use_even_offset = False; md.use_quality_normals = True
        bpy.ops.object.select_all(action='DESELECT'); d.select_set(True); bpy.context.view_layer.objects.active = d; bpy.ops.object.modifier_apply(modifier='kalinlik')
        print('DOOR', dname, len(d.data.polygons), 'faces')
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']

# 6) malzemeler: gövde 'paint'; dokudaki marka yazıları karartılır
for m in bpy.data.materials:
    if m.name in C['paint'] or any(m.name.startswith(q) for q in C['paint'] if len(q) > 12): m.name = 'paint_tmp_' + m.name
for m in bpy.data.materials:
    if m.name.startswith('paint_tmp_'): m.name = 'paint' if not bpy.data.materials.get('paint') else 'paint.' + m.name[-3:]
for mn_ in C.get('strip_tex', []):   # dokusu marka taşıyan malzeme: dokuyu at, düz koyu cam yap
    m = bpy.data.materials.get(mn_)
    if m and m.use_nodes:
        for n in list(m.node_tree.nodes):
            if n.type == 'TEX_IMAGE': m.node_tree.nodes.remove(n)
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED': n.inputs['Base Color'].default_value = (0.02, 0.025, 0.03, 1); n.inputs['Alpha'].default_value = 0.75; n.inputs['Roughness'].default_value = 0.05
for img_name, rects in C['tex_blackout'].items():
    im = bpy.data.images.get(img_name)
    if not im: continue
    w, h = im.size; px = list(im.pixels)
    for (x0, y0, x1, y1) in rects:   # (sol, üst, sağ, alt) görüntü koordinatı; Blender pikselleri alttan başlar
        for y in range(y0, y1):
            yy = h - 1 - y
            for x in range(x0, x1):
                i = (yy * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = 0.02
    im.pixels[:] = px; im.update(); im.pack()

tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
info['tris'] = tri
print('INFO', json.dumps(info))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_apply=True, export_yup=True)
json.dump(info, open(os.path.splitext(dst)[0] + '.json', 'w'))
