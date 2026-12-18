// Devrilen direkler: sokak lambası ve trafik ışığı direği hızla çarpan araçla yamulup yana yatar, araç geçer.
// Görseller instanced olduğu için çarpılan direğin parçaları (direk, kol, lamba, yer ışığı / sinyal kafası, mercekler)
// konumlarından bulunur ve matrisleri tabandaki menteşe etrafında döndürülür.
import * as THREE from 'three';

const PARTS = { pole: 0.35, arm: 2.6, lamp: 2.6, pool: 2.6, sigPole: 0.35, sigBox: 0.35, sigLens: 0.5 };

export function createKnock(G) {
  let meshes = null;
  const falling = [];
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _r = new THREE.Matrix4(), _ti = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  function find() {
    meshes = [];
    G.scene.traverse((o) => { if (o.isInstancedMesh && PARTS[o.name] != null) meshes.push(o); });
  }
  // çarpılan direğin parçaları
  function partsAt(x, z) {
    if (!meshes) find();
    const out = [];
    for (const m of meshes) {
      const R = PARTS[m.name];
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, _m); _p.setFromMatrixPosition(_m);
        if (Math.hypot(_p.x - x, _p.z - z) < R) out.push({ m, i, m0: _m.clone() });
      }
    }
    return out;
  }
  return {
    // box: çarpılan çarpışma kutusu, dir: aracın gidiş yönü, sp: çarpma hızı (m/s). true dönerse araç geçer
    hit(box, dir, sp) {
      if (box.broken || box.tag !== 'pole' || box.x1 - box.x0 > 0.5 || sp < 6) return false;
      const x = (box.x0 + box.x1) / 2, z = (box.z0 + box.z1) / 2, parts = partsAt(x, z);
      if (!parts.length) return false;   // görseli bulunamayan direk (ör. tabela) sağlam kalır
      box.broken = true;
      const d = new THREE.Vector3(dir.x, 0, dir.z).normalize(), axis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize();
      falling.push({ parts, x, z, axis, t: 0, ang: 0, v: Math.min(4, sp * 0.12), to: 1.05 + Math.random() * 0.4 });
      G.audio.crash && G.audio.crash(Math.min(1, sp / 25), new THREE.Vector3(x, 1, z));
      G.audio.woodBreak && G.audio.woodBreak(new THREE.Vector3(x, 1, z));
      G.shake && G.shake(0.12);
      // yer ışığı söner
      for (const p of parts) if (p.m.name === 'pool') { p.m0.decompose(_p, _q, _s); _s.setScalar(0.0001); p.m.setMatrixAt(p.i, _m.compose(_p, _q, _s)); p.m.instanceMatrix.needsUpdate = true; p.dead = true; }
      return true;
    },
    update(dt) {
      for (let k = falling.length - 1; k >= 0; k--) {
        const f = falling[k]; f.t += dt;
        // ağırlıkla hızlanarak yatar, sona yaklaşınca metal büküldüğü için yavaşlar, küçük sekme
        f.v += (3.2 * Math.sin(Math.min(f.ang + 0.15, 1.4)) - f.v * 0.8) * dt; f.ang += f.v * dt;
        if (f.ang >= f.to) { f.ang = f.to; f.v = -f.v * 0.15; if (Math.abs(f.v) < 0.05) { f.v = 0; f.done = true; } }
        _t.makeTranslation(f.x, 0, f.z); _ti.makeTranslation(-f.x, 0, -f.z); _r.makeRotationAxis(f.axis, f.ang);
        const M = _t.clone().multiply(_r).multiply(_ti);
        for (const p of f.parts) { if (p.dead) continue; p.m.setMatrixAt(p.i, _m.copy(M).multiply(p.m0)); p.m.instanceMatrix.needsUpdate = true; }
        if (f.done || f.t > 4) falling.splice(k, 1);
      }
    },
  };
}
