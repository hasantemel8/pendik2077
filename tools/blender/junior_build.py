"""Asistan doktor (Dilara / Berk) MPFB insan modeli: govde + forma + boya + oyuna hazirlik (tek oturum).

MPFB eklentisi gerektigi icin --factory-startup OLMADAN calistirilir:
  blender -b --python-exit-code 1 --python tools/blender/junior_build.py -- dilara "C:/.../outputs/asistan_dilara"
Cikti: <klasor>/<isim>.blend (mixamo iskeletli, animasyonsuz). Ardindan '3d modelle/tools/mh/retarget.py' ile
hero'nun Yurume/Kosma/Ziplama klipleri eklenir, sonra tools/blender/junior.py oyuna aktarir.
"""
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from bl_ext.blender_org.mpfb.services import HumanService

argv = sys.argv[sys.argv.index("--") + 1:]
who, out_dir = argv[0], argv[1]
tex_dir = os.path.join(out_dir, "dokular")
os.makedirs(tex_dir, exist_ok=True)
NAME = who.capitalize()

P = {
    "dilara": dict(
        phen=dict(gender=0.0, age=0.5, muscle=0.5, weight=0.45, proportions=0.7, height=0.45, cupsize=0.45, firmness=0.6,
                  race={"caucasian": 0.9, "asian": 0.05, "african": 0.05}),
        targets=[{"target": "nose-scale-horiz-decr", "value": 0.15}, {"target": "eyebrows-trans-down", "value": 0.1}],
        skin="skins/young_caucasian_female/young_caucasian_female.mhmat",
        brow="eyebrow010", hair="ponytail01",
        top="clothes/joepal_crude_t-shirt_female/joepal_crude_t-shirt_female.mhclo",
        # ten: acik zeytin (sarimsi-sicak), sac: koyu kahve
        skin_mul=(1.0, 0.94, 0.80), hair_rgb=(46, 31, 24)),
    "berk": dict(
        phen=dict(gender=1.0, age=0.5, muscle=0.55, weight=0.5, proportions=0.7, height=0.6,
                  race={"caucasian": 0.9, "asian": 0.05, "african": 0.05}),
        targets=[{"target": "chin-width-incr", "value": 0.2}, {"target": "eyebrows-trans-down", "value": 0.2}],
        skin="skins/young_caucasian_male/young_caucasian_male.mhmat",
        brow="eyebrow002", hair="short02",
        top="clothes/joepal_crude_t-shirt_female/joepal_crude_t-shirt_female.mhclo",
        skin_mul=(1.0, 0.93, 0.80), hair_rgb=(30, 22, 18)),
}[who]

PANTS = "clothes/toigo_wool_pants/toigo_wool_pants.mhclo"
SHOES = "clothes/shoes05/shoes05.mhclo"

# ---------------- 1) govde ----------------
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()
hi = HumanService._create_default_human_info_dict()
hi["name"] = NAME
hi["phenotype"].update(P["phen"])
hi["targets"] = P["targets"]
hi["skin_mhmat"] = P["skin"]
hi["skin_material_type"] = "MAKESKIN"
hi["eyes"] = "eyes/high-poly/high-poly.mhclo"
hi["eyes_material_type"] = "MAKESKIN"
hi["eyes_material_settings"] = {}
hi["eyebrows"] = f"eyebrows/{P['brow']}/{P['brow']}.mhclo"
hi["eyelashes"] = "eyelashes/eyelashes01/eyelashes01.mhclo"
hi["teeth"] = "teeth/teeth_base/teeth_base.mhclo"
hi["tongue"] = ""
hi["hair"] = f"hair/{P['hair']}/{P['hair']}.mhclo"
hi["rig"] = "mixamo"
hi["clothes"] = [P["top"], PANTS, SHOES]
s = HumanService.get_default_deserialization_settings()
s["subdiv_levels"] = 0
s["override_skin_model"] = "MAKESKIN"
s["override_clothes_model"] = "MAKESKIN"
s["override_eyes_model"] = "MAKESKIN"
body = HumanService.deserialize_from_dict(hi, s)
print("BODY", body.name, len(body.data.vertices))
for o in bpy.data.objects:
    print("OBJ", o.type, o.name, len(o.data.vertices) if o.type == "MESH" else "", o.parent.name if o.parent else "")

arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
meshes = [o for o in bpy.data.objects if o.type == "MESH"]


def find(part):
    return next(o for o in bpy.data.objects if o.type == "MESH" and part in o.name)


# ---------------- 2) boyama ----------------
def img_np(im):
    w, h = im.size
    return np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)


def save_np(arr, name):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True)
    im.pixels.foreach_set(np.clip(arr, 0, 1).astype(np.float32).ravel())
    path = os.path.join(tex_dir, name + ".png")
    im.filepath_raw = path; im.file_format = "PNG"; im.save()
    bpy.data.images.remove(im)
    out = bpy.data.images.load(path, check_existing=False); out.name = name
    return out


def color_node(o):
    m = o.data.materials[0]
    for n in m.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and not any(k in n.image.name.lower() for k in ("norm", "spec", "bump", "rough", "ao")):
            return m, n
    return m, None


def tint(o, rgb, name, contrast=1.0, flat=0.0):
    """Doku parlakligini koruyarak yeni renge boya (flat: detay sondurme, 0..1). Alfa korunur."""
    m, n = color_node(o)
    if n is None:
        print("DOKU YOK", o.name); return
    a = img_np(n.image)
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    valid = a[..., 3] > 0.5
    mean = float(np.median(lum[valid])) if valid.any() else float(lum.mean())
    rel = (lum / max(mean, 1e-4)) ** contrast
    rel = rel * (1 - flat) + flat
    out = a.copy()
    col = np.array(rgb, np.float32) / 255.0
    for c in range(3):
        out[..., c] = col[c] * rel
    n.image = save_np(out, name)
    print("boyandi", o.name, "->", name)


def kill_links(o, sock, val):
    for m in o.data.materials:
        for n in m.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                for l in list(n.inputs[sock].links):
                    m.node_tree.links.remove(l)
                n.inputs[sock].default_value = val


top = find("t-shirt"); pants = find("wool_pants"); shoes = find("shoes05"); hair = find(P["hair"])
NAVY = (40, 66, 104)        # #2f4f7a civari, isikta acik okunmasin diye bir ton koyu
tint(top, NAVY, who + "_forma_ust", contrast=0.6, flat=0.25)
tint(pants, (38, 63, 100), who + "_forma_alt", contrast=0.5, flat=0.6)
tint(shoes, (236, 236, 232), who + "_ayakkabi", contrast=0.35, flat=0.55)
tint(hair, P["hair_rgb"], who + "_sac", contrast=0.9)
for o, r in ((top, 0.82), (pants, 0.84), (shoes, 0.5), (hair, 0.6)):
    kill_links(o, "Roughness", r)

# ten: sicak zeytin tonu
m, n = color_node(body)
a = img_np(n.image)
for c in range(3):
    a[..., c] *= P["skin_mul"][c]
n.image = save_np(a, who + "_ten")
# goz: koyu kahve iris (kirmizi okunmasin)
eyes = find("high-poly")
ep = os.path.join(tex_dir, "goz_koyukahve.png")
for mm in eyes.data.materials:
    for nn in mm.node_tree.nodes:
        if nn.type == "TEX_IMAGE" and nn.image and "eye" in nn.image.name.lower():
            nn.image = bpy.data.images.load(ep); nn.image.name = "goz_koyukahve"
print("boya bitti")


# ---------------- 3) geometriyi sabitle ----------------
def bake_geometry(o):
    arm_mods = [md for md in o.modifiers if md.type == "ARMATURE"]
    for md in arm_mods:
        md.show_viewport = False
    for md in o.modifiers:
        if md.type == "SUBSURF":
            md.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    if o.data.shape_keys:
        o.shape_key_clear()
    o.data = me
    for md in list(o.modifiers):
        if md.type != "ARMATURE":
            o.modifiers.remove(md)
    for md in arm_mods:
        md.show_viewport = True
    me.name = o.name + "_mesh"


for o in meshes:
    bake_geometry(o)
print("geometri sabitlendi")
# ust giysi kaba (crude) agli: yaka/kol agzi kosegen gorunmesin diye 1 kat yumusat (sonra butceye indirilir)
ss = top.modifiers.new("Yumusat", "SUBSURF"); ss.levels = 1; ss.render_levels = 1
bpy.context.view_layer.objects.active = top
for x in bpy.data.objects:
    x.select_set(x is top)
