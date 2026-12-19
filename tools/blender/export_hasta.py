# hasta_yuz.blend -> GLB (iskeletli, JPEG doku)
import bpy, sys
out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type in ("MESH", "ARMATURE"): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_animations=False, export_image_format="JPEG")
print("EXPORT_OK", out)
