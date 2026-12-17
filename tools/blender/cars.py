# TripoSR araç gövdelerini oyuna hazırlar (oyun boyutunda, tek seferde):
#  weld → decimate (~12k üçgen) → en küçük ayak izine hizala (uzunluk Blender -Y = oyunda +Z ön) → gerçek ölçü
#  → dokudaki koyu lastik yüzlerinden tekerlek merkezlerini bul → lastik bölgesini gövdeden kes (oyunun dönen
#  tekerlekleri oraya oturur) → 1024 JPEG doku → models/gta/car_<ad>.glb + car_<ad>.json (tekerlek yerleri)
# blender -b --factory-startup -P cars.py -- ad:uzunluk:genislik:yukseklik:onu_ters(0/1) ...
import bpy, sys, os, math, json, mathutils
SRC = 'C:/Users/Monster/Desktop/3d modelle/outputs/oyun_props'
OUT = 'C:/Users/Monster/Desktop/acilde-bir-gun/models/gta'
TRIS = 12000
args = sys.argv[sys.argv.index('--') + 1:]
for spec in args:
    name, L, Wd, H, flip = spec.split(':'); L = float(L); Wd = float(Wd); H = float(H); flip = flip == '1'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{name}/{name}.glb')
    o = [m for m in bpy.data.objects if m.type == 'MESH'][0]
    for x in bpy.data.objects: x.select_set(x == o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.object.mode_set(mode='OBJECT')
    n0 = len(o.data.polygons)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1.0, TRIS / n0); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.mesh.select_loose(); bpy.ops.mesh.delete(type='VERT'); bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.data.polygons: p.use_smooth = True
    xy = [(v.co.x, v.co.y) for v in o.data.vertices]
    def area(t):
        c, sn = math.cos(t), math.sin(t); xs = [x * c - y * sn for x, y in xy]; ys = [x * sn + y * c for x, y in xy]
        return (max(xs) - min(xs)) * (max(ys) - min(ys)), (max(xs) - min(xs)), (max(ys) - min(ys))
    best = min((math.radians(d) for d in range(-90, 90)), key=lambda t: area(t)[0])
    _, wx, wy = area(best)
    rot = best + (math.pi / 2 if wx > wy else 0)          # uzun kenar Y ekseninde
    o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, rot + (math.pi if flip else 0)); bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    vs = [v.co for v in o.data.vertices]
    mn = mathutils.Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = mathutils.Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    # TripoSR 3/4 fotoğrafta derinliği bozar: her eksen gerçek araç ölçüsüne ayrı ölçeklenir
    sx, sy, sz = Wd / (mx.x - mn.x), L / (mx.y - mn.y), H / (mx.z - mn.z)
    c = (mn + mx) / 2
    for v in o.data.vertices: v.co = mathutils.Vector(((v.co.x - c.x) * sx, (v.co.y - c.y) * sy, (v.co.z - mn.z) * sz))
    o.location = (0, 0, 0)
    # YÜZEY: TripoSR'nin marching-cubes pürüzü (buruşuk sac görüntüsü) → hacmi koruyan Laplace yumuşatma
    sm = o.modifiers.new('ls', 'LAPLACIANSMOOTH'); sm.iterations = 3; sm.lambda_factor = 0.45; sm.lambda_border = 0.0; sm.use_volume_preserve = True; sm.use_normalized = True
    bpy.ops.object.modifier_apply(modifier='ls')
    sm = o.modifiers.new('sm', 'SMOOTH'); sm.factor = 0.35; sm.iterations = 2; bpy.ops.object.modifier_apply(modifier='sm')
    # lastik tespiti: dokudan koyu ve alçak yüzler
    me = o.data; uvl = me.uv_layers.active.data
    img = None
    for mat in me.materials:
        if mat and mat.use_nodes:
            for nd in mat.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image: img = nd.image
    W, Hh = img.size; px = img.pixels[:]
    vs = [v.co for v in me.vertices]; hmax = max(v.z for v in vs); wid = max(v.x for v in vs) - min(v.x for v in vs)
    groups = {1: [], -1: []}
    for p in me.polygons:
        cz = p.center.z
        if cz > hmax * 0.42: continue
        u = sum(uvl[li].uv.x for li in p.loop_indices) / p.loop_total; w = sum(uvl[li].uv.y for li in p.loop_indices) / p.loop_total
        ix = min(W - 1, max(0, int(u * W))); iy = min(Hh - 1, max(0, int(w * Hh))); k = (iy * W + ix) * 4
        lum = 0.3 * px[k] + 0.59 * px[k + 1] + 0.11 * px[k + 2]
        if lum < 0.09 and abs(p.center.x) > wid * 0.25: groups[1 if p.center.y < 0 else -1].append(p.center.copy())
    def med(a): a = sorted(a); return a[len(a) // 2] if a else 0
    def pct(a, q): a = sorted(a); return a[min(len(a) - 1, int(len(a) * q))] if a else 0
    info = {}
    for sgn, g in groups.items():
        if len(g) < 8: continue
        zc = med([p.y for p in g]); top = pct([p.z for p in g], 0.95); r = max(0.24, min(0.42, top / 2))
        tw = pct([abs(p.x) for p in g], 0.9)
        info['front' if sgn == 1 else 'rear'] = {'z': round(-zc, 3), 'r': round(r, 3), 'x': round(tw, 3)}   # oyunda +Z = Blender -Y
    # lastik bölgesini kes (yalnız dış kısım; ortadaki taban kalır)
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in me.polygons: p.select = False
    for key, w in info.items():
        zc = -w['z']; r = w['r']
        for p in me.polygons:
            dy, dz = p.center.y - zc, p.center.z - r
            if dy * dy + dz * dz < (r * 1.08) ** 2 and abs(p.center.x) > w['x'] - 0.32: p.select = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT')
    # RENK: dokudaki leke/kir/gömülü gölgeyi kenarı koruyarak temizle (OpenCV, sistem python'u) ve yeniden yükle
    import subprocess, tempfile
    tp = os.path.join(tempfile.gettempdir(), f'car_{name}_raw.png'); cp = tp.replace('_raw', '_clean')
    img.filepath_raw = tp; img.file_format = 'PNG'; img.save()
    # cam yüzleri: kemer çizgisi ile tavan arası, yana/öne bakan yüzler → UV çokgenleri temizleyiciye
    vs = [v.co for v in me.vertices]; Hz = max(v.z for v in vs); Ly = (max(v.y for v in vs) - min(v.y for v in vs)) / 2; uvl = me.uv_layers.active.data
    # dokudaki camsı (gövdeden koyu/mavimsi) yüzler + konum → yüz komşuluğunda yumuşat → eşikle (tırtık ve adacık kalmaz)
    body_l = sorted(0.3 * px[(min(Hh - 1, int(uvl[p.loop_indices[0]].uv.y * Hh)) * W + min(W - 1, int(uvl[p.loop_indices[0]].uv.x * W))) * 4] + 0.7 * px[(min(Hh - 1, int(uvl[p.loop_indices[0]].uv.y * Hh)) * W + min(W - 1, int(uvl[p.loop_indices[0]].uv.x * W))) * 4 + 1] for p in me.polygons if p.center.z < Hz * 0.55)
    bl = body_l[int(len(body_l) * 0.6)] if body_l else 0.7
    sc = []
    for p in me.polygons:
        zn, yn, nz = p.center.z / Hz, abs(p.center.y) / Ly, p.normal.z
        u = uvl[p.loop_indices[0]].uv; k = (min(Hh - 1, int(u.y * Hh)) * W + min(W - 1, int(u.x * W))) * 4; l = 0.3 * px[k] + 0.7 * px[k + 1]
        pos = 1.0 if (0.63 < zn < 0.96 and nz < 0.85 and yn < 0.8) else 0.0
        sc.append(pos)
    vf = [[] for _ in me.vertices]
    for p in me.polygons:
        for vi in p.vertices: vf[vi].append(p.index)
    for _ in range(4):
        vv = [sum(sc[f] for f in fs) / len(fs) if fs else 0 for fs in vf]
        sc = [sum(vv[vi] for vi in p.vertices) / len(p.vertices) for p in me.polygons]
    gl = [[[uvl[li].uv.x, 1 - uvl[li].uv.y] for li in p.loop_indices] for p in me.polygons if sc[p.index] > 0.55]
    gp = tp.replace('.png', '.json'); json.dump(gl, open(gp, 'w'))
    subprocess.run(['python', 'C:/Users/Monster/Desktop/acilde-bir-gun/tools/blender/clean_tex.py', tp, cp, gp], check=True)
    ni = bpy.data.images.load(cp); ni.name = img.name + '_c'
    for mat in me.materials:
        if mat and mat.use_nodes:
            for nd in mat.node_tree.nodes:
                if nd.type == 'TEX_IMAGE': nd.image = ni
    img = ni
    if img.size[0] > 1024: img.scale(1024, 1024)
    out = f'{OUT}/car_{name[3:] if name.startswith("gc_") else name}.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_animations=False)
    vs = [v.co for v in me.vertices]
    info['size'] = [round(max(v.x for v in vs) - min(v.x for v in vs), 2), round(max(v.z for v in vs), 2), round(max(v.y for v in vs) - min(v.y for v in vs), 2)]
    json.dump(info, open(out.replace('.glb', '.json'), 'w'))
    print('CAR', name, n0, len(me.polygons), json.dumps(info), os.path.getsize(out))
