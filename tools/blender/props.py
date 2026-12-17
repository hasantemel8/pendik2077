# TripoSR çıktılarını oyuna hazırlar: köşe kaynak (weld) → decimate → yön/ölçek → 1024 JPEG doku → models/gta/sp_<ad>.glb
# blender -b --factory-startup -P props.py -- ad:hedef_ucgen:yaw_derece:yukseklik ...
import bpy, sys, os, math
SRC = 'C:/Users/Monster/Desktop/3d modelle/outputs/oyun_props'
OUT = 'C:/Users/Monster/Desktop/acilde-bir-gun/models/gta'
args = sys.argv[sys.argv.index('--') + 1:]
for spec in args:
    name, tris, yaw, h = spec.split(':'); tris = int(tris); yaw = float(yaw); h = float(h)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{name}/{name}.glb')
    o = [m for m in bpy.data.objects if m.type == 'MESH'][0]
    for x in bpy.data.objects: x.select_set(x == o)
    bpy.context.view_layer.objects.active = o
    # glTF içe aktarma kök düğüm dönüşlerini uygular
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.object.mode_set(mode='OBJECT')
    n0 = len(o.data.polygons)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1.0, tris / n0); bpy.ops.object.modifier_apply(modifier='d')
    # parça kırıntılarını at (TripoSR yüzen döküntüleri)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.mesh.select_loose(); bpy.ops.mesh.delete(type='VERT'); bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.data.polygons: p.use_smooth = True
    # TripoSR nesneyi fotoğrafın 3/4 açısıyla döndürülmüş verir: en küçük ayak izi alanına göre eksenlere hizala
    xy = [(v.co.x, v.co.y) for v in o.data.vertices]
    def area(t):
        c, sn = math.cos(t), math.sin(t); xs = [x * c - y * sn for x, y in xy]; ys = [x * sn + y * c for x, y in xy]
        return (max(xs) - min(xs)) * (max(ys) - min(ys))
    best = min((math.radians(d) for d in range(-45, 46)), key=area)
    o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, best + math.radians(yaw)); bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    print('ALIGN', name, round(math.degrees(best), 1))
    # taban y=0, merkez xz=0, yükseklik h
    import mathutils
    vs = [v.co for v in o.data.vertices]
    mn = mathutils.Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = mathutils.Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    s = h / (mx.z - mn.z); c = (mn + mx) / 2
    for v in o.data.vertices: v.co = mathutils.Vector(((v.co.x - c.x) * s, (v.co.y - c.y) * s, (v.co.z - mn.z) * s))
    o.location = (0, 0, 0)
    for img in bpy.data.images:
        if img.size[0] > 1024: img.scale(1024, 1024)
    out = f'{OUT}/sp_{name}.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85, export_animations=False)
    print('OUT', name, n0, len(o.data.polygons), 'size', [round((mx[i] - mn[i]) * s, 2) for i in range(3)], os.path.getsize(out))
