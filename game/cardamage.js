// Araç yüzey hasarı: kurşun delikleri (gövde grubu başına tek InstancedMesh), vertex ezikleri,
// kaput aralanması, tampon sarkması, kırık far. Hepsi repair() ile geri alınabilir.
import * as THREE from 'three';

const MAXH = 40;                  // araç başına toplam delik
const PER = { body: 32, door: 8 };
const Z = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Vector3(), _v = new THREE.Vector3();
let GEO = null, MAT = null;

function holeTex() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), h = S / 2;
  // boyası kalkmış parlak sac halkası (düzensiz kenar)
  x.beginPath();
  for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, r = 19 + Math.random() * 9; x.lineTo(h + Math.cos(a) * r, h + Math.sin(a) * r); }
  const gm = x.createRadialGradient(h, h, 8, h, h, 28); gm.addColorStop(0, '#f2f4f6'); gm.addColorStop(0.55, '#a9afb6'); gm.addColorStop(1, 'rgba(120,124,130,0.85)');
  x.fillStyle = gm; x.fill();
  // içe kıvrılmış kenar gölgesi + koyu delik
  const gd = x.createRadialGradient(h, h, 4, h, h, 15); gd.addColorStop(0, '#020202'); gd.addColorStop(0.6, '#0c0b0a'); gd.addColorStop(1, 'rgba(30,28,26,0)');
  x.fillStyle = gd; x.beginPath(); x.arc(h, h, 15, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#000'; x.beginPath(); x.arc(h, h, 7.5, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function res() {
  if (GEO) return;
  GEO = new THREE.PlaneGeometry(1, 1);
  MAT = new THREE.MeshStandardMaterial({ map: holeTex(), transparent: true, depthWrite: false, alphaTest: 0.05, metalness: 0.55, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}
function st(v) { return v._dm || (v._dm = { groups: new Map(), geos: null, total: 0, lights: null, hood: false, sag: {} }); }

// kurşun deliği: isabet eden meshin bağlı olduğu gruba (gövde / kapı) instance olarak eklenir
export function bulletHole(v, h, n, w) {
  res();
  const D = st(v), par = h.object.parent || v.root;
  let g = D.groups.get(par);
  if (!g) {
    const door = /^door_/.test(par.name), cap = door ? PER.door : PER.body;
    const im = new THREE.InstancedMesh(GEO, MAT, cap); im.count = 0; im.frustumCulled = false; im.renderOrder = 2;
    im.userData.noHit = true; im.castShadow = false; im.receiveShadow = false;
    par.add(im); g = { im, cap, next: 0, par }; D.groups.set(par, g);
  }
  const sz = (w && w.id === 'shotgun' ? 0.08 : w && w.id === 'rifle' ? 0.13 : 0.115) * (0.85 + Math.random() * 0.3);
  _p.copy(h.point).addScaledVector(n, 0.012);
  _q.setFromUnitVectors(Z, n); _q2.setFromAxisAngle(Z, Math.random() * 6.28); _q.multiply(_q2);
  _m.compose(_p, _q, _s.set(sz, sz, sz));
  _m2.copy(par.matrixWorld).invert().multiply(_m);
  g.im.setMatrixAt(g.next, _m2); g.next = (g.next + 1) % g.cap; g.im.count = Math.min(g.cap, g.im.count + 1); g.im.instanceMatrix.needsUpdate = true;
  D.total = 0; for (const x of D.groups.values()) D.total += x.im.count;
  // boya parçacıkları
  const fx = v.G.fx, pc = v.paintMats && v.paintMats[0] ? v.paintMats[0].color : null;
  if (fx && pc) for (let i = 0; i < 6; i++) fx.emitN({ x: h.point.x, y: h.point.y, z: h.point.z, vx: n.x * 2 + (Math.random() - 0.5) * 2.5, vy: n.y * 2 + Math.random() * 2, vz: n.z * 2 + (Math.random() - 0.5) * 2.5, max: 0.7, size: 0.025 + Math.random() * 0.02, r: pc.r, g: pc.g, b: pc.b, grav: 9.8 });
}

// deforme edilebilir meshler: tekerlek, sürücü, far ışığı, delikler hariç
function geos(v) {
  const D = st(v); if (D.geos) return D.geos;
  D.geos = [];
  const skip = new Set(); if (v.beam) skip.add(v.beam);
  const bad = (o) => { for (let a = o; a && a !== v.root; a = a.parent) { if (/^wheel_/.test(a.name) || (v.npcDriver && a === v.npcDriver.root)) return true; } return false; };
  v.root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || skip.has(o) || o.userData.noHit || bad(o)) return;
    const p = o.geometry && o.geometry.attributes.position; if (!p || p.count > 30000) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.blending === THREE.AdditiveBlending) return;
    D.geos.push({ mesh: o, orig: o.geometry, own: null });
  });
  return D.geos;
}
// fn(p) kök (araç) uzayında noktayı değiştirir, değiştiyse true döner
function deform(v, fn, upd) {
  if (upd) v.root.updateMatrixWorld(true);
  const rootInv = _m2.copy(v.root.matrixWorld).invert().clone();
  for (const e of geos(v)) {
    const M = new THREE.Matrix4().multiplyMatrices(rootInv, e.mesh.matrixWorld), Mi = M.clone().invert();
    const src = e.own || e.orig, pa = src.attributes.position; let changed = false, copy = null;
    for (let i = 0; i < pa.count; i++) {
      _v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(M); _p.copy(_v);
      if (!fn(_v)) continue;
      if (!e.own) { e.own = e.orig.clone(); e.mesh.geometry = e.own; e.touched = new Uint8Array(pa.count); }
      if (!copy) copy = e.own.attributes.position;
      _v.applyMatrix4(Mi); copy.setXYZ(i, _v.x, _v.y, _v.z); e.touched[i] = 1; changed = true;
    }
    if (changed) {
      copy.needsUpdate = true;
      // yalnız oynayan vertexlerin normali yeniden hesaplanır; gerisi modelin keskin kenarlarını korur
      const n0 = e.orig.attributes.normal;
      if (n0) { e.own.computeVertexNormals(); const n1 = e.own.attributes.normal; for (let i = 0; i < n1.count; i++) if (!e.touched[i]) n1.setXYZ(i, n0.getX(i), n0.getY(i), n0.getZ(i)); n1.needsUpdate = true; }
      e.own.computeBoundingSphere(); e.own.computeBoundingBox();
    }
  }
  // delikler de sacla birlikte gitsin
  for (const g of st(v).groups.values()) {
    const M = new THREE.Matrix4().multiplyMatrices(rootInv, g.par.matrixWorld), Mi = M.clone().invert(); let ch = false;
    for (let i = 0; i < g.im.count; i++) {
      g.im.getMatrixAt(i, _m); _m.decompose(_v, _q, _s); _v.applyMatrix4(M);
      if (!fn(_v)) continue; _v.applyMatrix4(Mi); _m.compose(_v, _q, _s); g.im.setMatrixAt(i, _m); ch = true;
    }
    if (ch) g.im.instanceMatrix.needsUpdate = true;
  }
}
// ezik: kök uzayında p noktasında, dir yönüne (içeri) depth kadar, r yarıçapında yumuşak çukur
export function dent(v, p, dir, r, depth, upd = false) {
  const r2 = r * r;
  deform(v, (q) => { const d2 = q.distanceToSquared(p); if (d2 >= r2) return false; const f = 0.5 + 0.5 * Math.cos(Math.PI * Math.sqrt(d2) / r); q.addScaledVector(dir, depth * f); return true; }, upd);
}
// dünya noktası + dünya yönünden ezik
export function dentWorld(v, pw, dw, r, depth) {
  const inv = new THREE.Matrix4().copy(v.root.matrixWorld).invert();
  const p = pw.clone().applyMatrix4(inv), d = dw.clone().transformDirection(inv);
  dent(v, p, d, r, depth, false);
}
// kaput hafif aralanır / ortadan bombe yapar
export function hoodPop(v) {
  const D = st(v); if (D.hood) return; D.hood = true;
  const L = v.spec.len, z0 = L * 0.12, z1 = L * 0.5;
  v.root.updateMatrixWorld(true);
  let top = 0; const rootInv = new THREE.Matrix4().copy(v.root.matrixWorld).invert();
  for (const e of geos(v)) { const m = Array.isArray(e.mesh.material) ? e.mesh.material[0] : e.mesh.material; if (!m || !/paint|body/i.test(m.name || '')) continue;
    const M = new THREE.Matrix4().multiplyMatrices(rootInv, e.mesh.matrixWorld), pa = (e.own || e.orig).attributes.position;
    for (let i = 0; i < pa.count; i++) { _v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(M); if (_v.z > L * 0.22 && _v.z < L * 0.42 && Math.abs(_v.x) < v.spec.wid * 0.3 && _v.y > top) top = _v.y; } }
  if (!top) return;
  deform(v, (q) => { if (q.z < z0 || q.z > z1 || q.y < top - 0.09 || q.y > top + 0.035 || Math.abs(q.x) > v.spec.wid * 0.46) return false;
    const t = (q.z - z0) / (z1 - z0); q.y += 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.02 * t; return true; }, false);
}
// tampon sarkar: side +1 ön, -1 arka; sx hangi köşe daha çok düşsün
export function bumperSag(v, side, sx) {
  const D = st(v); if (D.sag[side]) return; D.sag[side] = true;
  const L = v.spec.len, W = v.spec.wid, top = v.spec.hgt * 0.4;
  v.root.updateMatrixWorld(true);
  deform(v, (q) => { const zz = side * q.z; if (zz < L * 0.4 || q.y > top) return false;
    const t = Math.min(1, (zz - L * 0.4) / (L * 0.08)), k = 0.35 + 0.65 * Math.max(0, Math.min(1, 0.5 + 0.5 * sx * q.x / (W / 2)));
    q.y = Math.max(0.04, q.y - 0.14 * t * k); q.z -= side * 0.03 * t; return true; }, false);
}
// farlar kırılır: emissive söner
export function breakLights(v) {
  const D = st(v); if (D.lights) return;
  D.lights = (v.lights || []).map((m) => ({ m, c: m.color ? m.color.clone() : null, e: m.emissive ? m.emissive.clone() : null, ei: m.emissiveIntensity }));
  for (const L of D.lights) { if (L.m.color) L.m.color.setRGB(0.05, 0.05, 0.055); if (L.m.emissive) L.m.emissive.setRGB(0, 0, 0); if (L.m.emissiveIntensity !== undefined) L.m.emissiveIntensity = 0; }
  v.lightsBroken = true; if (v.beam) v.beam.visible = false;
}
export function holeCount(v) { return v._dm ? v._dm.total : 0; }
// tüm hasar görsellerini geri al
export function clearDamage(v) {
  const D = v._dm; if (!D) return;
  for (const g of D.groups.values()) { g.par.remove(g.im); g.im.dispose(); }
  if (D.geos) for (const e of D.geos) if (e.own) { e.mesh.geometry = e.orig; e.own.dispose(); }
  if (D.lights) for (const L of D.lights) { if (L.c) L.m.color.copy(L.c); if (L.e) L.m.emissive.copy(L.e); if (L.ei !== undefined) L.m.emissiveIntensity = L.ei; }
  v.lightsBroken = false; v._dm = null;
}
