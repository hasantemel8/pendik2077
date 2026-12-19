import bpy, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='C:/Users/Monster/Desktop/acilde-bir-gun/models/anatomy.glb')
# atlas renkleri: hafif ıslak doku görünümü
for m in bpy.data.materials:
    if not m.use_nodes: continue
    p = m.node_tree.nodes.get('Principled BSDF')
    if not p: continue
    p.inputs['Roughness'].default_value = 0.32
    if 'Subsurface Weight' in p.inputs: p.inputs['Subsurface Weight'].default_value = 0.25
    if 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = 0.3
for o in bpy.data.objects:
    if o.type == 'MESH' and any(k in o.name for k in ('kaburga', 'sternum')): o.hide_render = True   # önü açık görünsün
sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 900; sc.render.resolution_y = 1100
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50; cam.location = (0.25, 0.05, 0.75); 
d = Vector((0, 0.05, 0.1)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
for loc, e in [((0.6, 0.2, 1.0), 300), ((-0.6, 0.6, 0.6), 150), ((0, -0.6, 0.8), 120)]:
    L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); L.data.energy = e; L.data.size = 0.8; L.location = loc
    L.rotation_euler = (Vector((0, 0, 0.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(L)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.025, 0.03, 1)
sc.render.filepath = 'C:/Users/Monster/Desktop/acilde-bir-gun/tools/blender/previews/anatomy.png'
bpy.ops.render.render(write_still=True)
