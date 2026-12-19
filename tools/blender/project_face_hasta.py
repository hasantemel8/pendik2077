"""Gemini yuz fotografini (samples/hasta/on.png, 1024 px) hasta modelinin ten dokusuna isler. Kaynak: 3d modelle/tools/mh/project_face.py; yalniz foto noktalari farkli."""

import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:]
photo_path, tex_out, blend_out = argv[:3]

# fotograftaki noktalar (piksel): goz merkezleri, agiz cizgisi, cene alti
P_EYE_L, P_EYE_R = (412.0, 418.0), (603.0, 418.0)
P_MOUTH_ROW, P_CHIN_ROW = 630.0, 742.0
P_CX = (P_EYE_L[0] + P_EYE_R[0]) / 2
P_ED = P_EYE_R[0] - P_EYE_L[0]
# yuz maskesi (foto uzayinda elips)
M_C, M_R, M_FEATHER = (508.0, 500.0), (200.0, 290.0), 0.22

body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.endswith(".body"))
for m in body.modifiers:
    if m.type == "MASK":
        m.show_viewport = False
dg = bpy.context.evaluated_depsgraph_get()
me = body.evaluated_get(dg).to_mesh()
mw = body.matrix_world
V = np.array([mw @ v.co for v in me.vertices])
N = np.array([(mw.to_3x3() @ v.normal).normalized() for v in me.vertices])
nv = len(V)


def grp(name):
    gi = body.vertex_groups[name].index
    return np.array([v.index for v in body.data.vertices
                     if any(g.group == gi and g.weight > 0.5 for g in v.groups)], dtype=int)


_eo = next(o for o in bpy.data.objects if o.type == "MESH" and "high-poly" in o.name)   # yardimci eklem kupleri silinmis: goz merkezini goz kuresinden al
_E = np.array([_eo.matrix_world @ v.co for v in _eo.data.vertices])
le, re_ = _E[_E[:, 0] > 0].mean(0), _E[_E[:, 0] < 0].mean(0)
lips = V[grp("lips")]
eye_z = (le[2] + re_[2]) / 2
mouth_z = (lips[:, 2].max() + lips[:, 2].min()) / 2
front = V[(np.abs(V[:, 0]) < 0.006) & (V[:, 2] < mouth_z) & (V[:, 2] > mouth_z - 0.14)]
chin_z = front[front[:, 1] < lips[:, 1].min() + 0.035][:, 2].min()
ed = abs(le[0] - re_[0])
# mesh +X = karakterin sol tarafi = fotografta sag (izleyici icin)
sx = P_ED / ed
sign = 1.0 if le[0] > re_[0] else -1.0
P_EYE_ROW = P_EYE_L[1]

# dikey parca parca esleme: z -> satir
zk = np.array([chin_z - 0.3, chin_z, mouth_z, eye_z, eye_z + 0.4])
rk = np.array([P_CHIN_ROW + 0.3 * sx, P_CHIN_ROW, P_MOUTH_ROW, P_EYE_ROW, P_EYE_ROW - 0.4 * sx])
row = np.interp(V[:, 2], zk, rk)
col = P_CX + sign * sx * V[:, 0] * (1 if le[0] > 0 else -1) * (1 if sign > 0 else -1)
col = P_CX + sx * V[:, 0] * (1.0 if le[0] > 0 else -1.0)
print(f"olcek {sx:.1f} px/m, goz z {eye_z:.3f} agiz {mouth_z:.3f} cene {chin_z:.3f}")

img = bpy.data.images.load(photo_path)
W, H = img.size
# --- maske ---
dx = (col - M_C[0]) / M_R[0]
dy = (row - M_C[1]) / M_R[1]
r = np.sqrt(dx * dx + dy * dy)
m_ell = np.clip((1.0 - r) / M_FEATHER, 0, 1)
m_ell = m_ell * m_ell * (3 - 2 * m_ell)
facing = np.clip((-N[:, 1] - 0.25) / 0.35, 0, 1)
front_side = (V[:, 1] < le[1] + 0.035).astype(float)
mask = m_ell * facing * front_side
# goz acikligi: goz kuresinin kendisi ayri mesh; kapak kenarini fotodan al
print("maske vertex:", int((mask > 0.5).sum()))

# --- fotograf piksellerinden vertex rengi ornekle, ten rengi eslemesi icin ---
px = np.array(img.pixels[:]).reshape(H, W, 4)[::-1]  # satir 0 = ust
ci = np.clip(col.round().astype(int), 0, W - 1)
ri = np.clip(row.round().astype(int), 0, H - 1)
photo_rgb = px[ri, ci, :3]

