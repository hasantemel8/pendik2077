"""Kullanıcının kahraman modelini (Mixamo iskeleti) oyunun oyuncu modeline çevirir.
- Kemikler oyunun adlarına çevrilir (hips, chest, upperarm.R ...)
- Kahramanın kendi Yürüme/Koşma/Zıplama klipleri yerinde (root motion'sız) Walk/Run/Jump olur
- Diğer tüm klipler (Idle, Aim, Punch, Sit, CarEnter, CarExit, Dead, Fall) doctor.glb'den dünya uzayında retarget edilir
Kullanım: blender -b --factory-startup --python-exit-code 1 -P hero.py
"""
import bpy, math, os, sys
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C

# kaynak: HERO_SRC ortam değişkeni (watch_hero.py en yeni kahraman klasörünü verir), yoksa son bilinen sürüm
SRC_HERO = os.environ.get('HERO_SRC') or 'C:/Users/Monster/Desktop/3d modelle/outputs/FINAL_kahraman_gercekci/kahraman_animasyonlu.glb'
print('KAYNAK', SRC_HERO)
SRC_DOC = C.ROOT + '/models/gta/doctor.glb'
OUT = C.OUT_DIR + '/hero.glb'

REN = {'Hips': 'hips', 'Spine': 'spine', 'Spine1': 'spine1', 'Spine2': 'chest', 'Neck': 'neck', 'Head': 'head', 'HeadTop_End': 'head_end'}
for S, s in (('Left', 'L'), ('Right', 'R')):
    REN.update({S + 'Shoulder': 'shoulder.' + s, S + 'Arm': 'upperarm.' + s, S + 'ForeArm': 'forearm.' + s, S + 'Hand': 'hand.' + s,
                S + 'UpLeg': 'thigh.' + s, S + 'Leg': 'shin.' + s, S + 'Foot': 'foot.' + s, S + 'ToeBase': 'toe.' + s, S + 'Toe_End': 'toe_end.' + s})
    for k in range(1, 5):
        REN[S + 'HandIndex%d' % k] = 'f_index.%02d.%s' % (k, s)
        REN[S + 'HandThumb%d' % k] = 'f_thumb.%02d.%s' % (k, s)
        for F in ('Middle', 'Ring', 'Pinky'): REN[S + 'Hand%s%d' % (F, k)] = 'f_%s.%02d.%s' % (F.lower(), k, s)
# doctor iskeletinde yalnız işaret ve başparmak var: orta/yüzük/serçe parmak işaret parmağının kıvrımını izler
FOLLOW = {('f_%s.%02d.%s' % (F, k, s)): ('f_index.%02d.%s' % (k, s)) for F in ('middle', 'ring', 'pinky') for k in range(1, 4) for s in 'LR'}
# yön hizalaması için "çocuk" kemik (rest yönünü tanımlar)
DIRC = {'spine': 'chest', 'chest': 'neck', 'neck': 'head'}
for s in 'LR':
    DIRC.update({'upperarm.' + s: 'forearm.' + s, 'forearm.' + s: 'hand.' + s, 'hand.' + s: 'f_index.01.' + s,
                 'thigh.' + s: 'shin.' + s, 'shin.' + s: 'foot.' + s})
    for f in ('index', 'thumb'):
        DIRC['f_%s.01.%s' % (f, s)] = 'f_%s.02.%s' % (f, s); DIRC['f_%s.02.%s' % (f, s)] = 'f_%s.03.%s' % (f, s)
OWN = {'Yurume': 'Walk', 'Kosma': 'Run', 'Ziplama': 'Jump'}
RETARGET = ['Idle', 'Aim', 'Punch', 'Sit', 'CarEnter', 'CarExit', 'Dead', 'Fall']
CYCLIC = {'Idle', 'Walk', 'Run', 'Aim', 'Sit'}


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


def import_glb(path):
    before = set(bpy.data.objects); acts0 = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=path)
    objs = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in objs if o.type == 'ARMATURE')
    return arm, objs, [a for a in bpy.data.actions if a not in acts0]


def use_action(arm, act):
    ad = arm.animation_data or arm.animation_data_create()
    for t in ad.nla_tracks: t.mute = True
    ad.action = act
    try:
        if act and ad.action_slot is None and len(act.slots): ad.action_slot = act.slots[0]
    except Exception:
        pass


def depth(b):
    d = 0
    while b.parent: b = b.parent; d += 1
    return d


