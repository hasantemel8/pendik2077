// Gerçekçi ağaçlar: dallanan gövde + alfa dokulu yaprak kartı kümeleri (instanced).
// Türler: çınar (geniş kubbe taç, alacalı açık gövde), servi (dar sütun), fıstık çamı (çıplak gövde, şemsiye taç).
// Yaprak kartlarının normalleri taç merkezinden dışa bakar → küre gibi yumuşak ışık; köşe renkleri içte/altta koyu (sahte AO).
// Rüzgâr: yaprak ve ince dallar örnek konumuna göre faz kaydırmalı salınır (gölge geçişi de aynı yamayı kullanır).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------- dokular ----------
function leafTex(kind) {
  const r = rng(kind === 'cinar' ? 11 : kind === 'servi' ? 23 : 37);
  return canvasTex(256, 256, (g, W) => {
    g.clearRect(0, 0, W, W);
    const C = W / 2;
    const inDisc = () => { for (;;) { const x = r() * 2 - 1, y = r() * 2 - 1, d = x * x + y * y; if (d < 1 && r() > d * 0.55) return [C + x * C * 0.92, C + y * C * 0.92, d]; } };
    if (kind === 'cinar') {
      // geniş, beş loblu yapraklar (yakından bakınca loblu, uzaktan düzensiz kenarlı küme)
      for (let i = 0; i < 230; i++) {
        const [x, y, d] = inDisc(), s = 9 + r() * 9, a = r() * 6.28;
        const l = 22 + r() * 22 - d * 8, hue = 78 + r() * 34;
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = `hsl(${hue},${38 + r() * 22}%,${l}%)`;
        g.beginPath();
        for (let k = 0; k < 5; k++) { const aa = -1.2 + k * 0.6; g.ellipse(Math.sin(aa) * s * 0.45, -Math.cos(aa) * s * 0.45, s * 0.42, s * 0.24, aa, 0, 6.28); }
        g.fill();
        g.strokeStyle = `hsla(${hue},30%,${l + 14}%,0.5)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, s * 0.3); g.lineTo(0, -s * 0.6); g.stroke();
        g.restore();
      }
    } else if (kind === 'servi') {
      // sık, pul gibi koyu yeşil yapraklar
      for (let i = 0; i < 1300; i++) {
        const [x, y, d] = inDisc(), s = 3 + r() * 4;
        g.fillStyle = `hsl(${105 + r() * 25},${30 + r() * 18}%,${12 + r() * 16 - d * 4}%)`;
        g.beginPath(); g.ellipse(x, y, s, s * 0.55, r() * 6.28, 0, 6.28); g.fill();
      }
    } else {
      // fıstık çamı: iğne demetleri (merkezden ışınsal)
      for (let i = 0; i < 70; i++) {
        const [x, y, d] = inDisc(), n = 26 + (r() * 14 | 0), L = 16 + r() * 14;
        const hue = 95 + r() * 20, l = 20 + r() * 18 - d * 6;
        for (let k = 0; k < n; k++) {
          const a = r() * 6.28, ll = L * (0.6 + r() * 0.5);
          g.strokeStyle = `hsl(${hue},${35 + r() * 20}%,${l + r() * 8}%)`; g.lineWidth = 1.3;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * ll, y + Math.sin(a) * ll); g.stroke();
        }
      }
    }
  });
}
function barkTex(kind) {
  const r = rng(kind === 'cinar' ? 5 : kind === 'servi' ? 7 : 9);
  const t = canvasTex(128, 256, (g, w, h) => {
    if (kind === 'cinar') {
      // çınar: kabuk dökülmüş alacalı yamalar (gri-yeşil-krem)
      g.fillStyle = '#6e6a58'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 110; i++) {
        const c = ['#8a8670', '#9c977e', '#5f5c4b', '#7d7a63', '#a8a387', '#6a6f55'][r() * 6 | 0];
        g.globalAlpha = 0.55 + r() * 0.35; g.fillStyle = c; g.beginPath(); g.ellipse(r() * w, r() * h, 5 + r() * 12, 8 + r() * 20, r() * 3, 0, 6.28); g.fill(); g.globalAlpha = 1;
      }
    } else {
      g.fillStyle = kind === 'servi' ? '#4a3a2c' : '#6b4630'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {   // dikey çatlaklar / kalın kabuk plakaları
        g.fillStyle = r() < 0.5 ? 'rgba(20,12,8,0.45)' : (kind === 'servi' ? 'rgba(120,96,74,0.35)' : 'rgba(160,96,60,0.35)');
        const x = r() * w, y = r() * h; g.fillRect(x, y, 1 + r() * 3, 6 + r() * 26);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- geometri ----------
const UP = new THREE.Vector3(0, 1, 0);
function limb(out, p0, p1, r0, r1, sides = 7) {
  const d = new THREE.Vector3().subVectors(p1, p0), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true).translate(0, len / 2, 0);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len * 0.5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); g.translate(p0.x, p0.y, p0.z);
  // gövde için köşe rengi: rüzgâr ağırlığı (aColor.r kullanılmaz; ağırlık 'sway' özniteliğinde)
  const sw = new Float32Array(g.attributes.position.count); for (let i = 0; i < sw.length; i++) sw[i] = Math.max(0, g.attributes.position.getY(i) - 3) * 0.02;
  g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
  out.push(g);
}
// kart kümesi: 3 kesişen kare, merkezden dışa normaller, iç/alt koyu
function clump(out, c, size, cc, crownH, r, flat = 0) {
  const pos = [], nor = [], uv = [], col = [], sw = [];
  const out0 = new THREE.Vector3().subVectors(c, cc); out0.y *= 0.8; const od = out0.length(); out0.normalize();
  const nrm = out0.clone().lerp(UP, 0.35).normalize();
  const hk = Math.min(1, Math.max(0, (c.y - (cc.y - crownH / 2)) / crownH));
  const shade = 0.42 + 0.4 * hk + 0.28 * Math.min(1, od / (crownH * 0.6));
  const tint = 0.92 + r() * 0.16;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 3; k++) {
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); if (flat) e.x = (r() - 0.5) * 0.8 * flat + (k === 0 ? Math.PI / 2 : 0);
    q.setFromEuler(e);
    const s = size * (0.85 + r() * 0.3);
    const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * s / 2, b * s / 2, 0).applyQuaternion(q).add(c));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(v[i].x, v[i].y, v[i].z); nor.push(nrm.x, nrm.y, nrm.z);
      uv.push(i === 0 || i === 3 ? 0 : 1, i < 2 ? 0 : 1);
      const vs = shade * (0.9 + (v[i].y - c.y) / s * 0.15);
      col.push(vs * tint, vs, vs * (0.95 + r() * 0.05));
      sw.push(Math.max(0, v[i].y - 2.5) * 0.04 + 0.05);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('sway', new THREE.Float32BufferAttribute(sw, 1));
  out.push(g);
}

function buildCinar(seed, lite = false) {
  const r = rng(seed), B = [], L = [];
  const H0 = 3.2 + r() * 1.0, base = new THREE.Vector3(0, 0, 0), top = new THREE.Vector3((r() - 0.5) * 0.4, H0, (r() - 0.5) * 0.4);
  limb(B, base, top, 0.42, 0.32, lite ? 5 : 9);
  const cc = new THREE.Vector3(0, H0 + 3.6, 0), crownH = 6.2;
  const ends = [];
  const grow = (p, dir, len, rad, depth) => {
    const e = p.clone().addScaledVector(dir, len);
    limb(B, p, e, rad, rad * 0.68, lite ? 4 : depth > 1 ? 7 : 5);
    if (depth === 0) { ends.push(e); return; }
    const n = depth === 2 ? 3 : 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r() * 1.2, sp = depth === 2 ? 0.75 : 0.6;
      const nd = dir.clone().add(new THREE.Vector3(Math.cos(a) * sp, 0.35 + r() * 0.35, Math.sin(a) * sp)).normalize();
      grow(e, nd, len * (0.62 + r() * 0.18), rad * 0.62, depth - 1);
    }
    if (depth === 1) ends.push(e.clone().addScaledVector(dir, len * 0.3));
  };
  const nm = 3 + (r() < 0.5 ? 1 : 0);
  for (let i = 0; i < nm; i++) {
    const a = (i / nm) * 6.28 + r() * 0.8;
    grow(top, new THREE.Vector3(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55).normalize(), (2.4 + r() * 0.6) * (lite ? 1.5 : 1), 0.27, lite ? 1 : 2);
  }
  // uçlara ve aralara kümeler; taç elipsoidine bastırılır
  for (const e of ends) for (let k = 0; k < (lite ? 1 : 2); k++) {
    const c = e.clone().add(new THREE.Vector3((r() - 0.5) * 1.6, (r() - 0.3) * 1.2, (r() - 0.5) * 1.6));
    const rel = c.clone().sub(cc); const k2 = (rel.x * rel.x + rel.z * rel.z) / (5.2 * 5.2) + (rel.y * rel.y) / (3.6 * 3.6); if (k2 > 1) rel.multiplyScalar(1 / Math.sqrt(k2)), c.copy(cc).add(rel);
    clump(L, c, (2.3 + r() * 0.9) * (lite ? 1.85 : 1), cc, crownH, r);
  }
  // iç dolgu (alttan bakınca boşluk kalmasın)
  for (let k = 0; k < (lite ? 6 : 10); k++) { const a = r() * 6.28, rr = r() * 3.2; clump(L, new THREE.Vector3(Math.cos(a) * rr, cc.y - 0.6 + r() * 2.2, Math.sin(a) * rr), 2.4, cc, crownH, r); }
  return { bark: mergeGeometries(B), leaf: mergeGeometries(L), h: cc.y + 3.6 };
}
function buildServi(seed) {
  const r = rng(seed), B = [], L = [];
  const H = 9 + r() * 2.5;
  limb(B, new THREE.Vector3(), new THREE.Vector3(0, H * 0.75, 0), 0.22, 0.08, 7);
  const cc = new THREE.Vector3(0, H * 0.55, 0);
  for (let y = 1.0; y < H; y += 0.42) {
    const t = y / H, rad = 1.25 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.92) * (1 - t * 0.35) + 0.15;   // iğ (mil) biçimi
    const n = 2 + (rad > 0.8 ? 1 : 0);
    for (let k = 0; k < n; k++) { const a = r() * 6.28, rr = rad * (0.35 + r() * 0.45); clump(L, new THREE.Vector3(Math.cos(a) * rr, y + r() * 0.3, Math.sin(a) * rr), 0.95 + rad * 0.75, cc, H, r); }
  }
  return { bark: mergeGeometries(B), leaf: mergeGeometries(L), h: H };
}
function buildFistik(seed, lite = false) {
  const r = rng(seed), B = [], L = [];
  const H = 7.2 + r() * 1.6, lean = new THREE.Vector3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9);
  const mid = new THREE.Vector3(lean.x * 0.4, H * 0.55, lean.z * 0.4), top = new THREE.Vector3(lean.x, H, lean.z);
  limb(B, new THREE.Vector3(), mid, 0.36, 0.28, lite ? 5 : 8); limb(B, mid, top, 0.28, 0.2, lite ? 5 : 8);
  const cc = new THREE.Vector3(top.x, H + 0.9, top.z);
  const nb = 5 + (r() * 2 | 0);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.28 + r() * 0.6, l = 2.6 + r() * 1.4;
    const p0 = top.clone().add(new THREE.Vector3(0, -0.6 - r() * 0.8, 0));
    const e = p0.clone().add(new THREE.Vector3(Math.cos(a) * l, 1.0 + r() * 0.6, Math.sin(a) * l));
    limb(B, p0, e, 0.17, 0.08, lite ? 3 : 5);
    for (let k = 0; k < (lite ? 2 : 4); k++) clump(L, e.clone().add(new THREE.Vector3((r() - 0.5) * 2.0, (r() - 0.2) * 0.7, (r() - 0.5) * 2.0)), 2.1 + r() * 0.7, cc, 2.4, r, 1);
  }
  for (let k = 0; k < (lite ? 4 : 12); k++) { const a = r() * 6.28, rr = r() * 4.2; clump(L, new THREE.Vector3(top.x + Math.cos(a) * rr, H + 0.6 + r() * 1.0 - rr * 0.08, top.z + Math.sin(a) * rr), 2.3, cc, 2.4, r, 1); }
  return { bark: mergeGeometries(B), leaf: mergeGeometries(L), h: H + 2 };
}

// karaçam: düz gövde, aşağıdan yukarı daralan dal katları (orman için, hafif)
function buildKaracam(seed) {
  const r = rng(seed), B = [], L = [];
  const H = 10 + r() * 2;
  limb(B, new THREE.Vector3(), new THREE.Vector3(0, H * 0.85, 0), 0.26, 0.07, 5);
  const cc = new THREE.Vector3(0, H * 0.6, 0);
  for (let y = 3.2; y < H; y += 1.25) {
    const t = (y - 3.2) / (H - 3.2), rad = 2.4 * (1 - t) + 0.35, n = rad > 1.4 ? 3 : 2;
    for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + r() * 1.5; clump(L, new THREE.Vector3(Math.cos(a) * rad * 0.6, y + r() * 0.4, Math.sin(a) * rad * 0.6), 1.5 + rad * 0.8, cc, H, r, 1); }
  }
  return { bark: mergeGeometries(B), leaf: mergeGeometries(L), h: H };
}

// ---------- malzemeler (paylaşılan) ----------
let KIT = null, K_LITE = null;
function patchWind(m, U, leaf = false) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = 'uniform float uTime;\nattribute float sway;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float ph = ip.x * 0.21 + ip.z * 0.17;
      transformed.x += (sin(uTime * 1.35 + ph + position.y * 0.35) * 0.6 + sin(uTime * 3.1 + ph * 2.0 + position.x) * 0.25) * sway;
      transformed.z += cos(uTime * 1.1 + ph * 1.3 + position.y * 0.3) * 0.45 * sway;`);
    // yaprak kartları: arka yüzde normal ters çevrilmesin (taç küresinden dışa bakan normal korunur → benek yok)
    if (leaf && sh.fragmentShader.includes('#include <normal_fragment_begin>')) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
  };
  m.customProgramCacheKey = () => (leaf ? 'treewindL' : 'treewind');
}
function kit(U) {
  if (KIT) return KIT;
  const leafMat = {}, leafDepth = {}, barkMat = {};
  for (const k of ['cinar', 'servi', 'fistik']) {
    const map = leafTex(k);
    leafMat[k] = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0 });
    patchWind(leafMat[k], U, true);
    leafDepth[k] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide }); patchWind(leafDepth[k], U);
    barkMat[k] = new THREE.MeshStandardMaterial({ map: barkTex(k), roughness: 0.95 }); patchWind(barkMat[k], U);
  }
  const SP = {
    cinar: [buildCinar(101), buildCinar(202), buildCinar(303)],
    servi: [buildServi(404), buildServi(505)],
    fistik: [buildFistik(606), buildFistik(707)],
  };
  // uzak orman (tepeler): hafif sürümler — malzeme anahtarı: meşe→cinar dokusu, fıstık→fistik, karaçam→fistik
  K_LITE = { mese: [buildCinar(808, true), buildCinar(909, true)], fistik: [buildFistik(111, true)], karacam: [buildKaracam(222), buildKaracam(333)] };
  KIT = { leafMat, leafDepth, barkMat, SP };
  return KIT;
}