bpy.ops.object.modifier_move_to_index(modifier="Yumusat", index=0)
bpy.ops.object.modifier_apply(modifier="Yumusat")

# ---------------- 4) kiyafet altindaki govdeyi sil ----------------
dg = bpy.context.evaluated_depsgraph_get()
trees = []
for c in (top, pants, shoes):
    bm = bmesh.new(); bm.from_mesh(c.data); bm.transform(c.matrix_world)
    trees.append((BVHTree.FromBMesh(bm), bm))
mw = body.matrix_world
head_z = (arm.matrix_world @ arm.pose.bones["mixamorig:Neck"].head).z
hands = [arm.matrix_world @ arm.pose.bones["mixamorig:%sHand" % s].head for s in ("Left", "Right")]
# giysi agizlarinin (yaka, kol, etek, paca) yakinindaki govde silinmez: aciklikta delik/ic yuz gorunmesin
from mathutils.kdtree import KDTree
_ob = []
for c in (top, pants, shoes):
    bmc = bmesh.new(); bmc.from_mesh(c.data)
    _ob += [c.matrix_world @ v.co for v in bmc.verts if v.is_boundary]
    bmc.free()
kd = KDTree(len(_ob))
for i, p in enumerate(_ob):
    kd.insert(p, i)
kd.balance()
inside = set()
for v in body.data.vertices:
    p = mw @ v.co
    if p.z > head_z - 0.02 or any((p - h).length < 0.06 for h in hands):
        continue
    if kd.find(p)[2] < 0.06:
        continue
    for tree, _ in trees:
        loc, nrm, _, dist = tree.find_nearest(p, 0.03)
        if loc is not None and (p - loc).dot(nrm) < 0.002:
            inside.add(v.index); break