C.reset()
hero, hero_objs, hero_acts = import_glb(SRC_HERO)
# kahramana bağlı olmayan artık nesneler (ör. sahnede unutulmuş Icosphere) dışarı
_junk = [o for o in hero_objs if o.type == 'MESH' and o.parent is not hero]
hero_objs = [o for o in hero_objs if o not in _junk]
for o in _junk:
    print('ATILDI', o.name); bpy.data.objects.remove(o, do_unlink=True)
# boy: eski kahramanla aynı ölçek (bot tabanından saç tepesine TARGET_H), taban zemine (z=0)
TARGET_H = 1.72
_zs = [(o.matrix_world @ v.co).z for o in hero_objs if o.type == 'MESH' for v in o.data.vertices]
_lo, _hi = min(_zs), max(_zs); SCALE_H = TARGET_H / (_hi - _lo)
print('BOY', round(_hi - _lo, 3), 'olcek', round(SCALE_H, 4), 'taban', round(_lo, 3))
if abs(SCALE_H - 1) > 0.01 or abs(_lo) > 0.005:
    hero.scale = (SCALE_H,) * 3; hero.location.z = -_lo * SCALE_H; bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in [hero] + [m for m in hero_objs if m.type == 'MESH']: o.select_set(True)
    bpy.context.view_layer.objects.active = hero
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    for a in hero_acts:   # kalça konum anahtarları da aynı ölçekle
        for fc in fcurves_of(a):
            if fc.data_path.endswith('.location'):
                for kp in fc.keyframe_points:
                    kp.co.y *= SCALE_H; kp.handle_left.y *= SCALE_H; kp.handle_right.y *= SCALE_H
    _zs = [(o.matrix_world @ v.co).z for o in hero_objs if o.type == 'MESH' for v in o.data.vertices]
    print('YENI BOY', round(max(_zs) - min(_zs), 3), 'taban', round(min(_zs), 3), 'arm', [round(x, 3) for x in hero.matrix_world.to_scale()])
for b in hero.data.bones:
    n = b.name.replace('mixamorig:', '')
    if n in REN: b.name = REN[n]
# eski aksiyonların yolları da güncellensin
for a in hero_acts:
    for fc in fcurves_of(a):
        p = fc.data_path
        if 'mixamorig:' in p:
            i = p.index('"') + 1; j = p.index('"', i); n = p[i:j].replace('mixamorig:', '')
            fc.data_path = p[:i] + REN.get(n, n) + p[j:]
doc, doc_objs, doc_acts = import_glb(SRC_DOC)
print('hero acts', [a.name for a in hero_acts], 'doc acts', [a.name for a in doc_acts])

HW, DW = hero.matrix_world.copy(), doc.matrix_world.copy()
HWr, DWr = HW.to_quaternion(), DW.to_quaternion()
hb_order = sorted(hero.data.bones, key=depth)
use_action(hero, None); use_action(doc, None)
for pb in hero.pose.bones: pb.rotation_mode = 'QUATERNION'


def rest_w(arm, name):
    return arm.matrix_world @ arm.data.bones[name].matrix_local


# rest yön hizalama dönüşleri Q (hero rest yönünü doctor rest yönüne çevirir)
Q = {}
for b in hero.data.bones:
    n = b.name
    if n not in doc.data.bones: continue
    c = DIRC.get(n)
    if c and c in hero.data.bones and c in doc.data.bones:
        dh = (rest_w(hero, c).translation - rest_w(hero, n).translation).normalized()
        dd = (rest_w(doc, c).translation - rest_w(doc, n).translation).normalized()
        Q[n] = dh.rotation_difference(dd)
    else:
        Q[n] = Quaternion()
hip_h = rest_w(hero, 'hips').translation.z; hip_d = rest_w(doc, 'hips').translation.z
SCL = hip_h / hip_d
ank_h = min(rest_w(hero, 'foot.' + k).translation.z for k in 'LR'); ank_d = min(rest_w(doc, 'foot.' + k).translation.z for k in 'LR')
print('ankles', ank_h, ank_d)
print('hip heights', hip_h, hip_d, 'scale', SCL)


def frames_of(act):
    s, e = act.frame_range
    return list(range(int(round(s)), int(round(e)) + 1))


def bases_from_arm(Marm):
    """Marm: bone -> armature space pose matrix. returns bone -> matrix_basis"""
    out = {}
    for b in hb_order:
        B = Marm[b.name]
        if b.parent:
            P = Marm[b.parent.name]
            out[b.name] = (b.parent.matrix_local.inverted() @ b.matrix_local).inverted() @ P.inverted() @ B
        else:
            out[b.name] = b.matrix_local.inverted() @ B
    return out


