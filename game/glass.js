// Araç camları — gerçeğe yakın kırılma:
//  • Ön cam (lamine): dağılmaz. Her kurşun bir örümcek ağı çatlağı ve delik bırakır, çatlaklar birikir.
//  • Yan ve arka camlar (temperli): yalnız vurulan pencere kırılır. Cam bir an çatlak çatlak beyazlar,
//    sonra binlerce küçük küp parçaya ayrılıp dökülür. Parçalar zıplar, yerde parlayarak kalır, bir kısmı koltuğa düşer.
// Camlar çoğunlukla tek ağda birleşik: vurulan üçgenden komşu üçgenlere yayılarak o pencere bulunur.
import * as THREE from 'three';

const R = Math.random;
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// lamine cam örümcek ağı: ezik beyaz merkez, uzun dallanan ışınlar, halka çatlaklar
const webTex = () => tex(256, 256, (g) => {
  const c = 128, rays = 16 + Math.floor(R() * 8), ang = [];
  const core = g.createRadialGradient(c, c, 0, c, c, 22); core.addColorStop(0, 'rgba(250,252,255,0.95)'); core.addColorStop(0.5, 'rgba(225,235,245,0.6)'); core.addColorStop(1, 'rgba(220,230,240,0)');
  g.fillStyle = core; g.beginPath(); g.arc(c, c, 22, 0, 7); g.fill();
  g.strokeStyle = 'rgba(235,244,255,0.85)';
  for (let i = 0; i < rays; i++) {
    let a = (i / rays) * 6.283 + (R() - 0.5) * 0.3; ang.push(a); let x = c, y = c; const L = 50 + R() * 75;
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
    for (let d = 0; d < L; d += 6) { a += (R() - 0.5) * 0.25; x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); g.lineWidth = Math.max(0.5, 1.4 - d / L); }
    g.stroke();
    if (R() < 0.5) { let bx = c + Math.cos(a) * L * 0.5, by = c + Math.sin(a) * L * 0.5, ba = a + (R() < 0.5 ? 0.6 : -0.6); g.lineWidth = 0.7; g.beginPath(); g.moveTo(bx, by); for (let k = 0; k < 5; k++) { ba += (R() - 0.5) * 0.4; bx += Math.cos(ba) * 6; by += Math.sin(ba) * 6; g.lineTo(bx, by); } g.stroke(); }
  }
  // halkalar: ışınlar arasında kırık çizgiler
  ang.sort((p, q) => p - q);
  for (let r = 14; r < 95; r += 10 + R() * 12) {
    g.lineWidth = 0.8; g.globalAlpha = 0.75 - r / 160;
    for (let i = 0; i < ang.length; i++) { if (R() < 0.3) continue; const a0 = ang[i], a1 = ang[(i + 1) % ang.length] + (i === ang.length - 1 ? 6.283 : 0), rr = r + (R() - 0.5) * 5;
      g.beginPath(); g.moveTo(c + Math.cos(a0) * rr, c + Math.sin(a0) * rr); g.lineTo(c + Math.cos((a0 + a1) / 2) * (rr - 3), c + Math.sin((a0 + a1) / 2) * (rr - 3)); g.lineTo(c + Math.cos(a1) * rr, c + Math.sin(a1) * rr); g.stroke(); }
  }
  g.globalAlpha = 1; g.fillStyle = 'rgba(15,15,18,1)'; g.beginPath(); g.arc(c, c, 3.2, 0, 7); g.fill();   // kurşun deliği
});
// temperli camın dağılmadan önceki hâli: her yer ince, sık, beyazımsı çatlak ağı
const crazeTex = () => tex(256, 256, (g) => {
  g.fillStyle = 'rgba(210,225,235,0.18)'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(240,248,255,0.8)'; g.lineWidth = 0.8;
  for (let i = 0; i < 520; i++) { let x = R() * 256, y = R() * 256, a = R() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { a += (R() - 0.5) * 1.4; x += Math.cos(a) * (4 + R() * 7); y += Math.sin(a) * (4 + R() * 7); g.lineTo(x, y); } g.stroke(); }
});

