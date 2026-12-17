"""Shared helpers for the procedural GTA-style asset scripts (Blender 5.x, headless).

Coordinate convention used by the asset scripts: GAME space (glTF / three.js):
  +Y up, +Z = vehicle/character front, +X = its left side.
Blender space conversion: blender = (gx, -gz, gy).  Export uses export_yup=True,
which maps blender (x, y, z) -> glTF (x, z, -y), i.e. back to game space.
"""
import bpy, bmesh, math, os, sys, json, struct
from mathutils import Vector, Matrix

ROOT = 'C:/Users/Monster/Desktop/acilde-bir-gun'
OUT_DIR = ROOT + '/models/gta'
PREV_DIR = ROOT + '/tools/blender/previews'


def G(x, y, z):
    """game (x,y,z) -> blender Vector"""
    return Vector((x, -z, y))


# ------------------------------------------------------------------ scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 30
    sc.unit_settings.system = 'METRIC'


# ------------------------------------------------------------------ materials
_MATS = {}


def mat(name, color=(0.5, 0.5, 0.5), metallic=0.0, roughness=0.5, emission=None,
        strength=0.0, alpha=1.0, coat=0.0):
    if name in _MATS and _MATS[name].name in bpy.data.materials:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes.get('Principled BSDF')
    if len(color) == 3:
        color = (*color, 1.0)
    p.inputs['Base Color'].default_value = color
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Roughness'].default_value = roughness
    if coat and 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
    if emission is not None:
        e = emission if len(emission) == 4 else (*emission, 1.0)
        p.inputs['Emission Color'].default_value = e
        p.inputs['Emission Strength'].default_value = strength
    if alpha < 1.0:
        p.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
        try:
            m.blend_method = 'BLEND'
        except Exception:
            pass
    m.diffuse_color = color[:3] + (alpha,)
    _MATS[name] = m
    return m


