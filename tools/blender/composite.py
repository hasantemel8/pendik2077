"""Fit check: import a vehicle GLB and a character GLB, put the character root at seat_driver,
play Sit / CarEnter / CarExit frames, open door_FL, render.
Usage: blender -b --factory-startup --python-exit-code 1 -P composite.py -- car ped [frames...]
"""
import bpy, math, sys, os
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['car', 'ped']
veh, ch = ARGS[0], ARGS[1]


def imp(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def set_action(rig, name):
    act = next(a for a in bpy.data.actions if a.name == name or a.name.startswith(name + '_') or a.name.startswith(name))
    rig.animation_data_create()
    rig.animation_data.action = act
    try:
        if act.slots:
            rig.animation_data.action_slot = act.slots[0]
    except Exception:
        pass
    return act


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 30
vobjs = imp('%s/%s.glb' % (C.OUT_DIR, veh))
seat = bpy.data.objects['seat_driver']
door = bpy.data.objects['door_FL']
cobjs = imp('%s/%s.glb' % (C.OUT_DIR, ch))
rig = next(o for o in cobjs if o.type == 'ARMATURE')
for o in cobjs:
    if o.name.startswith('Icosphere'):
        o.hide_render = True
bpy.context.view_layer.update()
mw = seat.matrix_world.copy()
loc, rot, _ = mw.decompose()
rig.matrix_world = Matrix.Translation(loc) @ rot.to_matrix().to_4x4()
print('seat_driver world (blender)', tuple(round(v, 3) for v in loc))
door.matrix_basis = door.matrix_basis @ Matrix.Rotation(1.1, 4, 'Z')
bpy.context.view_layer.update()
# door far edge position check
mesh = door
lo = min((door.matrix_world @ v.co).x for v in door.data.vertices); hi = max((door.matrix_world @ v.co).x for v in door.data.vertices)
print('door_FL open x-range (blender x = game x)', round(lo, 3), round(hi, 3))
tgt = tuple(loc + Vector((0.2, 0, 0.75)))
pd = C.PREV_DIR
set_action(rig, 'Sit'); sc.frame_set(0)
C.preview('%s/fit_%s_%s_sit_side.png' % (pd, veh, ch), target=tgt, dist=3.2, azim=90, elev=8, size=(900, 700))
C.preview('%s/fit_%s_%s_sit_34.png' % (pd, veh, ch), target=tgt, dist=3.6, azim=55, elev=25, size=(900, 700))
C.preview('%s/fit_%s_%s_sit_top.png' % (pd, veh, ch), target=tgt, dist=3.6, azim=20, elev=70, size=(900, 700))
# hide the roof-side door for a cut view: render a front view through the windshield
C.preview('%s/fit_%s_%s_sit_front.png' % (pd, veh, ch), target=tgt, dist=4.0, azim=0, elev=12, size=(900, 700))
frames = [int(f) for f in ARGS[2:]] or [0, 10, 18, 26, 34, 39]
set_action(rig, 'CarEnter')
for f in frames:
    sc.frame_set(f)
    C.preview('%s/fit_%s_%s_enter_%02d.png' % (pd, veh, ch, f), target=tgt, dist=4.2, azim=60, elev=18, size=(900, 700), frame=f)
set_action(rig, 'CarExit')
for f in (8, 20):
    sc.frame_set(f)
    C.preview('%s/fit_%s_%s_exit_%02d.png' % (pd, veh, ch, f), target=tgt, dist=4.2, azim=60, elev=18, size=(900, 700), frame=f)
