# Araç GLB önizlemesi: 3/4 açıdan EEVEE render (kontrol için)
# blender -b --factory-startup -P render_car.py -- giris.glb cikis.png
import bpy, sys, math
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 900, 560
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (5.2, -6.0, 2.6); cam.data.lens = 50
d = (0 - cam.location.x, 0 - cam.location.y, 0.6 - cam.location.z)
import mathutils
cam.rotation_euler = mathutils.Vector(d).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(sun)
pl = bpy.data.objects.new('p', bpy.data.meshes.new('p')); sc.collection.objects.link(pl)
import bmesh; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=20); bm.to_mesh(pl.data)
sc.render.filepath = a[1]; bpy.ops.render.render(write_still=True)