// list: [[x, y, z, s, kind?], ...]  kind: 'cinar' | 'servi' | 'fistik' (boşsa karışık)
// rnd: tohumlu rastgele (0..1). Döner: eklenen InstancedMesh'ler.
export function plantTrees(root, list, U, rnd = Math.random, mix = { cinar: 0.55, servi: 0.2, fistik: 0.25 }) {
  const K = kit(U), buckets = {};
  for (const t of list) {
    let kind = t[4];
    if (!kind) { const q = rnd(); kind = q < mix.cinar ? 'cinar' : q < mix.cinar + mix.servi ? 'servi' : 'fistik'; }
    const vi = (rnd() * K.SP[kind].length) | 0, key = kind + vi;
    (buckets[key] = buckets[key] || { kind, v: K.SP[kind][vi], items: [] }).items.push([t[0], t[1], t[2], t[3], rnd() * 6.283, rnd()]);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = new THREE.Color(), out = [];
  for (const { kind, v, items } of Object.values(buckets)) {
    const bm = new THREE.InstancedMesh(v.bark, K.barkMat[kind], items.length), lm = new THREE.InstancedMesh(v.leaf, K.leafMat[kind], items.length);
    items.forEach(([x, y, z, s, ry, cr], i) => {
      M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(s, s * (0.92 + cr * 0.16), s));
      bm.setMatrixAt(i, M); lm.setMatrixAt(i, M);
      // tür içi renk farkı: biraz sarımsı / mavimsi yeşiller
      c.setRGB(0.9 + cr * 0.2, 0.95 + cr * 0.1, 0.85 + (1 - cr) * 0.2); lm.setColorAt(i, c);
    });
    bm.castShadow = lm.castShadow = true; bm.receiveShadow = lm.receiveShadow = true;
    lm.customDepthMaterial = K.leafDepth[kind];
    bm.computeBoundingSphere(); lm.computeBoundingSphere();
    root.add(bm, lm); out.push(bm, lm);
  }
  return out;
}
export function treeHeight(kind) { return kind === 'servi' ? 10 : kind === 'fistik' ? 9 : 10; }

// tepeler: hafif ağaç geometrisi + malzemeleri (InstancedMesh'i çağıran kurar)
const LITE_MAT = { mese: 'cinar', fistik: 'fistik', karacam: 'fistik' };
export function liteTree(kind, U, variant = 0) {
  const K = kit(U), L = K_LITE[kind], v = L[Math.abs(variant | 0) % L.length], m = LITE_MAT[kind];
  return { bark: v.bark, leaf: v.leaf, barkMat: K.barkMat[kind === 'karacam' ? 'servi' : m], leafMat: K.leafMat[m], leafDepth: K.leafDepth[m], n: L.length };
}