def chain(Marm_rot, hips_t):
    """Marm_rot: bone -> desired arm-space rotation (Quaternion) or None (keep rest relative to parent)."""
    M = {}
    for b in hb_order:
        if b.parent:
            P = M[b.parent.name]
            rel = b.parent.matrix_local.inverted() @ b.matrix_local
            base = P @ rel
        else:
            base = b.matrix_local.copy()
            base.translation = hips_t
        r = Marm_rot.get(b.name)
        if r is not None:
            t = base.translation.copy(); base = r.to_matrix().to_4x4(); base.translation = t
        M[b.name] = base
    return M


def write_action(name, frames, bases):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    use_action(hero, act)
    prev = {}
    for f, BS in zip(frames, bases):
        for b in hb_order:
            pb = hero.pose.bones[b.name]; q = BS[b.name].to_quaternion().normalized()
            if b.name in prev and prev[b.name].dot(q) < 0: q.negate()
            prev[b.name] = q
            pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f, group=b.name)
            if b.parent is None:
                pb.location = BS[b.name].translation; pb.keyframe_insert('location', frame=f, group=b.name)
    act.use_frame_range = True; act.frame_start = frames[0]; act.frame_end = frames[-1]
    for fc in fcurves_of(act):
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    ad = hero.animation_data
    tr = ad.nla_tracks.new(); tr.name = name; tr.strips.new(name, frames[0], act); tr.mute = True
    ad.action = None
    print('ACTION', name, len(frames), 'frames')


sc = bpy.context.scene
new_acts = []
# 1) kahramanın kendi klipleri: yerinde döngüye çevir
for a in hero_acts:
    base = a.name.split('|')[-1]
    key = next((k for k in OWN if k in a.name), None)
    if not key: continue
    use_action(hero, a); fr = frames_of(a); mats = []
    for f in fr:
        sc.frame_set(f); bpy.context.view_layer.update()
        mats.append({b.name: hero.pose.bones[b.name].matrix.copy() for b in hb_order})
    HWi = HW.inverted()
    rest_w_t = (HW @ hero.data.bones['hips'].matrix_local).translation
    hw = [(HW @ M['hips']).translation.copy() for M in mats]
    h0, h1 = hw[0], hw[-1]; n = max(1, len(fr) - 1)
    lows = []
    for i, M in enumerate(mats):
        t = hw[i]; drift = h0 + (h1 - h0) * (i / n)
        if OWN[key] == 'Jump': nt = Vector((rest_w_t.x, rest_w_t.y, t.z))
        else: nt = Vector((rest_w_t.x + t.x - drift.x, rest_w_t.y + t.y - drift.y, t.z))
        # çocuk kemikler kalçayı izler (yalnız dönüşleri anahtarlanır): bilek yüksekliği aynı z farkıyla değişir
        lows.append(min((HW @ M['foot.' + k]).translation.z for k in 'LR') + (nt.z - t.z))
        M['hips'] = HWi @ Matrix.Translation(nt) @ (HW @ M['hips']).to_3x3().to_4x4()
    lo = min(lows)
    print('ground shift', OWN[key], round(ank_h - lo, 3))
    if OWN[key] != 'Jump':
        for M in mats: M['hips'] = HWi @ Matrix.Translation(Vector((0, 0, ank_h - lo))) @ HW @ M['hips']
    write_action('H_' + OWN[key], fr, [bases_from_arm(M) for M in mats])
    new_acts.append(OWN[key])

# 2) doctor kliplerinin retargeti
doc_by = {a.name.split('|')[-1]: a for a in doc_acts}
# kahramanın kendi yürüme/koşma/zıplama klibi yoksa (yalnız iskeletli GLB) bunlar da doctor'dan aktarılır
_missing = [m for m in OWN.values() if m not in new_acts]
if _missing: print('KENDI KLIBI YOK, aktariliyor:', _missing)
for nm in RETARGET + _missing:
    a = doc_by.get(nm)
    if not a: print('YOK', nm); continue
    use_action(doc, a); fr = frames_of(a); bases = []
    rest_hd = rest_w(doc, 'hips').translation; rest_hh = hero.data.bones['hips'].matrix_local.translation
    HWi = HW.inverted()
    for f in fr:
        sc.frame_set(f); bpy.context.view_layer.update()
        rots = {}
        for b in hb_order:
            n = b.name
            if n not in Q: continue
            sp = (DW @ doc.pose.bones[n].matrix).to_quaternion()
            sr = rest_w(doc, n).to_quaternion()
            hr = rest_w(hero, n).to_quaternion()
            wq = sp @ sr.inverted() @ Q[n] @ hr
            rots[n] = HWr.inverted() @ wq
        hw = (DW @ doc.pose.bones['hips'].matrix).translation
        dlt = (hw - rest_hd) * SCL
        hips_t = rest_hh + (HWi.to_3x3() @ dlt)
        # ayak sabitleme: kahramanın ayak bileği yüksekliği, doctor'ın bileğinin rest'e göre yüksekliğini izlesin
        Mtmp = chain(rots, hips_t)
        da = min((DW @ doc.pose.bones['foot.' + k].matrix).translation.z for k in 'LR')
        want = ank_h + (da - ank_d) * SCL
        have = min((HW @ Mtmp['foot.' + k]).translation.z for k in 'LR')
        hips_t = hips_t + HWi.to_3x3() @ Vector((0, 0, want - have))
        BS = bases_from_arm(chain(rots, hips_t))
        for fb, src in FOLLOW.items():
            if fb in BS and src in BS and src in Q:
                m = BS[src].to_quaternion().to_matrix().to_4x4(); m.translation = BS[fb].translation; BS[fb] = m
        bases.append(BS)
    write_action('H_' + nm, fr, bases)
    new_acts.append(nm)