export function createGlass(G, scene) {
  const webs = [webTex(), webTex(), webTex()];
  const webM = webs.map((m) => new THREE.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
  const webG = new THREE.PlaneGeometry(1, 1);
  const crazeT = crazeTex(); crazeT.wrapS = crazeT.wrapT = THREE.RepeatWrapping;
  const crazeM = new THREE.MeshBasicMaterial({ map: crazeT, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });

  // dökülen küp parçalar: tek InstancedMesh
  const N = 1600;
  const bitM = new THREE.MeshStandardMaterial({ color: 0xa9cbc4, roughness: 0.04, metalness: 0.55, envMapIntensity: 1.8 });
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bitM, N);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bits.frustumCulled = false; bits.count = 0; bits.userData.noHit = true;
  scene.add(bits);
  const P = [];   // { p, v, q, w, s, t, rest, floor, life }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const pending = [];   // çatlayıp bekleyen temperli camlar: { mesh, tris, overlay, t, v, d, h }

  // ağı aracın kendi kopyası yap (aynı geometriyi paylaşan diğer arabalar etkilenmesin), indekssiz hâle getir
  function own(mesh) {
    if (mesh.userData.ownGlass) return mesh.geometry;
    const g0 = mesh.geometry, g = g0.index ? g0.toNonIndexed() : g0.clone();
    mesh.geometry = g; mesh.userData.ownGlass = true; return g;
  }
  // vurulan üçgenden komşulara yayılarak o pencerenin üçgenleri
  function pane(g, f0) {
    const A = g.attributes.position.array, nt = A.length / 9;
    if (!g.userData.adj) {
      const key = (i) => `${Math.round(A[i * 3] * 400)},${Math.round(A[i * 3 + 1] * 400)},${Math.round(A[i * 3 + 2] * 400)}`;
      const map = new Map(), tv = [];
      for (let t = 0; t < nt; t++) { const ks = [key(t * 3), key(t * 3 + 1), key(t * 3 + 2)]; tv.push(ks); for (const k of ks) { let l = map.get(k); if (!l) map.set(k, (l = [])); l.push(t); } }
      g.userData.adj = { map, tv };
    }
    const { map, tv } = g.userData.adj, nrm = (t) => { const a = new THREE.Vector3().fromArray(A, t * 9), b = new THREE.Vector3().fromArray(A, t * 9 + 3), c = new THREE.Vector3().fromArray(A, t * 9 + 6); return b.sub(a).cross(c.sub(a)).normalize(); };
    const n0 = nrm(f0), seen = new Set([f0]), q = [f0];
    while (q.length && seen.size < 4000) { const t = q.pop(); for (const k of tv[t]) for (const o of map.get(k)) if (!seen.has(o) && !g.userData.gone?.has(o) && Math.abs(nrm(o).dot(n0)) > 0.8) { seen.add(o); q.push(o); } }
    return [...seen];
  }
  function collapse(g, tris) {
    const A = g.attributes.position.array; g.userData.gone = g.userData.gone || new Set();
    for (const t of tris) { g.userData.gone.add(t); for (let k = 3; k < 9; k++) A[t * 9 + k] = A[t * 9 + (k % 3)]; }
    g.attributes.position.needsUpdate = true;
  }
  // pencere kopyası (çatlak görünümlü): aynı üçgenler, düzleme yansıtılmış UV
  function overlay(mesh, tris) {
    const A = mesh.geometry.attributes.position.array, pos = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
    const a = new THREE.Vector3().fromArray(A, tris[0] * 9), n = new THREE.Vector3().fromArray(A, tris[0] * 9 + 3).sub(a).cross(new THREE.Vector3().fromArray(A, tris[0] * 9 + 6).sub(a)).normalize();
    const ax = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(n).normalize() : new THREE.Vector3(1, 0, 0), ay = n.clone().cross(ax);
    tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const p = new THREE.Vector3().fromArray(A, t * 9 + k * 3); p.toArray(pos, i * 9 + k * 3); uv[i * 6 + k * 2] = p.dot(ax) / 0.6; uv[i * 6 + k * 2 + 1] = p.dot(ay) / 0.6; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const o = new THREE.Mesh(g, crazeM); o.userData.noHit = true; o.renderOrder = 3; mesh.add(o); return o;
  }
  function spawnBits(mesh, tris, v, d, hp) {
    const A = mesh.geometry.attributes.position.array, mw = mesh.matrixWorld, wp = [];
    let area = 0; const ar = tris.map((t) => { const a = new THREE.Vector3().fromArray(A, t * 9).applyMatrix4(mw), b = new THREE.Vector3().fromArray(A, t * 9 + 3).applyMatrix4(mw), c = new THREE.Vector3().fromArray(A, t * 9 + 6).applyMatrix4(mw); wp.push([a, b, c]); const s = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; area += s; return area; });
    const n = Math.min(320, Math.max(40, Math.round(area * 520))), floor0 = v.pos.y + 0.02, sx = Math.sin(v.yaw), cz = Math.cos(v.yaw);
    for (let i = 0; i < n; i++) {
      const r = R() * area; let k = ar.findIndex((x) => x >= r); if (k < 0) k = 0; const [a, b, c] = wp[k];
      let u = R(), w = R(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
      const p = a.clone().addScaledVector(b.clone().sub(a), u).addScaledVector(c.clone().sub(a), w);
      // kurşun yönünde itiş isabete yakın parçalarda güçlü, kenarlarda neredeyse sadece döküntü
      const near = Math.max(0, 1 - p.distanceTo(hp) / 0.7), push = 0.4 + near * 3.2 * R();
      const vel = new THREE.Vector3(d.x * push + (R() - 0.5) * 0.9, (R() - 0.3) * 0.9 + near * 0.6, d.z * push + (R() - 0.5) * 0.9);
      // araç içine düşen parçalar koltukta/tabanda kalır
      const lx = (p.x - v.pos.x) * cz - (p.z - v.pos.z) * sx, lz = (p.x - v.pos.x) * sx + (p.z - v.pos.z) * cz, inside = Math.abs(lx) < v.spec.wid / 2 - 0.12 && Math.abs(lz) < v.spec.len / 2 - 0.3;
      const s = 0.008 + R() * 0.014;
      add({ p, v: vel, e: new THREE.Euler(R() * 6, R() * 6, R() * 6), w: new THREE.Vector3((R() - 0.5) * 30, (R() - 0.5) * 30, (R() - 0.5) * 30), s: new THREE.Vector3(s, s * (0.5 + R() * 0.4), s * (0.8 + R() * 0.5)), t: 0, rest: false, floor: inside ? v.pos.y + 0.42 : floor0, life: inside ? 6 + R() * 4 : 28 + R() * 10 });
    }
  }
  function add(b) { if (P.length >= N) P.splice(0, Math.max(1, P.length - N + 1)); P.push(b); }

  function laminated(mesh, h, nWorld, w) {
    const m = new THREE.Mesh(webG, webM[Math.floor(R() * webM.length)]); m.userData.noHit = true;
    const s = (w && w.id === 'shotgun' ? 1.1 : 0.6) + R() * 0.4;
    m.position.copy(h.point).addScaledVector(nWorld, 0.005); m.lookAt(h.point.clone().add(nWorld)); m.rotateZ(R() * 6.28); m.scale.set(s, s, 1);
    scene.add(m); mesh.attach(m);
    const L = (mesh.userData.webs = mesh.userData.webs || []); L.push(m); if (L.length > 24) { const x = L.shift(); x.parent && x.parent.remove(x); }
  }

  return {
    // isabet: true dönerse cam artık kurşunu geçirir
    hit(v, h, nWorld, d, w) {
      const mesh = h.object; if (h.faceIndex == null) return false;
      const g = own(mesh);
      if (g.userData.gone && g.userData.gone.has(h.faceIndex)) return true;
      const tris = pane(g, h.faceIndex);
      // pencerenin araca göre yönü ve yeri: önde, eğik ve öne bakan → ön cam (lamine)
      const ln = { y: nWorld.y, z: nWorld.x * Math.sin(v.yaw) + nWorld.z * Math.cos(v.yaw) }, L = v.toLocal(h.point);
      const isWind = L.z > v.spec.len * 0.05 && Math.abs(ln.z) > 0.4 && Math.abs(ln.y) > 0.15 && !mesh.parent?.name?.startsWith('door');
      G.audio.glass && G.audio.glass(h.point);
      if (isWind) { laminated(mesh, h, nWorld, w); return false; }
      if (pending.some((p) => p.mesh === mesh && p.tris[0] === tris[0])) { const p = pending.find((x) => x.mesh === mesh && x.tris[0] === tris[0]); p.t = Math.min(p.t, 0.02); return true; }
      const ov = overlay(mesh, tris);
      collapse(g, tris);
      // bir an yerinde çatlak çatlak durur, sonra dökülür (ikinci kurşun/pompalı hemen döker)
      pending.push({ mesh, tris, ov, v, d: d.clone(), hp: h.point.clone(), t: w && w.id === 'shotgun' ? 0.03 : 0.06 + R() * 0.45 });
      v.glassBroken = true;
      return true;
    },
    update(dt) {
      for (let i = pending.length - 1; i >= 0; i--) {
        const p = pending[i]; p.t -= dt; if (p.t > 0) continue;
        pending.splice(i, 1);
        // dökülme: çatlak katman kalkar, küpler saçılır; ses: önce kırılma sonra şıngırtı
        p.mesh.updateMatrixWorld(true);
        const ov = p.ov;
        // orijinal konumlar overlay'de saklı: parçaları oradan üret
        const fake = { geometry: ov.geometry, matrixWorld: p.mesh.matrixWorld };
        spawnBits(fake, p.tris.map((_, k) => k), p.v, p.d, p.hp);
        ov.parent && ov.parent.remove(ov); ov.geometry.dispose();
        G.audio.glass && G.audio.glass(p.hp);
        setTimeout(() => G.audio.glass && G.audio.glass(p.hp), 160 + R() * 120);
      }
      if (!P.length) { bits.count = 0; return; }
      let n = 0;
      for (let i = P.length - 1; i >= 0; i--) {
        const b = P[i]; b.t += dt;
        if (b.t > b.life) { P.splice(i, 1); continue; }
        if (!b.rest) {
          b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt); b.e.x += b.w.x * dt; b.e.y += b.w.y * dt; b.e.z += b.w.z * dt;
          if (b.p.y < b.floor) { b.p.y = b.floor; if (Math.abs(b.v.y) > 0.6) { b.v.y *= -0.28; b.v.x *= 0.45; b.v.z *= 0.45; b.w.multiplyScalar(0.4); } else { b.rest = true; b.e.x = 0; b.e.z = (R() - 0.5) * 0.3; } }
        }
      }
      for (const b of P) {
        const fade = Math.min(1, (b.life - b.t) / 2);
        _q.setFromEuler(b.e); _s.copy(b.s).multiplyScalar(fade); _m.compose(b.p, _q, _s); bits.setMatrixAt(n++, _m);
      }
      bits.count = n; bits.instanceMatrix.needsUpdate = true;
    },
  };
}