bm = bmesh.new(); bm.from_mesh(body.data)
kill = [f for f in bm.faces if all(v.index in inside for v in f.verts)]
bmesh.ops.delete(bm, geom=kill, context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(body.data); bm.free()
for _, b in trees:
    b.free()
print("kiyafet alti govde:", len(kill), "yuz silindi")


def cut_faces(o, pred, label):
    w = o.matrix_world
    bm = bmesh.new(); bm.from_mesh(o.data)
    k = [f for f in bm.faces if all(pred(w @ v.co) for v in f.verts)]
    bmesh.ops.delete(bm, geom=k, context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data); bm.free()
    print(label, len(k), "yuz silindi")


# ayakkabinin beyaz corap kismi pacadan tasmasin: tabandan 11 cm ustu atilir (paca ortuyor)
sole = min((shoes.matrix_world @ v.co).z for v in shoes.data.vertices)
cut_faces(shoes, lambda p: p.z > sole + 0.11, "corap")
# pantolon beli/dugmesi ustten tasmasin: ust giysinin eteginin ustunde kalan pantolon atilir
tw = top.matrix_world
tz = [(tw @ v.co).z for v in top.data.vertices]
bmt = bmesh.new(); bmt.from_mesh(top.data)
hem = [(tw @ v.co).z for v in bmt.verts if v.is_boundary and (tw @ v.co).z < min(tz) + 0.12]
bmt.free()
hem_top = max(hem)
cut_faces(pants, lambda p: p.z > hem_top + 0.03, "pantolon beli (etek ustu %.3f)" % hem_top)


# ---------------- 5) ucgen butcesi ----------------
def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def decimate(o, ratio):
    if ratio >= 0.999:
        return
    dm = o.modifiers.new("Azalt", "DECIMATE"); dm.ratio = ratio
    bpy.context.view_layer.objects.active = o
    for x in bpy.data.objects:
        x.select_set(x is o)
    bpy.ops.object.modifier_move_to_index(modifier="Azalt", index=0)
    bpy.ops.object.modifier_apply(modifier="Azalt")


for o in meshes:
    print("TRI0", o.name, tris(o))
decimate(find("teeth"), 0.06)
# govde: bas/yuz (boyun ustu) aynen korunur, boyun alti (kollar, eller, ayak bilegi) azaltilir
neck_z = (arm.matrix_world @ arm.pose.bones["mixamorig:Neck"].head).z
vg = body.vertex_groups.new(name="azalt")
vg.add([v.index for v in body.data.vertices if (mw @ v.co).z < neck_z - 0.03], 1.0, "REPLACE")
head_t = sum(len(p.vertices) - 2 for p in body.data.polygons
             if all((mw @ body.data.vertices[i].co).z >= neck_z - 0.03 for i in p.vertices))
low_t = tris(body) - head_t
BODY_LOW = 4600
print("GOVDE bas", head_t, "alt", low_t)
if low_t > BODY_LOW:
    dm = body.modifiers.new("Azalt", "DECIMATE"); dm.ratio = (head_t + BODY_LOW) / tris(body)
    dm.vertex_group = "azalt"; dm.vertex_group_factor = 1.0
    bpy.context.view_layer.objects.active = body
    for x in bpy.data.objects:
        x.select_set(x is body)
    bpy.ops.object.modifier_move_to_index(modifier="Azalt", index=0)
    bpy.ops.object.modifier_apply(modifier="Azalt")
body.vertex_groups.remove(body.vertex_groups["azalt"])
head_t2 = sum(len(p.vertices) - 2 for p in body.data.polygons
              if all((mw @ body.data.vertices[i].co).z >= neck_z - 0.03 for i in p.vertices))
print("GOVDE sonra", tris(body), "bas", head_t2)
caps = {shoes: 1000, hair: 3000 if who == "dilara" else 2600, top: 2600, pants: 1800}
for o, c in caps.items():
    t = tris(o)
    if t > c:
        decimate(o, c / t)


# ---------------- 6) materyalleri sadelestir ----------------
def simplify(o):
    for slot in o.material_slots:
        m = slot.material
        if m is None or not m.use_nodes:
            continue
        imgs = [n.image for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
        if not imgs:
            continue
        col = next((i for i in imgs if not any(k in i.name.lower() for k in ("norm", "spec", "rough", "bump", "_ao"))), None)
        nrm = next((i for i in imgs if "norm" in i.name.lower()), None)
        old_b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        rough = old_b.inputs["Roughness"].default_value if old_b else 0.6
        if "high-poly" in o.name:
            rough = 0.15
        elif o is body:
            rough = 0.55
        nt = m.node_tree; nt.nodes.clear()
        outn = nt.nodes.new("ShaderNodeOutputMaterial")
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        b.inputs["Roughness"].default_value = rough
        nt.links.new(b.outputs[0], outn.inputs[0])
        if col:
            t = nt.nodes.new("ShaderNodeTexImage"); t.image = col
            nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
            if "high-poly" in o.name:
                # goz kuresi: glTF alphaMode MASK (alphaTest 0.5); kornea katmani atilir, saydam siralama sorunu olmaz
                mt = nt.nodes.new("ShaderNodeMath"); mt.operation = "GREATER_THAN"; mt.inputs[1].default_value = 0.5
                nt.links.new(t.outputs["Alpha"], mt.inputs[0]); nt.links.new(mt.outputs[0], b.inputs["Alpha"])
            elif any(k in o.name for k in ("eyebrow", "eyelash", P["hair"])):
                nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
                try:
                    m.blend_method = "HASHED"
                except Exception:
                    pass
                if hasattr(m, "surface_render_method"):
                    m.surface_render_method = "DITHERED"
        if nrm and o is not body:
            t2 = nt.nodes.new("ShaderNodeTexImage"); t2.image = nrm
            t2.image.colorspace_settings.name = "Non-Color"
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nt.links.new(t2.outputs["Color"], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])


for o in meshes:
    simplify(o)
# oyunun ad kurallari (/eyebrow|eyelash|short0|hair/, /high-poly/) sac kartlarini tanisin
for o, nm in ((hair, NAME + ".hair_" + P["hair"]), (top, NAME + ".forma_ust"), (pants, NAME + ".forma_alt"), (shoes, NAME + ".ayakkabi")):
    o.data.materials[0].name = nm
tot = 0
for o in meshes:
    t = tris(o); tot += t
    print("TRI", o.name, t)
print("TOPLAM UCGEN", tot)
arm.name = NAME
bpy.data.orphans_purge(do_recursive=True)
blend = os.path.join(out_dir, who + ".blend")
bpy.ops.wm.save_as_mainfile(filepath=blend)
print("SAVED", blend)