# zemin düzeltmesi: bilek kemiğine değil gerçek mesh tabanına göre (kalın bot tabanı gömülmesin)
GROUND = ['Idle', 'Walk', 'Run', 'Aim', 'Punch', 'Dead']
_gm = [o for o in hero_objs if o.type == 'MESH' and o.name in bpy.data.objects and o.parent is hero]
_Rl = (HW @ hero.data.bones['hips'].matrix_local).to_3x3().normalized().inverted()
for nm in GROUND:
    act = bpy.data.actions.get('H_' + nm)
    if not act: continue
    use_action(hero, act); lo = 1e9
    for f in frames_of(act)[::2]:
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for o in _gm:
            e = o.evaluated_get(dg); me = e.to_mesh(); mw = e.matrix_world
            for v in me.vertices:
                z = (mw @ v.co).z
                if z < lo: lo = z
            e.to_mesh_clear()
    d = _Rl @ Vector((0, 0, -lo))
    for fc in fcurves_of(act):
        if fc.data_path.endswith('location') and '"hips"' in fc.data_path:
            for kp in fc.keyframe_points:
                kp.co.y += d[fc.array_index]; kp.handle_left.y += d[fc.array_index]; kp.handle_right.y += d[fc.array_index]
    print('ZEMIN', nm, round(-lo, 3))
use_action(hero, None)
# temizle: doctor ve eski aksiyonlar
for o in doc_objs: bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    if not a.name.startswith('H_'): bpy.data.actions.remove(a)
ad = hero.animation_data
for t in list(ad.nla_tracks):
    if not t.name.startswith('H_'): ad.nla_tracks.remove(t)
for a in bpy.data.actions: a.name = a.name[2:]
for t in ad.nla_tracks: t.name = t.name[2:]
ad.action = None
# doku: yüz 2048, diğerleri 1024 px; WEBP (kirpik/kaş/saçın saydamlığı korunur)
for img in bpy.data.images:
    lim = 2048 if 'yuz' in img.name.lower() else 1024
    if img.size[0] > lim: img.scale(lim, lim)
mesh = [o for o in hero_objs if o.type == 'MESH' and o.name in bpy.data.objects and o.parent is hero]
objs = [hero] + mesh
bpy.context.view_layer.update()
for o in list(bpy.context.scene.objects):
    if o is not None: o.select_set(o in objs)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=False, use_selection=True,
                          export_animations=True, export_skins=True, export_materials='EXPORT', export_image_format='WEBP',
                          export_jpeg_quality=86, export_texcoords=True, export_normals=True, export_cameras=False, export_lights=False,
                          export_animation_mode='NLA_TRACKS', export_influence_nb=4, export_def_bones=False, export_leaf_bone=False,
                          export_optimize_animation_size=True, export_reset_pose_bones=True)
print('EXPORTED', OUT, os.path.getsize(OUT), new_acts)

# önizlemeler
pd = C.PREV_DIR
for nm, fr in (('Idle', 0), ('Walk', 8), ('Run', 6), ('Aim', 0), ('Punch', 6), ('Sit', 0), ('CarEnter', 15), ('Dead', 20), ('Jump', 12)):
    for t in ad.nla_tracks: t.mute = True
    ad.action = bpy.data.actions.get(nm)
    if ad.action is None: continue
    try:
        if ad.action_slot is None: ad.action_slot = ad.action.slots[0]
    except Exception: pass
    C.preview('%s/hero_%s.png' % (pd, nm.lower()), target=(0, 0, 0.9), dist=4.0, azim=-35, elev=10, frame=fr, size=(500, 600))
