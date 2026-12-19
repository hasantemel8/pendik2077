// FPS: aynı ebeveyn altındaki hareketsiz mesh'leri görünüşe göre (malzeme rengi/doku/parlaklık) birleştirir.
// Ebeveyn grupların dönüşleri korunur (tekerlek, direksiyon, pervane grupları aynen döner). `keep` içindeki mesh'lere dokunulmaz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const sig = (m, o) => [m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.metalness, m.roughness, m.map && m.map.uuid,
  m.transparent, m.opacity, m.side, m.alphaTest, m.blending, m.depthWrite, o.castShadow, o.receiveShadow, o.renderOrder, o.visible].join('|');

export function collectRefs(obj, out = new Set(), seen = new Set()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return out; seen.add(obj);
  if (obj.isObject3D) { out.add(obj); return out; }
  for (const v of Array.isArray(obj) ? obj : Object.values(obj)) collectRefs(v, out, seen);
  return out;
}

export function mergeByParent(root, keep = new Set()) {
  let before = 0, after = 0;
  const parents = []; root.traverse((o) => { if (!o.isMesh) parents.push(o); });
  for (const p of parents) {
    const by = new Map();
    for (const o of p.children) {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || keep.has(o) || o.children.length || o.morphTargetInfluences || Array.isArray(o.material) || o.userData.live) continue;
      const k = sig(o.material, o); if (!by.has(k)) by.set(k, []); by.get(k).push(o);
    }
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const geos = list.map((o) => { o.updateMatrix(); const g0 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g0.applyMatrix4(o.matrix);
        for (const n of Object.keys(g0.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g0.deleteAttribute(n);
        if (!g0.attributes.normal) g0.computeVertexNormals();
        if (!g0.attributes.uv) g0.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g0.attributes.position.count * 2), 2));
        g0.morphAttributes = {}; return g0; });
      let mg = null; try { mg = mergeGeometries(geos, false); } catch (e) { mg = null; }
      geos.forEach((g) => g.dispose());
      if (!mg) continue;
      const f = list[0], m = new THREE.Mesh(mg, f.material);
      m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow; m.renderOrder = f.renderOrder; m.userData.merged = list.length;
      for (const o of list) p.remove(o);
      p.add(m); before += list.length; after++;
    }
  }
  return { before, after };
}