# ten dokusu
mat = body.data.materials[0]
skin_node = next(n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE")
skin = skin_node.image
SW, SH = skin.size
spx = np.array(skin.pixels[:]).reshape(SH, SW, 4)
uv = body.data.uv_layers.active.data
vuv = np.zeros((nv, 2))
for poly in body.data.polygons:
    for li in poly.loop_indices:
        vuv[body.data.loops[li].vertex_index] = uv[li].uv
su = np.clip((vuv[:, 0] * (SW - 1)).round().astype(int), 0, SW - 1)
sv = np.clip((vuv[:, 1] * (SH - 1)).round().astype(int), 0, SH - 1)
skin_rgb = spx[sv, su, :3]
# yanaklar: maske yuksek, goz/agiz/kas disi
cheek = (mask > 0.9) & (np.abs(V[:, 2] - (eye_z - 0.035)) < 0.012) & (np.abs(V[:, 0]) > 0.025) & (np.abs(V[:, 0]) < 0.05)
gain = np.median(photo_rgb[cheek], 0) / np.maximum(np.median(skin_rgb[cheek], 0), 1e-3)
print("ten kazanci", np.round(gain, 3), "yanak vertex", int(cheek.sum()))

# --- bake icin gecici materyal ---
puv = body.data.uv_layers.new(name="photo")
for poly in body.data.polygons:
    for li in poly.loop_indices:
        vi = body.data.loops[li].vertex_index
        puv.data[li].uv = (col[vi] / W, 1.0 - row[vi] / H)
attr = body.data.attributes.new("fmask", "FLOAT", "POINT")
attr.data.foreach_set("value", mask.astype(np.float32))

nt = mat.node_tree
nodes, links = nt.nodes, nt.links
main_uv = body.data.uv_layers[0].name
u_main = nodes.new("ShaderNodeUVMap"); u_main.uv_map = main_uv
u_ph = nodes.new("ShaderNodeUVMap"); u_ph.uv_map = "photo"
t_sk = nodes.new("ShaderNodeTexImage"); t_sk.image = skin
t_ph = nodes.new("ShaderNodeTexImage"); t_ph.image = img; t_ph.extension = "EXTEND"
links.new(u_main.outputs[0], t_sk.inputs[0]); links.new(u_ph.outputs[0], t_ph.inputs[0])
g = nodes.new("ShaderNodeMix"); g.data_type = "RGBA"; g.blend_type = "MULTIPLY"
g.inputs[0].default_value = 1.0
g.inputs[7].default_value = (*gain, 1.0)
links.new(t_sk.outputs[0], g.inputs[6])
am = nodes.new("ShaderNodeAttribute"); am.attribute_name = "fmask"
mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
links.new(am.outputs["Fac"], mix.inputs[0]); links.new(g.outputs[2], mix.inputs[6]); links.new(t_ph.outputs[0], mix.inputs[7])
em = nodes.new("ShaderNodeEmission"); links.new(mix.outputs[2], em.inputs[0])
out = next(n for n in nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
old_link = [l for l in out.inputs[0].links]
old_src = old_link[0].from_socket if old_link else None
links.new(em.outputs[0], out.inputs[0])
target = bpy.data.images.new("hasta_skin", SW, SH)
t_out = nodes.new("ShaderNodeTexImage"); t_out.image = target
for n in nodes:
    n.select = False
t_out.select = True; nodes.active = t_out
body.data.uv_layers.active = body.data.uv_layers[main_uv]

s = bpy.context.scene
s.render.engine = "CYCLES"; s.cycles.samples = 1; s.cycles.device = "CPU"
s.render.bake.margin = 8
for o in bpy.data.objects:
    o.select_set(False)
body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.bake(type="EMIT")
target.filepath_raw = tex_out; target.file_format = "PNG"; target.save()
print("doku kaydedildi", tex_out)

# materyali eski haline getir, ten dokusunu yenisiyle degistir
for n in (u_ph, t_ph, g, am, mix, em, t_out, u_main, t_sk):
    nodes.remove(n)
if old_src:
    links.new(old_src, out.inputs[0])
newimg = bpy.data.images.load(tex_out)
skin_node.image = newimg
body.data.uv_layers.remove(body.data.uv_layers["photo"])
body.data.attributes.remove(body.data.attributes["fmask"])
for m in body.modifiers:
    if m.type == "MASK":
        m.show_viewport = True
bpy.ops.wm.save_as_mainfile(filepath=blend_out)
print("SAVED", blend_out)