def hexcol(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    # sRGB -> linear
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


# ------------------------------------------------------------------ mesh helpers
def mesh_obj(name, verts, faces, mats=None, face_mats=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate(clean_customdata=False)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if mats:
        for m in mats:
            me.materials.append(m)
        if face_mats is not None:
            for p, mi in zip(me.polygons, face_mats):
                p.material_index = mi
    if smooth:
        me.shade_smooth()
    return ob


def set_active(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def apply_mods(ob):
    set_active(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    me.name = old.name
    bpy.data.meshes.remove(old)
    return ob


def sharp_by_angle(ob, deg=40.0):
    me = ob.data
    me.shade_smooth()
    try:
        me.set_sharp_from_angle(angle=math.radians(deg))
    except Exception:
        bm = bmesh.new(); bm.from_mesh(me)
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(deg):
                e.smooth = False
        bm.to_mesh(me); bm.free()


def weighted_normals(ob, deg=40.0):
    sharp_by_angle(ob, deg)
    m = ob.modifiers.new('wn', 'WEIGHTED_NORMAL')
    m.keep_sharp = True
    m.weight = 50
    return m


def bevel(ob, width, segments=2, angle=35.0, limit='ANGLE', harden=True):
    m = ob.modifiers.new('bevel', 'BEVEL')
    m.width = width
    m.segments = segments
    m.limit_method = limit
    m.angle_limit = math.radians(angle)
    m.harden_normals = False
    m.miter_outer = 'MITER_ARC'
    return m


def join(objs, name):
    objs = [o for o in objs if o is not None]
    set_active(objs[0])
    for o in objs:
        o.select_set(True)
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    return ob


def tri_count(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    n = sum(len(p.vertices) - 2 for p in me.polygons)
    ob.evaluated_get(dg).to_mesh_clear()
    return n


def bbox_world(objs):
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type != 'MESH':
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        mw = o.matrix_world
        for v in me.vertices:
            w = mw @ v.co
            lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
        ev.to_mesh_clear()
    return lo, hi


# ------------------------------------------------------------------ curves
def catmull(keys, t):
    """keys: sorted list of (t, value). Cubic Hermite with finite-difference tangents (clamped ends)."""
    if t <= keys[0][0]:
        return keys[0][1]
    if t >= keys[-1][0]:
        return keys[-1][1]
    for i in range(len(keys) - 1):
        t0, v0 = keys[i]; t1, v1 = keys[i + 1]
        if t0 <= t <= t1:
            break
    def slope(j):
        if j <= 0 or j >= len(keys) - 1:
            return 0.0
        return (keys[j + 1][1] - keys[j - 1][1]) / (keys[j + 1][0] - keys[j - 1][0])
    h = t1 - t0
    m0 = slope(i) * h; m1 = slope(i + 1) * h
    s = (t - t0) / h
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1; h10 = s ** 3 - 2 * s ** 2 + s
    h01 = -2 * s ** 3 + 3 * s ** 2; h11 = s ** 3 - s ** 2
    return h00 * v0 + h10 * m0 + h01 * v1 + h11 * m1


def loft(name, rings, closed=True, cap_start=True, cap_end=True, mats=None, face_mat_fn=None):
    """rings: list of lists of blender-space points (equal length).
    face_mat_fn(ring_i, seg_j) -> material index for side faces; caps use cap index from fn(-1, 0)/fn(-2, 0)."""
    n = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = []; fm = []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            a = i * n + j; b = i * n + (j + 1) % n
            c = (i + 1) * n + (j + 1) % n; d = (i + 1) * n + j
            faces.append((a, b, c, d))
            fm.append(face_mat_fn(i, j) if face_mat_fn else 0)
    if cap_start:
        faces.append(tuple(reversed(range(n))))
        fm.append(face_mat_fn(-1, 0) if face_mat_fn else 0)
    if cap_end:
        base = (len(rings) - 1) * n
        faces.append(tuple(base + j for j in range(n)))
        fm.append(face_mat_fn(-2, 0) if face_mat_fn else 0)
    ob = mesh_obj(name, verts, faces, mats, fm)
    # make normals consistent / outward
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    return ob


def lathe(name, profile, segs, axis='X', mats=None, prof_mats=None, cap=False, phase=-math.pi / 2):
    """profile: list of (r, a) points: radius and position along axis. Revolved around axis.
    prof_mats[k] = material index of the band between profile k and k+1."""
    verts = []
    n = len(profile)
    for s in range(segs):
        ang = 2 * math.pi * s / segs + phase
        c, si = math.cos(ang), math.sin(ang)
        for r, a in profile:
            if axis == 'X':
                verts.append((a, r * c, r * si))
            elif axis == 'Y':
                verts.append((r * c, a, r * si))
            else:
                verts.append((r * c, r * si, a))
    faces = []; fm = []
    for s in range(segs):
        s2 = (s + 1) % segs
        for k in range(n - 1):
            faces.append((s * n + k, s2 * n + k, s2 * n + k + 1, s * n + k + 1))
            fm.append(prof_mats[k] if prof_mats else 0)
    ob = mesh_obj(name, verts, faces, mats, fm)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    ob.data.shade_smooth()
    return ob


def box(name, size, loc=(0, 0, 0), material=None, bevel_w=0.0, segs=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    if material:
        me.materials.append(material)
    if bevel_w > 0:
        b = ob.modifiers.new('bevel', 'BEVEL'); b.width = bevel_w; b.segments = segs
        b.limit_method = 'NONE'
    me.shade_smooth()
    sharp_by_angle(ob, 50)
    return ob


def shrink_to(ob, target, offset=0.003, mode='NEAREST_SURFACEPOINT'):
    m = ob.modifiers.new('sw', 'SHRINKWRAP')
    m.target = target
    m.wrap_method = mode
    m.wrap_mode = 'OUTSIDE_SURFACE' if mode != 'PROJECT' else 'ON_SURFACE'
    m.offset = offset
    return m


def grid_patch(name, outline_fn, nu, nv, material):
    """outline_fn(u,v)->blender point, u,v in [0,1]; makes a (nu x nv) quad grid."""
    verts = [outline_fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    faces = []
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    return mesh_obj(name, verts, faces, [material])


# ------------------------------------------------------------------ export / preview / verify
def export_glb(path, objs=None):
    if objs is not None:
        for o in bpy.context.view_layer.objects:
            o.select_set(o in objs)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_yup=True, export_apply=True,
        export_animations=True, export_skins=True, export_materials='EXPORT',
        export_cameras=False, export_lights=False, use_selection=objs is not None,
        export_animation_mode='ACTIONS', export_texcoords=False, export_normals=True,
        export_influence_nb=4, export_def_bones=False, export_leaf_bone=False,
        export_optimize_animation_size=True, export_reset_pose_bones=True)
    print('EXPORTED', path, os.path.getsize(path), 'bytes')


def preview(path, target=(0, 0, 0.7), dist=7.5, elev=22, azim=35, lens=50, size=(900, 600), engine='BLENDER_EEVEE', frame=None):
    sc = bpy.context.scene
    if frame is not None:
        sc.frame_set(frame)
    sc.render.engine = engine
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = False
    if sc.world is None:
        sc.world = bpy.data.worlds.new('w')
    w = sc.world; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (0.32, 0.36, 0.42, 1); bg.inputs[1].default_value = 0.9
    tgt = Vector(target)
    a = math.radians(azim); e = math.radians(elev)
    pos = tgt + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam = bpy.data.objects.get('__cam')
    if cam is None:
        cam = bpy.data.objects.new('__cam', bpy.data.cameras.new('__cam'))
        sc.collection.objects.link(cam)
        sun = bpy.data.objects.new('__sun', bpy.data.lights.new('__sun', 'SUN'))
        sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(30))
        sc.collection.objects.link(sun)
        fill = bpy.data.objects.new('__fill', bpy.data.lights.new('__fill', 'SUN'))
        fill.data.energy = 1.0; fill.rotation_euler = (math.radians(70), 0, math.radians(200))
        sc.collection.objects.link(fill)
        g = bpy.data.meshes.new('__ground')
        g.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
        go = bpy.data.objects.new('__ground', g); sc.collection.objects.link(go)
        gm = bpy.data.materials.new('__groundm'); gm.use_nodes = True
        gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.18, 0.18, 0.2, 1)
        gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
        g.materials.append(gm)
    cam.data.lens = lens
    cam.location = pos
    d = tgt - pos
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    if engine == 'BLENDER_EEVEE':
        try:
            sc.eevee.taa_render_samples = 32
        except Exception:
            pass
    sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    print('PREVIEW', path)


def cleanup_preview_objs():
    for n in ('__cam', '__sun', '__fill', '__ground'):
        o = bpy.data.objects.get(n)
        if o:
            bpy.data.objects.remove(o)


def glb_json(path):
    with open(path, 'rb') as f:
        data = f.read()
    ln = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + ln])


def verify(path):
    """Re-import GLB into an empty scene and print a summary."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    tris = 0; mats = set()
    for o in bpy.data.objects:
        if o.type == 'MESH':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
            for m in o.data.materials:
                if m:
                    mats.add(m.name)
    lo, hi = bbox_world([o for o in bpy.data.objects if o.type == 'MESH'])
    print('VERIFY', path)
    print('  size_bytes', os.path.getsize(path))
    print('  nodes', sorted((o.name, o.type) for o in bpy.data.objects))
    print('  materials', sorted(mats))
    print('  tris', tris)
    print('  bbox_blender min', tuple(round(v, 3) for v in lo), 'max', tuple(round(v, 3) for v in hi))
    j = glb_json(path)
    print('  gltf nodes', [n.get('name') for n in j.get('nodes', [])])
    print('  gltf materials', [(m['name'], m.get('alphaMode', 'OPAQUE')) for m in j.get('materials', [])])
    for a in j.get('animations', []):
        tmax = 0
        for s in a['samplers']:
            acc = j['accessors'][s['input']]
            tmax = max(tmax, acc['max'][0])
        print('  anim', a['name'], 'dur %.3f' % tmax, 'channels', len(a['channels']))
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.parent is None or (o.type == 'MESH' and o.parent and o.parent.type != 'ARMATURE'):
            pass
    return j
