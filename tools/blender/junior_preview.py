"""Asistan GLB onizlemesi: on yuz yakin plan + tam boy (Idle karesi).
blender -b --factory-startup --python-exit-code 1 -P junior_preview.py -- model.glb onek
"""
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C

src, pre = sys.argv[sys.argv.index('--') + 1:][:2]
C.reset()
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
ad = arm.animation_data
if ad:
    for t in ad.nla_tracks: t.mute = True
    ad.action = bpy.data.actions.get('Idle')
    try:
        if ad.action_slot is None: ad.action_slot = ad.action.slots[0]
    except Exception: pass
sc = bpy.context.scene; sc.frame_set(0); bpy.context.view_layer.update()
head = arm.matrix_world @ arm.pose.bones['head'].head
print('HEAD', [round(x, 3) for x in head])
# goz/sac: Blender'da da alfa kesme (oyundaki alphaTest gibi)
for m in bpy.data.materials:
    if hasattr(m, 'surface_render_method'): m.surface_render_method = 'DITHERED'
C.preview('%s/%s_yuz.png' % (C.PREV_DIR, pre), target=(head.x, head.y, head.z + 0.07), dist=0.62, azim=0, elev=2, lens=60, size=(700, 800))
C.preview('%s/%s_yuz34.png' % (C.PREV_DIR, pre), target=(head.x, head.y, head.z + 0.07), dist=0.62, azim=-35, elev=4, lens=60, size=(700, 800))
C.preview('%s/%s_boy.png' % (C.PREV_DIR, pre), target=(0, 0, 0.86), dist=3.6, azim=0, elev=6, lens=50, size=(600, 900))
C.preview('%s/%s_boy_arka.png' % (C.PREV_DIR, pre), target=(0, 0, 0.86), dist=3.6, azim=150, elev=6, lens=50, size=(600, 900))
# yurume karesi (yandan): yerinde mi, ayak zeminde mi
if ad and bpy.data.actions.get('Walk'):
    ad.action = bpy.data.actions['Walk']
    try: ad.action_slot = ad.action.slots[0]
    except Exception: pass
    for f in (0, 8, 16, 24):
        sc.frame_set(f); bpy.context.view_layer.update()
        h = arm.matrix_world @ arm.pose.bones['hips'].head
        print('WALK f%d hips' % f, [round(x, 3) for x in h])
    C.preview('%s/%s_yurume.png' % (C.PREV_DIR, pre), target=(0, 0, 0.86), dist=3.6, azim=90, elev=6, lens=50, size=(600, 900), frame=8)
print('PREVIEW_OK')
