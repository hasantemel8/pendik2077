// Kuzeydeki tepeler (Aydos ormanı / Kurtköy sırtları): yükseklik alanı, ormanlık arazi, şehre bağlanan virajlı yollar,
// TEPE HAVAALANI (asfalt pist 09/27) + ÇAYIR PİSTİ (çim pist 18/36), tepe dükkânları ve etkileşimli yerler.
// G.terrain = { h(x,z), inHills(x,z) } — tepelerin dışında h = 0. Birimler metre, +X doğu, +Z güney (kuzey -Z).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { humanModel } from './assets.js';
import { seatHuman } from './interior.js';
import { SEA, U } from './world.js';
import { liteTree } from './trees.js';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash(i, j) { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967295; }
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), su), lerp(hash(i, j + 1), hash(i + 1, j + 1), su), sv) * 2 - 1;
}
function fbm(x, z, o = 4) { let a = 0.5, f = 1, s = 0; for (let k = 0; k < o; k++) { s += a * vnoise(x * f + k * 17.3, z * f - k * 9.1); f *= 2.03; a *= 0.5; } return s; }
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- ızgara (fizik ve görsel aynı üçgenleri kullanır) ----
const GX0 = -1404, GX1 = 1404, GZ0 = -1500, GZ1 = -420, C = 6;
const NXV = (GX1 - GX0) / C + 1, NZV = (GZ1 - GZ0) / C + 1;
// tepe kümeleri [x, z, yükseklik, yarıçap]
const BUMPS = [[-420, -950, 96, 230], [-720, -800, 60, 210], [60, -830, 62, 170], [520, -890, 40, 300], [800, -1080, 80, 290], [-130, -600, 22, 110],
  [330, -570, 18, 120], [-100, -1130, 80, 280], [380, -1150, 70, 240], [-980, -1000, 90, 260], [1050, -800, 80, 250], [-560, -620, 26, 140]];
function raw(x, z) {
  const n = -z, ramp = sst(428, 640, n);
  if (ramp <= 0) return 0;
  let b = 10;
  for (const [bx, bz, bh, br] of BUMPS) { const dx = x - bx, dz = z - bz; b += bh * Math.exp(-(dx * dx + dz * dz) / (br * br)); }
  const nl = fbm(x * 0.0045, z * 0.0045, 4), nm = fbm(x * 0.018 + 5, z * 0.018 - 3, 3), rd = 1 - Math.abs(fbm(x * 0.008 - 7, z * 0.008 + 2, 3));
  let h = b + nl * 28 + nm * 5 + rd * rd * 18 * sst(600, 900, n);
  const vx = -30 + (n - 450) * 0.22 + 45 * Math.sin(n / 130), dv = x - vx;          // Aydos deresi vadisi
  h -= 24 * Math.exp(-(dv * dv) / 4225) * sst(480, 700, n);
  h += sst(1220, 1460, n) * 150 + sst(1080, 1380, Math.abs(x)) * 140;              // dış sırtlar (harita kenarı)
  return Math.max(0, h * ramp);
}

export function buildHills(G, scene) {
  const W = G.world, rnd = mulberry(4242);
  const root = new THREE.Group(); root.name = 'hills'; scene.add(root);
  const H = new Float32Array(NXV * NZV), padW = new Float32Array(NXV * NZV), roadW = new Float32Array(NXV * NZV), padKind = new Uint8Array(NXV * NZV);
  for (let j = 0; j < NZV; j++) for (let i = 0; i < NXV; i++) H[j * NXV + i] = raw(GX0 + i * C, GZ0 + j * C);
  function hAt(x, z) {
    if (x <= GX0 || x >= GX1 || z <= GZ0 || z >= GZ1) return 0;
    const fx = (x - GX0) / C, fz = (z - GZ0) / C, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * NXV + i;
    const h00 = H[k], h10 = H[k + 1], h01 = H[k + NXV], h11 = H[k + NXV + 1];
    return u + v <= 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }
  const vidx = (x, z) => { const i = Math.round((x - GX0) / C), j = Math.round((z - GZ0) / C); return i < 0 || j < 0 || i >= NXV || j >= NZV ? -1 : j * NXV + i; };
  // düzlük (pist, dükkân) — dikdörtgen veya daire; içi tam düz, dışı yumuşak geçiş
  const pads = [];
  function avgRaw(x0, x1, z0, z1) { let s = 0, n = 0; for (let x = x0; x <= x1; x += 12) for (let z = z0; z <= z1; z += 12) { s += hAt(x, z); n++; } return s / n; }
  function stampPad(p) {
    const fall = p.fall || 40, R = (p.r || 0) + fall;
    const bx0 = (p.r != null ? p.x - R : p.x0 - fall), bx1 = (p.r != null ? p.x + R : p.x1 + fall), bz0 = (p.r != null ? p.z - R : p.z0 - fall), bz1 = (p.r != null ? p.z + R : p.z1 + fall);
    for (let j = Math.max(0, Math.floor((bz0 - GZ0) / C)); j <= Math.min(NZV - 1, Math.ceil((bz1 - GZ0) / C)); j++)
      for (let i = Math.max(0, Math.floor((bx0 - GX0) / C)); i <= Math.min(NXV - 1, Math.ceil((bx1 - GX0) / C)); i++) {
        const x = GX0 + i * C, z = GZ0 + j * C;
        const d = p.r != null ? Math.hypot(x - p.x, z - p.z) - p.r : Math.hypot(Math.max(p.x0 - x, 0, x - p.x1), Math.max(p.z0 - z, 0, z - p.z1));
        const w = d <= C ? 1 : 1 - sst(C, fall, d), k = j * NXV + i;
        if (w > padW[k]) { H[k] = lerp(H[k], p.h, w); padW[k] = w; if (w > 0.9) padKind[k] = p.kind || 1; }
      }
    pads.push(p);
  }

  /* ================= YOLLAR (önce yatay güzergâh) ================= */
  const cityNode = (x, z) => W.nodes.filter((n) => n.i >= 0).reduce((b, n) => (!b || Math.hypot(n.x - x, n.z - z) < Math.hypot(b.x - x, b.z - z) ? n : b), null);
  const ROADS = [
    { id: 'A', name: 'AYDOS YOLU', w: 9, kind: 0, start: cityNode(-240, -360), pts: [[-240, -360], [-240, -440], [-236, -500], [-205, -545], [-170, -575], [-175, -620], [-230, -660], [-300, -700], [-360, -735], [-330, -785], [-262, -812], [-280, -858], [-345, -880], [-398, -900], [-470, -895], [-505, -925], [-470, -960], [-436, -948]] },
    { id: 'B', name: 'KURTKÖY YOLU', w: 9, kind: 0, start: cityNode(240, -360), pts: [[240, -360], [240, -440], [250, -500], [290, -545], [340, -575], [372, -628], [360, -690], [400, -742], [450, -790], [486, -822], [500, -842]] },
    { id: 'C', name: 'SIRT YOLU', w: 8, kind: 0, from: ['A', -230, -660], to: ['B', 360, -690], pts: [[-150, -705], [-60, -748], [10, -790], [70, -808], [150, -802], [240, -778], [318, -742]] },
    { id: 'D', name: 'ÇAYIR YOLU', w: 6, kind: 1, from: ['A', -236, -500], pts: [[-320, -492], [-410, -500], [-470, -516], [-506, -530]] },
  ];
  const RB = {};
  for (const r of ROADS) {
    if (r.from) { const A = RB[r.from[0]], n = nearestNode(A, r.from[1], r.from[2]); r.pts.unshift([n.x, n.z]); r.fromNode = n; }
    if (r.to) { const B = RB[r.to[0]], n = nearestNode(B, r.to[1], r.to[2]); r.pts.push([n.x, n.z]); r.toNode = n; }
    const curve = new THREE.CatmullRomCurve3(r.pts.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal');
    const L = curve.getLength(), N = Math.max(8, Math.round(L / 3));
    r.S = curve.getSpacedPoints(N).map((p) => ({ x: p.x, z: p.z }));
    r.len = L;
    for (let i = 0; i < r.S.length; i++) { const a = r.S[Math.max(0, i - 1)], b = r.S[Math.min(r.S.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; r.S[i].tx = (b.x - a.x) / l; r.S[i].tz = (b.z - a.z) / l; }
    r.nodeIdx = []; for (let i = 0; i < r.S.length; i += 5) r.nodeIdx.push(i); if (r.nodeIdx[r.nodeIdx.length - 1] !== r.S.length - 1) r.nodeIdx.push(r.S.length - 1);
    RB[r.id] = r;
  }
  function nearestNode(r, x, z) { let b = null, bd = 1e9; for (const i of r.nodeIdx) { const s = r.S[i], d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = { x: s.x, z: s.z, road: r, i }; } } return b; }
  function nearestSample(r, x, z) { let b = 0, bd = 1e9; for (let i = 0; i < r.S.length; i++) { const s = r.S[i], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
  // yol kenarına yer: yaklaşık nokta, taraf (+1: yolun sağ normali), uzaklık
  function beside(rid, x, z, side, off) {
    const r = RB[rid], i = nearestSample(r, x, z), s = r.S[i], nx = -s.tz, nz = s.tx;
    const px = s.x + nx * side * off, pz = s.z + nz * side * off;
    return { x: px, z: pz, ry: Math.atan2(s.x - px, s.z - pz), road: r, i };
  }
  const downSide = (rid, x, z, off) => { const a = beside(rid, x, z, 1, off), b = beside(rid, x, z, -1, off); return raw(a.x, a.z) < raw(b.x, b.z) ? 1 : -1; };

  /* ================= YERLER (düzlükleri önce damgala) ================= */
  const RWY = { x0: 120, x1: 880, z: -875, w: 30, name: 'TEPE HAVAALANI' };
  RWY.h = Math.round(avgRaw(RWY.x0, RWY.x1, RWY.z - 20, RWY.z + 40));
  stampPad({ x0: 100, x1: 896, z0: RWY.z - 24, z1: RWY.z + 22, h: RWY.h, fall: 55, kind: 2 });
  stampPad({ x0: 420, x1: 660, z0: RWY.z + 15, z1: RWY.z + 64, h: RWY.h, fall: 45, kind: 3 });
  const GRS = { x0: -840, x1: -500, z: -538, w: 26, name: 'ÇAYIR PİSTİ' };   // çim pist 09/27, vadi tabanında
  GRS.h = Math.round(avgRaw(GRS.x0, GRS.x1, GRS.z - 14, GRS.z + 14) + 2);
  stampPad({ x0: GRS.x0 - 10, x1: GRS.x1 + 10, z0: GRS.z - 44, z1: GRS.z + 16, h: GRS.h, fall: 45, kind: 4 });

  const PL = {};   // yer adı -> { x, z, ry, y }
  const site = (key, p, r, fall = 22) => { p.r0 = r; p.fall = fall; PL[key] = p; return p; };   // düzlük, yol profili hesaplandıktan sonra (yol seviyesinde) damgalanır
  site('rental', beside('A', -240, -462, 1, 20), 15);
  site('gozleme', beside('A', -205, -545, 1, 13), 9);
  site('picnic', beside('A', -172, -600, 1, 24), 20);
  site('para', beside('A', -300, -800, downSide('A', -300, -800, 16), 16), 10);
  site('tea', beside('A', -345, -880, beside('A', -345, -880, 1, 17).z > beside('A', -345, -880, -1, 17).z ? 1 : -1, 17), 16);   // şehre (güneye) bakan taraf
  { const r = RB.A, s = r.S[r.S.length - 1]; site('mast', { x: s.x + s.tx * 16, z: s.z + s.tz * 16, ry: Math.atan2(-s.tx, -s.tz), road: r, i: r.S.length - 1 }, 13); }
  site('honey', beside('B', 340, -575, -1, 11), 8);
  site('junk', beside('B', 372, -630, 1, 17), 13);
  site('fire', beside('C', 70, -808, -1, 16), 11);
  site('ruins', { x: 790, z: -1068, ry: 0 }, 18, 30);
  site('sheep', { x: 140, z: -662, ry: 0 }, 0);
  site('shed', { x: -640, z: GRS.z - 32, ry: 0 }, 0);

  /* ================= yol yükseklik profilleri ve oyma ================= */
  // yol boyu yükseklik: araziyi yumuşat, eğimi en fazla %17 ile sınırla (yarma/dolgu), uçları bağlantılara sabitle
  const smooth = (P, w, passes) => { for (let pass = 0; pass < passes; pass++) { const Q = P.slice(); for (let i = 0; i < P.length; i++) { let s = 0, n = 0; for (let k = -w; k <= w; k++) { s += P[clamp(i + k, 0, P.length - 1)]; n++; } Q[i] = s / n; } P = Q; } return P; };
  const PIN1 = { B: RWY.h, D: GRS.h };
  for (const r of ROADS) {
    let P = smooth(r.S.map((s) => (s.z > -430 ? 0 : hAt(s.x, s.z))), 8, 3);
    const n = P.length, m = (r.id === 'A' ? 0.2 : 0.18) * (r.len / (n - 1));
    const p0 = r.start ? 0 : r.fromNode ? r.fromNode.road.P[r.fromNode.i] : null, p1 = r.toNode ? r.toNode.road.P[r.toNode.i] : PIN1[r.id] ?? null;
    const fwd = () => { for (let i = 1; i < n; i++) P[i] = clamp(P[i], P[i - 1] - m, P[i - 1] + m); };
    const bwd = () => { for (let i = n - 2; i >= 0; i--) P[i] = clamp(P[i], P[i + 1] - m, P[i + 1] + m); };
    if (p0 != null) P[0] = p0; fwd(); if (p1 != null) P[n - 1] = p1; bwd(); if (p0 != null) P[0] = p0; fwd();
    for (let i = 0; i < n; i++) if (r.S[i].z > -430) P[i] = 0;
    P = smooth(P, 3, 2); if (p0 != null) P[0] = p0; if (p1 != null) P[n - 1] = p1;
    r.P = P;
  }
  // dükkân/yer düzlükleri: yola bağlı olanlar yol seviyesinde
  for (const p of Object.values(PL)) { p.h = p.road ? p.road.P[p.i] : raw(p.x, p.z); if (p.r0) stampPad({ x: p.x, z: p.z, r: p.r0, h: p.h, fall: p.fall }); }
  const roadOf = new Int8Array(NXV * NZV).fill(-1), Hpre = H.slice(), roadD = new Float32Array(NXV * NZV).fill(1e9);
  ROADS.forEach((r, ri) => {
    const flat = r.w / 2 + 6.5, fall = 16, R = flat + fall;
    for (let si = 0; si < r.S.length; si++) {
      const s = r.S[si], y = r.P[si];
      for (let j = Math.max(0, Math.floor((s.z - R - GZ0) / C)); j <= Math.min(NZV - 1, Math.ceil((s.z + R - GZ0) / C)); j++)
        for (let i = Math.max(0, Math.floor((s.x - R - GX0) / C)); i <= Math.min(NXV - 1, Math.ceil((s.x + R - GX0) / C)); i++) {
          const k = j * NXV + i, d = Math.hypot(GX0 + i * C - s.x, GZ0 + j * C - s.z);
          const w = d <= flat ? 1 : 1 - sst(flat, R, d);
          if (w > roadW[k] + 1e-4 || (w >= roadW[k] - 1e-4 && d < roadD[k])) { roadW[k] = w; roadD[k] = d; H[k] = Hpre[k] * (1 - w) + y * w; roadOf[k] = ri; }
        }
    }
  });
  // oyma sonrası: yol üstü köşeler bir önceki örneğin değerine göre yazıldı; ikinci geçiş ham değeri bozmasın diye kabul edilir

  /* ================= ARAZİ MESH'İ ================= */
  const slopeAt = (i, j) => { const k = j * NXV + i, a = H[k - (i > 0 ? 1 : 0)], b = H[k + (i < NXV - 1 ? 1 : 0)], c = H[k - (j > 0 ? NXV : 0)], d = H[k + (j < NZV - 1 ? NXV : 0)]; return Math.hypot(b - a, d - c) / (2 * C); };
  const forestD = (x, z) => sst(-0.12, 0.28, fbm(x * 0.006 + 11, z * 0.006 - 4, 3)) * (0.35 + 0.65 * sst(500, 760, -z));
  {
    const pos = new Float32Array(NXV * NZV * 3), col = new Float32Array(NXV * NZV * 3), uv = new Float32Array(NXV * NZV * 2);
    const c = new THREE.Color(), t = new THREE.Color();
    const GRASS = new THREE.Color('#4d6a2c'), DRY = new THREE.Color('#8f8550'), FOREST = new THREE.Color('#33421f'), ROCK = new THREE.Color('#857b6c'), SOIL = new THREE.Color('#7a6247'),
      MOW = new THREE.Color('#68873a'), MOW2 = new THREE.Color('#5a7832'), CITY = new THREE.Color('#77736b'), GRAVEL = new THREE.Color('#8a857a');
    for (let j = 0; j < NZV; j++) for (let i = 0; i < NXV; i++) {
      const k = j * NXV + i, x = GX0 + i * C, z = GZ0 + j * C, h = H[k];
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
      const sl = slopeAt(i, j), n1 = fbm(x * 0.02, z * 0.02, 3), n2 = fbm(x * 0.07 + 3, z * 0.07, 2);
      c.copy(GRASS).lerp(DRY, clamp(0.35 + n1 * 0.9 + (h - 60) * 0.004, 0, 1));
      c.lerp(FOREST, clamp(forestD(x, z) * 1.25, 0, 0.9));
      c.lerp(ROCK, sst(0.45, 0.85, sl + n2 * 0.12));
      if (roadW[k] > 0.05) c.lerp(SOIL, clamp(roadW[k] * 0.8, 0, 0.75));
      const pk = padKind[k];
      if (pk === 4) c.copy(Math.abs(z - GRS.z) > GRS.w / 2 ? MOW2.clone().lerp(DRY, 0.3) : Math.floor(x / 9) % 2 ? MOW : MOW2);
      else if (pk === 2 || pk === 3) c.copy(MOW).lerp(DRY, 0.25 + n2 * 0.2);
      else if (pk === 1) c.lerp(GRAVEL, 0.55);
      else if (padW[k] > 0.3) c.lerp(SOIL, 0.25 * padW[k]);
      c.multiplyScalar(0.92 + n2 * 0.12);
      c.lerp(CITY, 1 - sst(-424, -470, z));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    const idx = new Uint32Array((NXV - 1) * (NZV - 1) * 6); let n = 0;
    for (let j = 0; j < NZV - 1; j++) for (let i = 0; i < NXV - 1; i++) { const a = j * NXV + i, b = a + 1, cc = a + NXV, d = cc + 1; idx[n++] = a; idx[n++] = cc; idx[n++] = b; idx[n++] = b; idx[n++] = cc; idx[n++] = d; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    // ekran dışı kırpma için 6×4 parçaya böl (konum/normal/renk ortak, yalnız indeks ayrı)
    const chunks = [], CI = (NXV - 1) / 6, CJ = (NZV - 1) / 4;
    for (let cj = 0; cj < 4; cj++) for (let ci = 0; ci < 6; ci++) {
      const ix = []; let hmin = 1e9, hmax = -1e9;
      for (let j = cj * CJ; j < (cj + 1) * CJ; j++) for (let i = ci * CI; i < (ci + 1) * CI; i++) { const a = j * NXV + i, b = a + 1, cc = a + NXV, d = cc + 1; ix.push(a, cc, b, b, cc, d); hmin = Math.min(hmin, H[a]); hmax = Math.max(hmax, H[a]); }
      const cg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv']) cg.setAttribute(k, g.attributes[k]); cg.setIndex(ix);
      const cx = GX0 + (ci + 0.5) * CI * C, cz = GZ0 + (cj + 0.5) * CJ * C;
      cg.boundingSphere = new THREE.Sphere(new V3(cx, (hmin + hmax) / 2, cz), Math.hypot(CI * C / 2, CJ * C / 2, (hmax - hmin) / 2 + 2));
      cg.boundingBox = new THREE.Box3(new V3(cx - CI * C / 2, hmin - 1, cz - CJ * C / 2), new V3(cx + CI * C / 2, hmax + 1, cz + CJ * C / 2));
      chunks.push(cg);
    }
    const det = texCanvas(512, 512, (x, w) => {
      x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, w, w);
      for (let k = 0; k < 9000; k++) { const v = 150 + Math.random() * 105 | 0; x.fillStyle = `rgba(${v},${v},${v},${0.25 + Math.random() * 0.4})`; x.fillRect(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      x.lineWidth = 1; for (let k = 0; k < 2600; k++) { const px = Math.random() * w, py = Math.random() * w, v = 120 + Math.random() * 120 | 0; x.strokeStyle = `rgba(${v},${v + 8},${v - 10},0.5)`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 4, py - 3 - Math.random() * 6); x.stroke(); }
      for (let k = 0; k < 160; k++) { const v = 90 + Math.random() * 60 | 0; x.fillStyle = `rgba(${v},${v - 6},${v - 14},0.35)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * w, 2 + Math.random() * 7, 0, 7); x.fill(); }
    });
    det.wrapS = det.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: det, roughness: 0.96, metalness: 0 });
    for (const cg of chunks) { const mesh = new THREE.Mesh(cg, mat); mesh.receiveShadow = true; mesh.name = 'terrain'; root.add(mesh); }
  }

  /* ================= sorgu API ================= */
  const inHills = (x, z) => z < -424 && z > GZ0 && x > GX0 && x < GX1;
  G.terrain = { h: hAt, inHills, raw, roads: RB, runway: RWY, grass: GRS };
  G.floorFns = G.floorFns || [];
  if (!G.floorAt) G.floorAt = (x, z, y) => { let f = hAt(x, z); for (const fn of G.floorFns) { const v = fn(x, z, y); if (v != null && v <= y + 0.45 && v > f) f = v; } return f; };
  const ty = hAt;

  /* ================= yol ağı (trafik / GPS) ================= */
  const ROADW = { };
  for (const r of ROADS) {
    const ids = [];
    for (const si of r.nodeIdx) {
      let id;
      if (si === 0 && r.start) id = r.start.id;
      else if (si === 0 && r.fromNode) id = r.fromNode.road.nodeId[r.fromNode.i];
      else if (si === r.S.length - 1 && r.toNode) id = r.toNode.road.nodeId[r.toNode.i];
      else { const s = r.S[si]; id = W.nodes.length; W.nodes.push({ id, i: -1, j: -1, x: s.x, z: s.z, adj: [], hill: true }); }
      ids.push(id);
    }
    r.nodeId = {}; r.nodeIdx.forEach((si, k) => (r.nodeId[si] = ids[k]));
    for (let k = 1; k < ids.length; k++) {
      const A = W.nodes[ids[k - 1]], B = W.nodes[ids[k]]; if (A === B) continue;
      W.edges.push({ a: A.id, b: B.id, w: r.w, len: Math.hypot(B.x - A.x, B.z - A.z), hill: true, road: r.id }); A.adj.push(B.id); B.adj.push(A.id);
    }
    ROADW[r.id] = r.w;
  }
  // yol örneği hızlı arama (20 m hücre)
  const RH = new Map(), rk = (x, z) => Math.floor(x / 20) * 1000 + Math.floor(z / 20);
  for (const r of ROADS) r.S.forEach((s, i) => { const k = rk(s.x, s.z); if (!RH.has(k)) RH.set(k, []); RH.get(k).push([r, i]); });
  function roadNear(x, z) {
    let best = null, bd = 1e9; const cx = Math.floor(x / 20), cz = Math.floor(z / 20);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [r, i] of RH.get((cx + a) * 1000 + cz + b) || []) { const s = r.S[i], d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = { r, i, d }; } }
    return best;
  }
  { const o = W.onRoad; W.onRoad = (x, z) => o(x, z) || (inHills(x, z) && (() => { const q = roadNear(x, z); return !!q && q.d < q.r.w / 2; })()); }
  { const o = W.streetName; W.streetName = (x, z) => { if (z < -424) { const q = roadNear(x, z); if (q && q.d < q.r.w / 2 + 4) return q.r.name; } return o ? o(x, z) : ''; }; }
  { const o = W.zoneName; W.zoneName = (x, z) => {
    if (!inHills(x, z) || z > -440) return o(x, z);
    if (Math.abs(z - RWY.z) < 70 && x > RWY.x0 - 40 && x < RWY.x1 + 20) return RWY.name;
    if (Math.abs(z - GRS.z) < 55 && x > GRS.x0 - 30 && x < GRS.x1 + 30) return 'ÇAYIR PİSTİ · ULTRALIGHT KULÜBÜ';
    for (const p of PLACES) if (Math.hypot(p.x - x, p.z - z) < (p.zr || 40)) return p.zone;
    return x < -200 ? 'AYDOS ORMANI' : x > 250 ? 'KURTKÖY SIRTLARI' : 'AYDOS DERESİ VADİSİ';
  }; }

  /* ================= yol yüzeyi ================= */
  {
    const tex = [texCanvas(128, 512, (x, w, h) => {
      x.fillStyle = '#3b3c3e'; x.fillRect(0, 0, w, h);
      for (let k = 0; k < 4000; k++) { const v = 40 + Math.random() * 40 | 0; x.fillStyle = `rgba(${v},${v},${v + 2},0.6)`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
      x.fillStyle = 'rgba(40,40,40,0.5)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 10 + Math.random() * 30, 0, 0, 7); x.fill(); }
      x.fillStyle = '#d9d6cc'; x.fillRect(5, 0, 4, h); x.fillRect(w - 9, 0, 4, h);
      x.fillStyle = '#e6e2d6'; x.fillRect(w / 2 - 2, 0, 4, h * 0.45);
    }), texCanvas(128, 512, (x, w, h) => {
      x.fillStyle = '#7d6a52'; x.fillRect(0, 0, w, h);
      for (let k = 0; k < 6000; k++) { const v = 90 + Math.random() * 70 | 0; x.fillStyle = `rgba(${v + 10},${v},${v - 20},0.55)`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      x.fillStyle = 'rgba(70,58,44,0.6)'; x.fillRect(w * 0.22, 0, 14, h); x.fillRect(w * 0.68, 0, 14, h);
      x.fillStyle = 'rgba(90,120,50,0.5)'; for (let k = 0; k < 300; k++) x.fillRect(Math.random() < 0.5 ? Math.random() * 10 : w - Math.random() * 10, Math.random() * h, 2, 3);
      x.fillStyle = 'rgba(90,120,50,0.35)'; for (let k = 0; k < 120; k++) x.fillRect(w * 0.42 + Math.random() * 18, Math.random() * h, 2, 3);
    })];
    for (const t of tex) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    const mats = tex.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const geos = [[], []];
    for (const r of ROADS) {
      const P = [], UV = [], I = []; let dist = 0, n = 0, prev = null;
      for (let i = 0; i < r.S.length; i++) {
        const s = r.S[i]; if (s.z > -368) continue;
        if (prev) dist += Math.hypot(s.x - prev.x, s.z - prev.z); prev = s;
        const nx = -s.tz, nz = s.tx, hw = r.w / 2, y = r.P[i] + 0.07;
        P.push(s.x + nx * hw, Math.max(y, ty(s.x + nx * hw, s.z + nz * hw) + 0.05), s.z + nz * hw, s.x - nx * hw, Math.max(y, ty(s.x - nx * hw, s.z - nz * hw) + 0.05), s.z - nz * hw);
        UV.push(0, dist / 12, 1, dist / 12);
        if (n > 0) { const a = (n - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        n++;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
      geos[r.kind].push(g);
    }
    geos.forEach((gs, k) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), mats[k]); m.receiveShadow = true; root.add(m); });
  }

  /* ================= toplu sabit geometri (tek çizim) ================= */
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new V3(), P3 = new V3(), COL = new THREE.Color();
  function batch() {
    const parts = [], glow = [];
    const put = (geo, color, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, lit = false) => {
      E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M4.compose(P3.set(x, y, z), Q, S3.set(sx, sy, sz));
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(M4); g.deleteAttribute('uv');
      if (Array.isArray(color)) COL.setRGB(color[0], color[1], color[2]); else COL.set(color);
      const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (lit ? glow : parts).push(g);
    };
    const B = {
      box: (x, y, z, w, h, d, color, ry = 0, rx = 0, rz = 0) => put(BOX, color, x, y, z, ry, rx, rz, w, h, d),
      cyl: (x, y, z, r, h, color, ry = 0, rx = 0, rz = 0, seg = 'c') => put(seg === 'c' ? CYL : CYL6, color, x, y, z, ry, rx, rz, r, h, r),
      cone: (x, y, z, r, h, color, ry = 0) => put(CONE, color, x, y, z, ry, 0, 0, r, h, r),
      geo: (g, color, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => put(g, color, x, y, z, ry, rx, rz, sx, sy, sz),
      lamp: (x, y, z, r, color) => put(SPH, color, x, y, z, 0, 0, 0, r, r, r, true),
      done(name, shadow = true) {
        const out = [];
        if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts), PROPMAT); m.castShadow = shadow; m.receiveShadow = true; m.name = name; root.add(m); out.push(m); }
        if (glow.length) { const m = new THREE.Mesh(mergeGeometries(glow), GLOWMAT); m.name = name + '-glow'; root.add(m); out.push(m); }
        parts.length = 0; glow.length = 0; return out;
      },
    };
    return B;
  }
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6), CONE = new THREE.ConeGeometry(1, 1, 10), SPH = new THREE.SphereGeometry(1, 8, 6);
  const PROPMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
  const GLOWMAT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const colliders = [];
  const solid = (x0, x1, z0, z1, h, tag = 'bld') => { const gy = Math.max(ty(x0, z0), ty(x1, z0), ty(x0, z1), ty(x1, z1)); colliders.push(W.addBox(x0, x1, z0, z1, gy + h, 0, tag)); };
  // yönlü (döndürülmüş) bina: eksenle hizalı kutu çarpışması için yaklaşık
  const solidR = (x, z, w, d, ry, h) => { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w * c + d * s) / 2 * 0.92, hz = (w * s + d * c) / 2 * 0.92; solid(x - hx, x + hx, z - hz, z + hz, h); };
  const loc = (p, lx, lz) => { const c = Math.cos(p.ry), s = Math.sin(p.ry); return { x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c }; };   // yerin yerel ekseni (z+ = yola bakış)

  // tabelalar
  function sign(text, sub, x, y, z, ry, w = 6, h = 1.5, bg = '#f3ede0', fg = '#2a2219', accent = '#a2401f') {
    const t = texCanvas(1024, 256, (g, W2, H2) => {
      g.fillStyle = bg; g.fillRect(0, 0, W2, H2); g.fillStyle = accent; g.fillRect(0, 0, W2, 18); g.fillRect(0, H2 - 18, W2, 18);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 6; g.strokeRect(3, 3, W2 - 6, H2 - 6);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let fs = 104; g.font = `800 ${fs}px Rajdhani, Arial, sans-serif`; while (g.measureText(text).width > W2 - 60 && fs > 40) { fs -= 4; g.font = `800 ${fs}px Rajdhani, Arial, sans-serif`; }
      g.fillText(text, W2 / 2, sub ? H2 * 0.4 : H2 / 2);
      if (sub) { g.font = '600 46px Rajdhani, Arial, sans-serif'; g.fillStyle = accent; g.fillText(sub, W2 / 2, H2 * 0.76); }
      for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(80,60,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * W2, Math.random() * H2, 2, 2); }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m;
  }
  function signPost(p, lx, lz, text, sub, colors) {
    const q = loc(p, lx, lz), y = ty(q.x, q.z), B = batch();
    for (const s of [-1, 1]) B.box(q.x + Math.cos(p.ry) * s * 2.6, y + 1.3, q.z - Math.sin(p.ry) * s * 2.6, 0.14, 2.6, 0.14, 0x4a3a2a, p.ry);
    B.done('signpost');
    return sign(text, sub, q.x, y + 2.35, q.z, p.ry, 6, 1.5, ...(colors || []));
  }

  /* ================= AĞAÇLAR (karaçam, fıstık çamı, meşe) — 351×270 m karolarda, ekran dışı kırpılır ================= */
  const TREE = (() => {
    const mk = (parts) => { const gs = parts.map(([g, col, y, sx, sy, sz]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv'); q.scale(sx, sy, sz); q.translate(0, y, 0); const n = q.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(col), p = q.attributes.position; for (let i = 0; i < n; i++) { const k = 0.75 + 0.35 * clamp((p.getY(i) - y + sy / 2) / sy, 0, 1); c[i * 3] = cc.r * k; c[i * 3 + 1] = cc.g * k; c[i * 3 + 2] = cc.b * k; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q; }); return mergeGeometries(gs); };
    const cone = new THREE.ConeGeometry(1, 1, 7, 1, true), cyl = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), ico = new THREE.IcosahedronGeometry(1, 0), dodec = new THREE.DodecahedronGeometry(1, 0);
    return {
      pine: mk([[cyl, '#4a3526', 1.5, 0.2, 3, 0.2], [cone, '#263a1f', 4.4, 2.3, 4.6, 2.3], [cone, '#2b4222', 6.6, 1.7, 3.8, 1.7], [cone, '#30482a', 8.6, 1.05, 2.8, 1.05]]),
      stone: mk([[cyl, '#5a4030', 3.2, 0.24, 6.4, 0.24], [ico, '#2f4a25', 7.0, 3.6, 1.5, 3.6], [ico, '#36522a', 7.7, 2.4, 1.1, 2.4]]),
      oak: mk([[cyl, '#4d3a2a', 1.2, 0.22, 2.4, 0.22], [ico, '#3e5a2a', 3.6, 2.4, 2.1, 2.4], [ico, '#46632e', 4.4, 1.6, 1.5, 1.7]]),
      rock: mk([[dodec, '#8a8478', 0.2, 1, 0.7, 1.2]]),
    };
  })();
  const TREEMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const treeTiles = [];   // uzak karolar çizilmez (sis zaten gizliyor)
  const blocked = [];   // ağaç olmayacak daireler [x, z, r]
  for (const k in PL) { const p = PL[k]; blocked.push([p.x, p.z, k === 'sheep' ? 85 : k === 'ruins' ? 30 : 26]); }
  blocked.push([(RWY.x0 + RWY.x1) / 2, RWY.z, 0, 'rwy']);
  {
    const tiles = new Map(), TW = 351, TH = 270;
    const add = (kind, x, z, s, ry, cr) => { const key = kind + ':' + Math.floor((x - GX0) / TW) + ':' + Math.floor((z - GZ0) / TH); if (!tiles.has(key)) tiles.set(key, { kind, list: [] }); tiles.get(key).list.push([x, z, s, ry, cr]); };
    const step = 8;
    for (let x = GX0 + 4; x < GX1 - 4; x += step) for (let z = GZ0 + 4; z < -440; z += step) {
      const jx = x + (rnd() - 0.5) * step * 0.9, jz = z + (rnd() - 0.5) * step * 0.9;
      const k = vidx(jx, jz); if (k < 0) continue;
      if (roadW[k] > 0.02 || padW[k] > 0.05) continue;
      const h = ty(jx, jz); if (h < 3) continue;
      const i = Math.round((jx - GX0) / C), j = Math.round((jz - GZ0) / C), sl = slopeAt(clamp(i, 0, NXV - 1), clamp(j, 0, NZV - 1));
      let d = forestD(jx, jz) * 1.15 + 0.05; if (sl > 0.9) d *= 0.3;
      if (Math.abs(jx) < 1000 && jz > -1200) d *= 1; else d *= 0.55;   // harita dışı sırtlar biraz seyrek
      let skip = false; for (const [bx, bz, br] of blocked) if (br && (jx - bx) ** 2 + (jz - bz) ** 2 < br * br) { skip = true; break; }
      if (skip || rnd() > d) continue;
      if (sl > 0.5 && rnd() < 0.04) { add('rock', jx, jz, 0.8 + rnd() * 2.2, rnd() * 6.28, 0); continue; }
      const r = rnd(), kind = h > 70 || -jz > 850 ? (r < 0.72 ? 'pine' : r < 0.82 ? 'stone' : 'oak') : (r < 0.45 ? 'oak' : r < 0.8 ? 'pine' : 'stone');
      add(kind, jx, jz, 0.75 + rnd() * 0.6, rnd() * 6.28, rnd());
    }
    // yamaçta dağınık kayalar
    for (let k = 0; k < 420; k++) { const x = (rnd() - 0.5) * 1800, z = -470 - rnd() * 730, kk = vidx(x, z); if (kk < 0 || roadW[kk] > 0.02 || padW[kk] > 0.05) continue; if (fbm(x * 0.01, z * 0.01, 2) < 0.05) continue; add('rock', x, z, 0.5 + rnd() * 1.6, rnd() * 6.28, 0); }
    const m4 = new THREE.Matrix4(), cc = new THREE.Color();
    let count = 0;
    for (const { kind, list } of tiles.values()) {
      if (kind !== 'rock') {
        // gerçekçi orman (trees.js hafif sürüm): oak→meşe, stone→fıstık çamı, pine→karaçam; gövde + yaprak iki mesh
        const lk = kind === 'oak' ? 'mese' : kind === 'stone' ? 'fistik' : 'karacam', SC = kind === 'oak' ? 0.62 : kind === 'stone' ? 0.95 : 0.95;
        const LT = liteTree(lk, U, (list.length + list[0][0]) | 0);
        const bm = new THREE.InstancedMesh(LT.bark, LT.barkMat, list.length), lm = new THREE.InstancedMesh(LT.leaf, LT.leafMat, list.length);
        list.forEach(([x, z, s, ry, cr], i) => {
          E.set(0, ry, 0); Q.setFromEuler(E);
          m4.compose(P3.set(x, ty(x, z) - 0.15, z), Q, S3.set(s * SC, s * SC * (0.9 + cr * 0.25), s * SC));
          bm.setMatrixAt(i, m4); lm.setMatrixAt(i, m4);
          cc.setRGB(0.85 + cr * 0.25, 0.9 + cr * 0.15, 0.8 + (1 - cr) * 0.2); lm.setColorAt(i, cc);
        });
        lm.customDepthMaterial = LT.leafDepth;
        for (const im of [bm, lm]) { im.computeBoundingSphere(); im.castShadow = true; im.receiveShadow = true; root.add(im); treeTiles.push({ m: im, c: im.boundingSphere.center.clone(), r: im.boundingSphere.radius }); }
        count += list.length; continue;
      }
      const im = new THREE.InstancedMesh(TREE[kind], TREEMAT, list.length);
      list.forEach(([x, z, s, ry, cr], i) => {
        const y = ty(x, z) - (kind === 'rock' ? 0.3 * s : 0.15);
        E.set(kind === 'rock' ? (cr - 0.5) * 0.6 : 0, ry, 0); Q.setFromEuler(E);
        m4.compose(P3.set(x, y, z), Q, S3.set(s * (kind === 'stone' ? 1.1 : 1), s * (kind === 'rock' ? 0.8 : 0.9 + cr * 0.25), s));
        im.setMatrixAt(i, m4);
        if (kind === 'rock') cc.setRGB(0.95 + cr * 0.1, 0.95, 0.92); else cc.setRGB(0.85 + cr * 0.25, 0.9 + cr * 0.2, 0.8 + cr * 0.2);
        im.setColorAt(i, cc);
      });
      im.computeBoundingSphere(); im.castShadow = kind !== 'rock'; im.receiveShadow = true; root.add(im); count += list.length;
      treeTiles.push({ m: im, c: im.boundingSphere.center.clone(), r: im.boundingSphere.radius });
    }
    G.hillTreeCount = count;
  }

  /* ================= yol kenarı direkleri, sokak lambaları ================= */
  {
    const B = batch();
    for (const r of ROADS) {
      if (r.kind) continue;
      for (let i = 6; i < r.S.length; i += 10) {
        const s = r.S[i]; if (s.z > -440) continue;
        for (const sd of [-1, 1]) {
          const x = s.x - s.tz * sd * (r.w / 2 + 1), z = s.z + s.tx * sd * (r.w / 2 + 1), y = ty(x, z);
          B.box(x, y + 0.5, z, 0.12, 1.0, 0.12, 0xe8e6df, Math.atan2(s.tx, s.tz));
          B.box(x, y + 0.82, z, 0.13, 0.12, 0.13, 0x1c1c1c, Math.atan2(s.tx, s.tz));
          B.lamp(x + s.tx * 0.07 * sd, y + 0.82, z + s.tz * 0.07 * sd, 0.045, sd > 0 ? [2.4, 0.25, 0.1] : [2.2, 1.6, 0.3]);
        }
      }
      // ara ara ahşap direkli köy lambası
      for (let i = 30; i < r.S.length; i += 55) {
        const s = r.S[i]; if (s.z > -450) continue;
        const x = s.x - s.tz * (r.w / 2 + 2.2), z = s.z + s.tx * (r.w / 2 + 2.2), y = ty(x, z);
        B.cyl(x, y + 3.6, z, 0.13, 7.2, 0x5a4636); B.box(x + s.tz * 0.6, y + 7.1, z - s.tx * 0.6, 1.4, 0.1, 0.1, 0x3a3a3a, Math.atan2(s.tz, -s.tx));
        B.lamp(x + s.tz * 1.2, y + 6.95, z - s.tx * 1.2, 0.2, [2.6, 2.0, 1.2]);
      }
    }
    B.done('roadposts', false);
  }

  /* ================= köy evleri (Aydos ve Kurtköy) ================= */
  {
    const B = batch(), ROOF = [0xa24a2a, 0x8f3f26, 0xb35a33, 0x6d6a66], WALL = [0xe8dfcc, 0xd9cdb4, 0xcfc6b8, 0xe2d2b6, 0xbfb3a0];
    const house = (p, k) => {
      const y = ty(p.x, p.z), w = 7 + rnd() * 4, d = 6 + rnd() * 3, fl = rnd() < 0.4 ? 2 : 1, hh = 2.9 * fl, ry = p.ry;
      B.box(p.x, y - 1.2, p.z, w + 0.6, 3.2, d + 0.6, 0x8a8174, ry);                                    // taş temel (yamaçta gömülü)
      B.box(p.x, y + 0.4 + hh / 2, p.z, w, hh, d, WALL[k % WALL.length], ry);
      B.geo(ROOFG, ROOF[k % ROOF.length], p.x, y + 0.4 + hh, p.z, ry, 0, 0, w / 2 + 0.5, 1.9, d / 2 + 0.5);
      const f = loc(p, 0, d / 2 + 0.02);
      for (let a = 0; a < fl; a++) for (const s of [-1, 1]) { const q = loc(p, s * w * 0.27, d / 2 + 0.03); B.box(q.x, y + 1.7 + a * 2.9, q.z, 1.1, 1.1, 0.06, 0x2b3440, ry); }
      B.box(f.x, y + 1.4, f.z, 1.0, 2.0, 0.08, 0x5a3a22, ry);
      const ch = loc(p, w * 0.3, -d * 0.1); B.box(ch.x, y + 0.4 + hh + 1.6, ch.z, 0.5, 1.4, 0.5, 0x9a8e80, ry);
      chimneys.push(new V3(ch.x, y + 0.4 + hh + 2.4, ch.z));
      // pencere ışığı (gece sarı)
      const wl = loc(p, -w * 0.27, d / 2 + 0.06); B.lamp(wl.x, y + 1.7, wl.z, 0.42, [1.6, 1.1, 0.45]);
      // bahçe çiti
      for (let a = -3; a <= 3; a++) { const q = loc(p, a * (w / 6), d / 2 + 4.5); B.box(q.x, ty(q.x, q.z) + 0.45, q.z, 0.08, 0.9, 0.08, 0x7a5a3a, ry); }
      const rail = loc(p, 0, d / 2 + 4.5); B.box(rail.x, ty(rail.x, rail.z) + 0.7, rail.z, w, 0.06, 0.05, 0x7a5a3a, ry);
      solidR(p.x, p.z, w, d, ry, hh + 2);
    };
    const chimneys = []; G._hillChimneys = chimneys;
    const ROOFG = (() => { const g = new THREE.ConeGeometry(1, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); g.scale(1.414, 1, 1.414); return g; })();
    let k = 0;
    for (const [rid, a, b, step] of [['B', 20, 70, 12], ['A', 95, 125, 10], ['B', 120, 140, 10], ['A', 170, 200, 15]]) {
      const r = RB[rid];
      for (let i = a; i < Math.min(b, r.S.length); i += step) for (const sd of [-1, 1]) {
        if (rnd() < 0.25) continue;
        const p = beside(rid, r.S[i].x, r.S[i].z, sd, 15 + rnd() * 8);
        if (Object.values(PL).some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 30)) continue;
        if (ROADS.some((rr) => { const q = roadNear(p.x, p.z); return q && q.d < q.r.w / 2 + 6; })) continue;
        house(p, k++);
      }
    }
    B.done('village');
  }

  /* ================= insan figürleri (yakındayken görünür) ================= */
  const SKIN = [0xf1c7a5, 0xe0ac86, 0xc58c62, 0xd9a47c, 0xeac09b], pick = (a) => a[(Math.random() * a.length) | 0];
  const groups = [];
  const grp = (p, r = 90) => { const g = { c: new V3(p.x, 0, p.z), r, hs: [], anim: [], props: [] }; groups.push(g); return g; };
  const person = (g, x, z, ry, col, kind = 'ped', seat = null) => {
    const h = humanModel(kind, col || { skin: pick(SKIN), shirt: pick([0x6b5a48, 0x4a4f5a, 0x8a2a2a, 0x2e4a6a, 0x5a7a3a]), pants: pick([0x2f2f33, 0x3a3328, 0x1f2a3a]), shoes: 0x2a1f18, hair: pick([0x1a1a1a, 0x9a9a9a, 0x3b2314]) });
    const y = ty(x, z); h.root.position.set(x, y, z); h.root.rotation.y = ry; root.add(h.root);
    if (seat != null) seatHuman(h, x, y + seat, z, ry); else { h.play('Idle', 0); h.mixer && h.mixer.update(Math.random() * 3); g.anim.push(h); }
    h.root.visible = false; g.hs.push(h); (G.staticNPCs || (G.staticNPCs = [])).push({ p: h.root.position, r: 0.32 });
    return h;
  };
  const OLD = () => ({ skin: pick(SKIN), shirt: pick([0x6b5a48, 0x4a4f5a, 0x5c3b2e, 0x3d4a3a]), pants: pick([0x2f2f33, 0x3a3328]), shoes: 0x2a1f18, hair: pick([0xd8d8d8, 0xbdbdbd]) });

  /* ================= YERLER: görsel + etkileşim ================= */
  const PLACES = [];
  const money = (n) => { if (G.money < n) { G.hud.toast('PARA', `Yeterli paran yok (₺${n} lazım).`, 'bad'); return false; } G.money -= n; G.audio.money && G.audio.money(); return true; };
  const heal = (n) => { const P = G.player; P.hp = Math.min(100, P.hp + n); };
  const say = (txt, at) => { bubble.textContent = txt; bubbleAt = at; bubbleT = 3.2; };
  const place = (o) => { PLACES.push(o); return o; };
  const smokeSrc = [];   // [V3, kind]
  const anims = [];      // her kare: fn(dt, t, near)

  // --- 1) Arazi aracı kiralama ---
  {
    const p = PL.rental, y = ty(p.x, p.z), B = batch(), c = loc(p, 0, -4);
    B.box(c.x, y + 1.3, c.z, 6.1, 2.6, 2.45, 0x3d6b4a, p.ry); B.box(c.x, y + 2.68, c.z, 6.3, 0.16, 2.6, 0x2a2e2a, p.ry);    // konteyner ofis
    const dw = loc(p, -1.2, -2.7); B.box(dw.x, y + 1.1, dw.z, 0.95, 2.0, 0.06, 0x2b2b2b, p.ry); const wn = loc(p, 1.4, -2.72); B.box(wn.x, y + 1.5, wn.z, 1.8, 0.9, 0.05, 0x9fc0d0, p.ry);
    B.lamp(wn.x, y + 2.3, wn.z, 0.15, [2.6, 2.2, 1.4]);
    for (let k = 0; k < 6; k++) { const q = loc(p, -9 + k * 3.6, 6.5); B.cyl(q.x, ty(q.x, q.z) + 0.35, q.z, 0.38, 0.7, 0x1b1b1b, 0, Math.PI / 2); }   // lastik yığını
    B.done('rental'); solidR(c.x, c.z, 6.1, 2.45, p.ry, 2.7);
    signPost(p, 0, -6.5, 'ARAZİ ARACI KİRALAMA', '4x4 · Günlük ₺150 · Aydos – Kurtköy', ['#e9efe6', '#1f3524', '#3d6b4a']);
    const g = grp(p); const man = person(g, loc(p, -1, -1.5).x, loc(p, -1, -1.5).z, p.ry, { skin: pick(SKIN), shirt: 0x3d6b4a, pants: 0x2a2a2a, shoes: 0x111111, hair: 0x1a1a1a });
    for (const [lx, paint] of [[-6, 0x4a5a3a], [6, 0x6b5a40]]) { const q = loc(p, lx, 3); G.later ? G.later(0.5, () => { const v = G.spawnVehicle('van', q.x, q.z, p.ry + Math.PI / 2, { paint }); v.hillRental = true; }) : null; }
    place({ x: p.x, z: p.z, ...loc(p, -1, 0.5), r: 3.2, name: 'ARAZİ ARACI KİRALAMA', icon: 'jeep', col: '#c9b27a', zone: 'AYDOS YOLU · ARAZİ ARACI KİRALAMA',
      prompt: () => '<b>E</b> 4x4 kirala · ₺150 <span style="opacity:.7">(kapının önüne getirilir)</span>',
      act() { if (!money(150)) return; const q = loc(p, 0, 7); const v = G.spawnVehicle('van', q.x, q.z, p.ry + Math.PI / 2, { paint: pick([0x4a5a3a, 0x7a2a1a, 0x2a3a4a, 0xd8d2c0]) }); v.hillRental = true; say('Anahtar sende abi, çamura girme yeter!', man.root.position); G.hud.toast('ARAZİ ARACI', 'Kiralık 4x4 hazır: F ile bin. Tepelerin her yerinde sürebilirsin.', 'good'); } });
  }
  // --- 2) Gözleme & köy kahvaltısı ---
  {
    const p = PL.gozleme, y = ty(p.x, p.z), B = batch();
    for (const [a, b] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6]]) { const q = loc(p, a, b); B.cyl(q.x, y + 1.2, q.z, 0.06, 2.4, 0x6a5a48); }
    for (let k = 0; k < 6; k++) { const q = loc(p, -2.2 + k * 0.88, 0); B.box(q.x, y + 2.5, q.z, 0.88, 0.06, 3.6, k % 2 ? 0xb8342a : 0xf2ede2, p.ry, 0, 0); }   // çizgili tente
    const sac = loc(p, -0.8, -0.6); B.cyl(sac.x, y + 0.25, sac.z, 0.45, 0.5, 0x3a3a3a); B.geo(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, 0.5), 0x2a2a2a, sac.x, y + 0.2, sac.z, 0, 0, 0, 0.75, 0.6, 0.75);
    B.lamp(sac.x, y + 0.3, sac.z, 0.22, [2.8, 0.9, 0.2]);
    const tb = loc(p, 1.2, 0.4); B.box(tb.x, y + 0.75, tb.z, 1.6, 0.06, 0.9, 0x9a7a52, p.ry); B.box(tb.x, y + 0.37, tb.z, 1.4, 0.74, 0.7, 0x6a4a32, p.ry);
    for (let k = 0; k < 5; k++) { const q = loc(p, 0.7 + k * 0.25, 0.4); B.cyl(q.x, y + 0.81, q.z, 0.11, 0.04, pick([0xe8c27a, 0xf2f2f2, 0x7a2a1a, 0x4a6a2a])); }
    for (const lx of [-3.5, 3.6]) for (const lz of [2.6, 3.8]) { const q = loc(p, lx, lz); B.box(q.x, y + 0.45, q.z, 1.5, 0.06, 0.8, 0x8a6a48, p.ry); B.box(q.x, y + 0.22, q.z, 1.3, 0.44, 0.6, 0x6a4a32, p.ry); }
    B.done('gozleme'); smokeSrc.push([new V3(sac.x, y + 0.6, sac.z), 'sac']);
    signPost(p, 0, 4.8, 'GÖZLEME · KÖY KAHVALTISI', 'Peynirli · Patatesli · Ispanaklı · Sıcak çay', ['#fff6e8', '#5a1f14', '#b8342a']);
    const g = grp(p); const teyze = person(g, loc(p, -0.8, -1.4).x, loc(p, -0.8, -1.4).z, p.ry, { skin: pick(SKIN), shirt: 0x7a3a5a, pants: 0x3a2a3a, shoes: 0x1a1a1a, hair: 0x1a1a1a }, 'ped_f', 0.3);
    person(g, loc(p, -3.5, 3.2).x, loc(p, -3.5, 3.2).z, p.ry + Math.PI / 2, OLD(), 'ped', 0.44);
    g.vendor = teyze; g.calls = ['Gözleme, sıcak sıcak!', 'Gel evladım, çayımız taze!', 'Köy yumurtası, tereyağlı!'];
    place({ ...loc(p, 0.4, 1.4), r: 3.2, name: 'GÖZLEME · KÖY KAHVALTISI', icon: 'food', col: '#ffb86b', zone: 'AYDOS YOLU · GÖZLEMECİ',
      prompt: () => '<b>E</b> Köy kahvaltısı + gözleme · ₺60 <span style="opacity:.7">(can tamamen dolar)</span>',
      act() { if (!money(60)) return; G.player.hp = 100; say(pick(['Afiyet olsun yavrum, bir tane daha yaparım!', 'Doktor musun? Maşallah, ye de güçlen.', 'Peyniri kendi ineğimizden!']), teyze.root.position); G.hud.toast('KÖY KAHVALTISI', 'Bal, kaymak, köy peyniri, sıcak gözleme… Canın tamamen yerine geldi.', 'good'); } });
  }
  // --- 3) Piknik alanı (mangal, aileler, top oynayan çocuk) ---
  {
    const p = PL.picnic, y = ty(p.x, p.z), B = batch(), g = grp(p, 110);
    const tables = [[-8, -4], [0, -7], [8, -3], [-4, 6], [7, 7]];
    tables.forEach(([a, b], ti) => {
      const q = loc(p, a, b), ty0 = ty(q.x, q.z);
      B.box(q.x, ty0 + 0.74, q.z, 2.2, 0.08, 0.9, 0x8a6a48, p.ry); for (const s of [-1, 1]) { const bq = loc(p, a, b + s * 0.8); B.box(bq.x, ty0 + 0.43, bq.z, 2.2, 0.06, 0.32, 0x7a5a3a, p.ry); }
      B.box(q.x, ty0 + 0.36, q.z, 0.12, 0.72, 0.7, 0x5a4030, p.ry);
      if (ti < 4) for (const s of [-1, 1]) { const sq = loc(p, a + (Math.random() - 0.5) * 1.2, b + s * 0.8); person(g, sq.x, sq.z, p.ry + (s > 0 ? Math.PI : 0), null, Math.random() < 0.5 ? 'ped' : 'ped_f', 0.43); }
      B.box(q.x + 0.3, ty0 + 0.8, q.z, 0.4, 0.04, 0.4, 0xd8d0c0, p.ry); B.cyl(q.x - 0.4, ty0 + 0.86, q.z, 0.05, 0.16, 0xb8461a);
    });
    const mg = loc(p, 1, 1); const my = ty(mg.x, mg.z);
    B.box(mg.x, my + 0.75, mg.z, 1.1, 0.25, 0.45, 0x2a2a2a, p.ry); for (const [a, b] of [[-0.5, -0.2], [0.5, -0.2], [-0.5, 0.2], [0.5, 0.2]]) { const q = loc(p, 1 + a, 1 + b); B.box(q.x, my + 0.35, q.z, 0.05, 0.7, 0.05, 0x2a2a2a, p.ry); }
    B.lamp(mg.x, my + 0.9, mg.z, 0.32, [3.2, 1.0, 0.2]);
    const ham = loc(p, -12, 2); B.cyl(ham.x, ty(ham.x, ham.z) + 0.2, ham.z, 0.5, 0.4, 0x3a6a8a, p.ry, 0, Math.PI / 2);
    B.done('picnic'); smokeSrc.push([new V3(mg.x, my + 1.0, mg.z), 'mangal']);
    const dad = person(g, loc(p, 1, 2).x, loc(p, 1, 2).z, p.ry + Math.PI, { skin: pick(SKIN), shirt: 0xe8e4d8, pants: 0x2a3a5a, shoes: 0x1a1a1a, hair: 0x1a1a1a });
    g.vendor = dad; g.calls = ['Köfteler pişiyor, gel otur!', 'Bir mangal yakar, dünyayı unuturuz.', 'Kömür az kaldı, kim getirecekti?'];
    // top oynayan çocuk (zıplayan top)
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); root.add(ball); g.props.push(ball);
    const kid = person(g, loc(p, -6, 12).x, loc(p, -6, 12).z, p.ry, { skin: pick(SKIN), shirt: 0xd83a2a, pants: 0x2a3a5a, shoes: 0xf0f0f0, hair: 0x3b2314 }); kid.root.scale.setScalar(0.72);
    anims.push((dt, t, near) => { if (!near) return; const k = (t * 0.55) % 1, a = loc(p, -6, 12), b = loc(p, 2, 13); const x = lerp(a.x, b.x, Math.abs(k * 2 - 1)), z = lerp(a.z, b.z, Math.abs(k * 2 - 1)); ball.position.set(x, ty(x, z) + 0.11 + Math.abs(Math.sin(t * 6)) * 0.6, z); });
    let cd = 0;
    place({ ...loc(p, 1, 2.6), r: 3.4, name: 'PİKNİK ALANI', icon: 'picnic', col: '#ff8a5b', zone: 'AYDOS PİKNİK ALANI',
      prompt: () => cd > G.t ? '<span style="opacity:.75">Mangalcı: "Doydun mu evladım? Biraz sonra yine gel."</span>' : '<b>E</b> Mangala katıl <span style="opacity:.7">(bedava köfte · can +30)</span>',
      act() { if (cd > G.t) return; cd = G.t + 90; heal(30); say(pick(['Ye ye, zayıflamışsın! Hastanede yemek yok mu?', 'Al bir köfte, bir de ekmek arası!', 'Doktor bey, bizim tansiyona da bir bak sonra!']), dad.root.position); G.hud.toast('PİKNİK', 'Aile seni sofraya buyur etti. Köfte, közlenmiş biber, ayran. Can +30.', 'good'); G.audio.chime && G.audio.chime(); } });
  }
  // --- 4) Yamaç paraşütü ---
  let glide = null;
  {
    const p = PL.para, y = ty(p.x, p.z), B = batch();
    // rampa: yola sırtı dönük, yokuş aşağı bakar
    const dir = p.ry + Math.PI; PL.para.launchYaw = dir;
    for (let k = 0; k < 6; k++) { const q = loc(p, 0, -1 - k * 1.4); B.box(q.x, y + 0.1 - k * 0.05, q.z, 4.2, 0.14, 1.36, k % 2 ? 0x8a6a48 : 0x7a5a3a, p.ry, 0.06); }
    const ws = loc(p, 3.2, -3); B.cyl(ws.x, y + 3, ws.z, 0.05, 6, 0xc8c8c8);
    const cv = loc(p, -3.5, 2); B.geo(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI), 0xe8461a, cv.x, y + 0.05, cv.z, p.ry, -Math.PI / 2, 0, 2.2, 0.4, 0.9);   // yerde katlı kanat
    B.done('para'); windsock(ws.x, y + 6, ws.z);
    signPost(p, -2.5, 4.5, 'YAMAÇ PARAŞÜTÜ', 'Tek kişilik uçuş ₺100 · Rüzgâr: güneyden 12 km/s', ['#eef6ff', '#123050', '#e8461a']);
    const g = grp(p); const hoca = person(g, loc(p, 2, 1).x, loc(p, 2, 1).z, p.ry + Math.PI, { skin: pick(SKIN), shirt: 0xe8461a, pants: 0x1f2a3a, shoes: 0x111111, hair: 0x2b1a10 });
    g.vendor = hoca; g.calls = ['Rüzgâr tam kıvamında!', 'Kask, kemer, bir de cesaret!', 'Aşağıda bütün Pendik ayaklarının altında.'];
    place({ ...loc(p, 0, 0.5), r: 3.4, name: 'YAMAÇ PARAŞÜTÜ', icon: 'para', col: '#7fd1ff', zone: 'AYDOS · YAMAÇ PARAŞÜTÜ',
      prompt: () => '<b>E</b> Paraşütle atla · ₺100 <span style="opacity:.7">(A/D dön · W hızlan · S yavaşla)</span>',
      act() { if (!money(100)) return; say('Koş, koş, koş… ve bırak kendini!', hoca.root.position); startGlide(loc(p, 0, -9), dir, y + 2.5); } });
  }
  // --- 5) Aydos çay bahçesi (manzaralı) ---
  {
    const p = PL.tea, y = ty(p.x, p.z), B = batch(), g = grp(p, 110);
    const hut = loc(p, 0, 9); B.box(hut.x, y - 0.5, hut.z, 9.6, 2.2, 5.6, 0x8a8174, p.ry); B.box(hut.x, y + 1.6, hut.z, 9, 3, 5, 0xd9cbb0, p.ry);
    B.geo(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0x8f3f26, hut.x, y + 3.1, hut.z, p.ry, 0, 0, 7.2, 1.8, 4.3);
    const win = loc(p, 0, 6.48); B.box(win.x, y + 1.7, win.z, 5, 1.4, 0.06, 0x3a4a5a, p.ry); B.lamp(win.x, y + 1.7, win.z + 0.02, 0.5, [1.8, 1.25, 0.6]);
    const sem = loc(p, 3, 5.6); B.cyl(sem.x, y + 1.25, sem.z, 0.28, 0.6, 0xc8a24a); B.cyl(sem.x, y + 1.62, sem.z, 0.16, 0.2, 0xc8a24a); B.box(sem.x, y + 0.48, sem.z, 1.4, 0.95, 0.7, 0x6a4a32, p.ry);
    // çardak + asma
    for (const [a, b] of [[-7, -5], [7, -5], [-7, 4], [7, 4], [0, -5], [0, 4]]) { const q = loc(p, a, b); B.cyl(q.x, y + 1.4, q.z, 0.09, 2.8, 0x5a4030); }
    for (let k = -7; k <= 7; k += 1.4) { const q = loc(p, k, -0.5); B.box(q.x, y + 2.84, q.z, 0.12, 0.1, 9.4, 0x6a5038, p.ry); }
    for (let k = 0; k < 40; k++) { const q = loc(p, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 9 - 0.5); B.geo(SPH, [0.22 + Math.random() * 0.08, 0.36 + Math.random() * 0.1, 0.14], q.x, y + 3.0 + Math.random() * 0.25, q.z, 0, 0, 0, 0.8 + Math.random() * 0.8, 0.35, 0.8 + Math.random() * 0.8); }
    // ampul zinciri
    for (let k = 0; k < 14; k++) { const t = k / 13, q = loc(p, -7 + t * 14, -5.2); B.lamp(q.x, y + 2.6 - Math.sin(t * Math.PI) * 0.35, q.z, 0.07, [2.6, 1.9, 0.9]); }
    // masalar, tabureler, manzara korkuluğu
    const seats = [];
    [[-4.5, -2.5], [0, -2.8], [4.5, -2.5], [-3, 1.2], [3, 1.2]].forEach(([a, b], ti) => {
      const q = loc(p, a, b); B.cyl(q.x, y + 0.62, q.z, 0.42, 0.04, 0xece6da); B.cyl(q.x, y + 0.31, q.z, 0.04, 0.62, 0x3a3a3a);
      for (const ang of [0, 2.1, 4.2]) { const sx = q.x + Math.cos(ang + p.ry) * 0.72, sz = q.z + Math.sin(ang + p.ry) * 0.72; B.cyl(sx, y + 0.22, sz, 0.17, 0.44, 0x2a4a7a, 0, 0, 0, 's'); seats.push({ x: sx, z: sz, ry: Math.atan2(q.x - sx, q.z - sz), t: q }); }
      B.cyl(q.x + 0.12, y + 0.68, q.z, 0.025, 0.07, 0xb8461a);
    });
    for (let k = -8; k <= 8; k += 1) { const q = loc(p, k, -7); B.box(q.x, ty(q.x, q.z) + 0.5, q.z, 0.07, 1.0, 0.07, 0x5a4030, p.ry); }
    const rl = loc(p, 0, -7); B.box(rl.x, ty(rl.x, rl.z) + 1.0, rl.z, 16.2, 0.08, 0.1, 0x6a5038, p.ry);
    B.done('tea'); solidR(hut.x, hut.z, 9, 5, p.ry, 3.5); smokeSrc.push([new V3(sem.x, y + 1.8, sem.z), 'semaver']);
    sign('AYDOS TEPESİ ÇAY BAHÇESİ', 'Manzaralı · Odun ateşinde demli çay · Simit', loc(p, 0, 6.5).x + Math.sin(p.ry) * 0.05, y + 3.4, loc(p, 0, 6.5).z + Math.cos(p.ry) * 0.05, p.ry, 7, 1.6, '#3a2a1c', '#f5e6c8', '#c8a24a');
    const sat = seats.slice(1);
    for (let k = 0; k < 5; k++) { const s = sat[k * 2]; if (s) person(g, s.x, s.z, s.ry, OLD(), 'ped', 0.44); }
    const cayci = person(g, loc(p, 3, 4.6).x, loc(p, 3, 4.6).z, p.ry + Math.PI, { skin: pick(SKIN), shirt: 0xf2f2f2, pants: 0x1a1a1a, shoes: 0x111111, hair: 0x1a1a1a });
    g.vendor = cayci; g.calls = ['Çaylar taze, demli!', 'Simit sıcak, gel abi!', 'Buradan bakınca İstanbul ne güzel görünüyor değil mi?'];
    const free = seats[0];
    place({ ...loc(p, 3, 3.6), r: 3.2, name: 'AYDOS ÇAY BAHÇESİ', icon: 'tea', col: '#ffd84a', zone: 'AYDOS TEPESİ ÇAY BAHÇESİ',
      prompt: () => '<b>E</b> Çay + simit · ₺25 <span style="opacity:.7">(otur, manzarayı izle · can +35)</span>',
      act() {
        if (!money(25)) return; heal(35);
        say(pick(['Buyur abi, tavşan kanı!', 'Simit de bugün çıktı fırından.', 'Şekerli mi? Doktorsun, sen bilirsin!']), cayci.root.position);
        G.hud.toast('ÇAY BAHÇESİ', 'Masaya oturdun. Aşağıda Pendik, ileride Adalar… E ile kalk.', 'good');
        const P = G.player, view = Math.atan2(-free.x, -150 - free.z); seatHuman(P.h, free.x, y + 0.44, free.z, view); P.sitAt = { root: P.h.root.position.clone(), rot: view, hills: 'tea', until: G.t + 25 }; window.__dbg && window.__dbg.setCam && window.__dbg.setCam(view, 0.06); P.pos.set(free.x, y, free.z);
      } });
  }
  // --- 6) Verici kulesi (kırmızı-beyaz direk, yanıp sönen ışıklar) + korsan radyo ---
  const mastLights = [];
  {
    const p = PL.mast, y = ty(p.x, p.z), B = batch(), HM = 72;
    for (let k = 0; k < 12; k++) { const h0 = k * HM / 12; B.box(p.x, y + h0 + HM / 24, p.z, 1.2 - k * 0.06, HM / 12, 1.2 - k * 0.06, k % 2 ? 0xf2f2f2 : 0xc8281e); }
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.3; B.box(p.x + Math.cos(a) * 9, y + HM * 0.35, p.z + Math.sin(a) * 9, 0.04, Math.hypot(HM * 0.7, 18), 0.04, 0x999999, -a, 0, Math.atan2(18, HM * 0.7)); }
    for (let k = 0; k < 4; k++) { const q = loc(p, 1.2, 0); B.box(q.x, y + 20 + k * 14, q.z, 0.5, 1.2, 0.3, 0xdddddd, p.ry); }
    const hut = loc(p, -6, 4); B.box(hut.x, y + 1.3, hut.z, 4, 2.6, 3, 0xbab3a6, p.ry); B.box(hut.x, y + 2.7, hut.z, 4.3, 0.2, 3.3, 0x4a4a4a, p.ry);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = p.x + Math.cos(a) * 9.5, z = p.z + Math.sin(a) * 9.5; B.box(x, ty(x, z) + 1, z, 0.06, 2, 0.06, 0x8a8a8a); }
    B.done('mast'); solid(p.x - 0.8, p.x + 0.8, p.z - 0.8, p.z + 0.8, HM); solidR(hut.x, hut.z, 4, 3, p.ry, 2.7);
    for (const hh of [HM * 0.35, HM * 0.68, HM + 0.6]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.15), toneMapped: false })); l.position.set(p.x, y + hh, p.z); root.add(l); mastLights.push(l); }
    signPost(p, -6, 6.5, 'VERİCİ İSTASYONU', 'Yetkisiz giriş yasaktır · Yüksek gerilim', ['#ffffff', '#202020', '#c8281e']);
    const MSG = ['Korsan frekans 98.7: "…eski kalede, kuzeydoğuda, bir sandık var… kimse bilmiyor…"', 'Pilot frekansı: "Tepe Kule, 09\'a son yaklaşmadayız, rüzgâr güneyden."', 'Taksi telsizi: "Kurtköy\'e kim gidiyor? Müşteri ormanda kaybolmuş!"', 'Çoban telsizi: "Karabaş yine kaçtı, gören olursa çay bahçesine getirsin."', 'Hava durumu: "Gece Aydos\'ta sis bekleniyor, sürücüler dikkat."'];
    let n = 0;
    place({ ...loc(p, -6, 6), r: 3.4, name: 'VERİCİ KULESİ', icon: 'mast', col: '#ff6b6b', zone: 'AYDOS ZİRVESİ · VERİCİ KULESİ',
      prompt: () => '<b>E</b> Telsiz frekanslarını tara',
      act() { const m = MSG[n++ % MSG.length]; G.audio.beep && G.audio.beep(); G.hud.toast('📻 TELSİZ', m, ''); if (m.includes('kalede') && G.waypoint) G.waypoint.set(PL.ruins.x, PL.ruins.z); } });
  }
  // --- 7) Köy ürünleri · bal ---
  const bees = [];
  {
    const p = PL.honey, y = ty(p.x, p.z), B = batch();
    B.box(p.x, y + 0.5, p.z, 2.6, 1.0, 0.9, 0x8a6a48, p.ry); B.box(p.x, y + 1.02, p.z, 2.7, 0.05, 1.0, 0x6a4a32, p.ry);
    for (const s of [-1, 1]) { const q = loc(p, s * 1.25, -0.4); B.box(q.x, y + 1.2, q.z, 0.08, 2.4, 0.08, 0x5a4030, p.ry); }
    const rf = loc(p, 0, -0.1); B.box(rf.x, y + 2.42, rf.z, 3.0, 0.06, 1.6, 0x4a6a3a, p.ry, 0.12);
    for (let k = 0; k < 12; k++) { const q = loc(p, -1.1 + (k % 6) * 0.44, -0.15 + Math.floor(k / 6) * 0.3); B.cyl(q.x, y + 1.13, q.z, 0.09, 0.2, k % 3 ? [0.75, 0.36, 0.04] : [0.55, 0.22, 0.03]); B.cyl(q.x, y + 1.25, q.z, 0.09, 0.03, 0xd8c08a); }
    for (let k = 0; k < 4; k++) { const q = loc(p, 1.6, -0.2 + k * 0.1); B.cyl(q.x + k * 0.05, y + 1.1, q.z, 0.12, 0.12, 0xf3ead2); }
    const hives = [];
    for (let k = 0; k < 6; k++) { const q = loc(p, -6 + (k % 3) * 2.2, -6 - Math.floor(k / 3) * 2.4); const hy = ty(q.x, q.z); B.box(q.x, hy + 0.35, q.z, 0.6, 0.5, 0.5, 0x5a4030, p.ry); B.box(q.x, hy + 0.85, q.z, 0.56, 0.5, 0.46, k % 2 ? 0xf2f0e8 : 0x8ab0c8, p.ry); B.box(q.x, hy + 1.14, q.z, 0.66, 0.06, 0.56, 0x7a7a7a, p.ry); hives.push(new V3(q.x, hy + 0.9, q.z)); }
    B.done('honey');
    sign('SÜZME ÇAM BALI · KÖY ÜRÜNLERİ', 'Petek bal · Köy yumurtası · Tereyağı', loc(p, 0, -0.55).x, y + 2.0, loc(p, 0, -0.55).z, p.ry, 3.2, 0.8, '#fbf1d0', '#4a2a08', '#c87a14');
    const g = grp(p); const amca = person(g, loc(p, 0, -1.2).x, loc(p, 0, -1.2).z, p.ry, OLD());
    g.vendor = amca; g.calls = ['Süzme bal, katkısız!', 'Çam balı, kestane balı, ne istersen!', 'Arıları kızdırma ha!'];
    const bg = new THREE.BufferGeometry(), bp = new Float32Array(60 * 3); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const pts = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x2a2205, size: 0.06 })); pts.frustumCulled = false; root.add(pts); g.props.push(pts);
    anims.push((dt, t, near) => { if (!near) return; for (let k = 0; k < 60; k++) { const h = hives[k % hives.length], a = t * (1.5 + (k % 7) * 0.3) + k; bp[k * 3] = h.x + Math.sin(a) * (0.5 + (k % 5) * 0.2); bp[k * 3 + 1] = h.y + 0.3 + Math.sin(a * 1.7) * 0.3; bp[k * 3 + 2] = h.z + Math.cos(a * 1.3) * (0.5 + (k % 3) * 0.3); } bg.attributes.position.needsUpdate = true; });
    place({ ...loc(p, 0, 1.4), r: 3.0, name: 'KÖY ÜRÜNLERİ · BAL', icon: 'honey', col: '#ffb000', zone: 'KURTKÖY YOLU · BALCI',
      prompt: () => '<b>E</b> Süzme çam balı · ₺45 <span style="opacity:.7">(zırh +20, can +15)</span>',
      act() {
        if (!money(45)) return; const P = G.player; P.armor = Math.min(100, (P.armor || 0) + 20); heal(15);
        if (Math.random() < 0.22) { P.hurt && P.hurt(4); G.hud.toast('VIZZZ!', 'Bir arı kolunu soktu! Amca güldü: "Arı sokması romatizmaya iyi gelir."', 'bad'); }
        else G.hud.toast('BAL', pick(['Bir kaşık bal: kalp gibi çarpıyorsun. Zırh +20.', 'Amca kavanozun yanına bir petek de hediye koydu.', '"Bunu hastanedeki hemşirelere de götür" dedi.']), 'good');
        say('Afiyet olsun doktor bey!', amca.root.position);
      } });
  }
  // --- 8) Hurdacı · antika ---
  {
    const p = PL.junk, y = ty(p.x, p.z), B = batch();
    const sh = loc(p, 0, -6); B.box(sh.x, y - 0.6, sh.z, 10.4, 1.6, 6.4, 0x7a7266, p.ry); B.box(sh.x, y + 1.6, sh.z, 10, 3.2, 6, 0x8a9096, p.ry); B.box(sh.x, y + 3.3, sh.z, 10.6, 0.15, 6.6, 0x6a7076, p.ry, 0.05);
    const dr = loc(p, 0, -2.98); B.box(dr.x, y + 1.3, dr.z, 3.6, 2.6, 0.06, 0x2a2a2a, p.ry); B.lamp(dr.x, y + 2.8, dr.z + 0.05, 0.14, [2.8, 2.2, 1.3]);
    const J = [0x5a4a3a, 0x7a2a1a, 0x3a4a5a, 0x8a8a7a, 0x6a5a2a, 0x2a2a2a, 0x9a6a3a];
    for (let k = 0; k < 40; k++) { const q = loc(p, (Math.random() - 0.5) * 16, 1 + Math.random() * 8); const sz = 0.3 + Math.random() * 0.9; B.box(q.x, ty(q.x, q.z) + sz / 2, q.z, sz * (0.6 + Math.random()), sz, sz * (0.6 + Math.random()), pick(J), Math.random() * 6, (Math.random() - 0.5) * 0.4); }
    for (let k = 0; k < 10; k++) { const q = loc(p, 6 + Math.random() * 2, -2 + Math.random() * 4); B.cyl(q.x, ty(q.x, q.z) + 0.15 + k * 0.05, q.z, 0.36, 0.25, 0x1a1a1a); }
    const gr = loc(p, -2.5, 1.5); B.box(gr.x, y + 0.75, gr.z, 0.6, 0.3, 0.6, 0x6a3a1a, p.ry); B.geo(new THREE.ConeGeometry(0.35, 0.8, 14, 1, true), 0xc8a24a, gr.x, y + 1.25, gr.z, p.ry, 0.9);   // gramofon
    const car = loc(p, 7, 6); B.box(car.x, y + 0.55, car.z, 1.7, 0.8, 4.1, 0x7a4a2a, p.ry + 0.4, 0, 0.08); B.box(car.x, y + 1.15, car.z, 1.5, 0.6, 2.0, 0x6a3a1a, p.ry + 0.4, 0, 0.08);   // paslı eski araba
    B.done('junk'); solidR(sh.x, sh.z, 10, 6, p.ry, 3.4); solidR(car.x, car.z, 2.4, 4.3, p.ry, 1.5);
    sign('HURDACI · ANTİKA · ESKİ EŞYA', 'Alınır – satılır – takas edilir', loc(p, 0, -2.95).x + Math.sin(p.ry) * 0.04, y + 3.75, loc(p, 0, -2.95).z + Math.cos(p.ry) * 0.04, p.ry, 7, 1.4, '#d8cfb8', '#3a2010', '#7a3a14');
    const g = grp(p); const usta = person(g, loc(p, 1.5, -1.5).x, loc(p, 1.5, -1.5).z, p.ry, { skin: pick(SKIN), shirt: 0x5a4a3a, pants: 0x2a2a2a, shoes: 0x2a1f18, hair: 0x9a9a9a });
    g.vendor = usta; g.calls = ['Eskiler alııırım!', 'Bu gramofon padişahtan kalma, yemin ederim!', 'Hurda değil abi, tarih bu tarih!'];
    const ITEMS = [['paslı bir pusula', 0], ['bakır cezve takımı', 140], ['eski bir radyo', 60], ['Osmanlı dönemi bir kartpostal', 220], ['kırık bir saat', 10], ['gümüş bir tabakhane yüzüğü', 380], ['eski bir av tüfeği', -1], ['bir kutu 70\'ler plağı', 160], ['tahta bir tavla', 90], ['eski bir doktor çantası', 500]];
    place({ ...loc(p, 0, -1.2), r: 3.4, name: 'HURDACI · ANTİKA', icon: 'junk', col: '#c8a24a', zone: 'KURTKÖY · HURDACI',
      prompt: () => '<b>E</b> Rastgele antika al · ₺80 <span style="opacity:.7">(şansını dene: değerli çıkarsa satarsın)</span>',
      act() {
        if (!money(80)) return; const [name, val] = pick(ITEMS), P = G.player;
        if (val < 0) { P.owned.shotgun = true; P.shells = (P.shells || 0) + 6; G.hud.weapon && G.hud.weapon(); G.hud.toast('HURDACI', `Kutudan ${name} çıktı! Usta: "Çalışır mı bilmem." (Pompalı + 6 fişek)`, 'good'); }
        else if (val === 0) G.hud.toast('HURDACI', `Kutudan ${name} çıktı. Hep kuzeyi gösteriyor… tepelerin kuzeyini.`, '');
        else { G.money += val; G.hud.toast('HURDACI', `Kutudan ${name} çıktı! Antikacıya ₺${val}'ye sattın ${val > 80 ? '(kâr!)' : '(zarar…)'}.`, val > 80 ? 'good' : 'bad'); }
        say(pick(['Hayırlı olsun!', 'Ben sana dedim, değerli!', 'Geri iade yok ha!']), usta.root.position);
      } });
  }
  // --- 9) Eski yangın gözetleme kulesi + dürbün ---
  let binoc = null;
  {
    const p = PL.fire, y = ty(p.x, p.z), B = batch(), TH = 18;
    for (const [a, b] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) { const q = loc(p, a, b); B.box(q.x, y + TH / 2, q.z, 0.2, TH, 0.2, 0x7a6a5a, 0, a * 0.025 * (b > 0 ? 1 : 1), 0); }
    for (let k = 1; k < 6; k++) { const hh = y + k * TH / 6, s = 1.8; for (const [a, b, w, d] of [[0, -s, 2 * s, 0.1], [0, s, 2 * s, 0.1], [-s, 0, 0.1, 2 * s], [s, 0, 0.1, 2 * s]]) { const q = loc(p, a, b); B.box(q.x, hh, q.z, w, 0.12, d, 0x6a5a4a, p.ry); } }
    const cab = loc(p, 0, 0); B.box(cab.x, y + TH + 1.2, cab.z, 4.2, 2.4, 4.2, 0x8a6a48, p.ry); B.box(cab.x, y + TH + 1.5, cab.z, 4.3, 1.0, 4.3, 0x24303a, p.ry);
    B.geo(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0x3a4a3a, cab.x, y + TH + 2.4, cab.z, p.ry, 0, 0, 3.4, 1.4, 3.4);
    for (let k = 0; k < 12; k++) { const q = loc(p, 2.6, -1.6 + k * 0.3); B.box(q.x, y + k * TH / 12 + 0.4, q.z, 0.9, 0.06, 0.3, 0x6a5a4a, p.ry); }   // merdiven
    const bn = loc(p, 0, 5); B.cyl(bn.x, y + 0.6, bn.z, 0.07, 1.2, 0x3a5a4a); B.box(bn.x, y + 1.3, bn.z, 0.5, 0.25, 0.3, 0x2a4a3a, p.ry); for (const s of [-1, 1]) { const q = loc(p, s * 0.13, 5.18); B.cyl(q.x, y + 1.3, q.z, 0.07, 0.15, 0x111111, p.ry, Math.PI / 2); }
    B.done('fire'); solid(cab.x - 2, cab.x + 2, cab.z - 2, cab.z + 2, TH + 2.6);
    signPost(p, -4, 6.5, 'ESKİ YANGIN GÖZETLEME KULESİ', '1958 · Orman Muhafaza Memurluğu · Dürbün: ₺5', ['#efe6d2', '#2a2a1a', '#4a6a3a']);
    place({ x: bn.x, z: bn.z, r: 2.6, name: 'YANGIN KULESİ · DÜRBÜN', icon: 'binoc', col: '#9fd0ff', zone: 'YANGIN GÖZETLEME KULESİ',
      prompt: () => '<b>E</b> Jetonlu dürbünle bak · ₺5 <span style="opacity:.7">(şehri ve Adaları yakından gör)</span>',
      act() { if (!money(5)) return; const P = G.player; binoc = { eye: new V3(cab.x, y + TH + 1.6, cab.z), yaw: Math.atan2(-cab.x, -100 - cab.z), pitch: -0.06, fov: 28, t: 0 }; P.sitAt = { root: P.pos.clone(), rot: P.yaw, hills: 'binoc' }; P.root.visible = false; lens.style.display = 'block'; G.hud.toast('DÜRBÜN', 'Fare ile bak · tekerlek / W-S yakınlaştır · E bırak', ''); } });
  }
  // --- 10) Bizans kale kalıntısı (gizli sandık) ---
  {
    const p = PL.ruins, y = ty(p.x, p.z), B = batch(), ST = [0x9a9180, 0x8a8272, 0xa69e8c];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; if (k === 3 || k === 4) continue; const x = p.x + Math.cos(a) * 15, z = p.z + Math.sin(a) * 15, hh = 1.5 + Math.abs(Math.sin(k * 2.3)) * 4.5; B.box(x, ty(x, z) + hh / 2 - 0.5, z, 6.2, hh, 1.6, pick(ST), -a + Math.PI / 2); solid(x - 2.4, x + 2.4, z - 2.4, z + 2.4, hh - 0.6); }
    const tw = loc(p, -10, -6); B.cyl(tw.x, ty(tw.x, tw.z) + 4, tw.z, 3.2, 9, 0x958c7a); solid(tw.x - 2.6, tw.x + 2.6, tw.z - 2.6, tw.z + 2.6, 8.5);
    for (let k = 0; k < 30; k++) { const x = p.x + (Math.random() - 0.5) * 34, z = p.z + (Math.random() - 0.5) * 34; B.box(x, ty(x, z) + 0.2, z, 0.5 + Math.random(), 0.4, 0.4 + Math.random() * 0.6, pick(ST), Math.random() * 6, Math.random() * 0.5); }
    for (const s of [-1, 1]) { const q = loc(p, s * 2.2, 15); B.box(q.x, ty(q.x, q.z) + 2.5, q.z, 1.4, 5, 1.6, 0xa69e8c); }
    B.done('ruins');
    signPost(p, 0, 19, 'KALE KALINTISI', 'Bizans dönemi gözetleme kalesi · Kazı yapmak yasaktır', ['#f0e8d8', '#3a2a1a', '#7a5a3a']);
    const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 0.8), toneMapped: false })); const gp = loc(p, 4, -3); glint.position.set(gp.x, ty(gp.x, gp.z) + 0.35, gp.z); root.add(glint);
    anims.push((dt, t) => { glint.rotation.y += dt * 2; glint.visible = !found && Math.sin(t * 3) > -0.2; });
    let found = false;
    place({ x: gp.x, z: gp.z, r: 2.6, name: 'KALE KALINTISI', icon: 'ruin', col: '#d8c08a', zone: 'BİZANS KALE KALINTISI', zr: 45,
      prompt: () => found ? '<span style="opacity:.75">Toprak eşelenmiş. Burada başka bir şey yok.</span>' : '<b>E</b> Parlayan şeyi eşele',
      act() { if (found) return; found = true; G.money += 750; G.audio.money && G.audio.money(); G.hud.big('BİZANS SİKKELERİ!', 'Müzeye teslim ettin · bulma ödülü ₺750', 'good', 4); } });
  }
  // --- 11) Çoban, köpek ve koyun sürüsü ---
  const sheep = [];
  {
    const p = PL.sheep, g = grp(p, 160);
    const coban = person(g, p.x + 6, p.z + 4, 0.6, { skin: 0xc58c62, shirt: 0x5a4a3a, pants: 0x3a3328, shoes: 0x2a1f18, hair: 0x9a9a9a });
    const staffB = batch(); staffB.cyl(p.x + 6.4, ty(p.x + 6.4, p.z + 4.2) + 0.9, p.z + 4.2, 0.03, 1.8, 0x6a4a2a); staffB.done('staff', false);
    g.vendor = coban; g.calls = ['Hooop, hooop!', 'Karabaş, gel buraya!', 'Koyunlara çarpma ha, sayıyorum!'];
    const sg = (() => { const parts = [[new THREE.SphereGeometry(1, 10, 8), 0xe8e2d4, 0, 0.75, 0, 0.42, 0.36, 0.6], [new THREE.SphereGeometry(1, 8, 6), 0x2a2420, 0, 0.85, 0.62, 0.15, 0.17, 0.22]];
      for (const [a, b] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]]) parts.push([new THREE.CylinderGeometry(1, 1, 1, 5), 0x2a2420, a, 0.22, b, 0.045, 0.44, 0.045]);
      return mergeGeometries(parts.map(([g0, c, x, y, z, sx, sy, sz]) => { const q = g0.toNonIndexed(); q.deleteAttribute('uv'); q.scale(sx, sy, sz); q.translate(x, y, z); const n = q.attributes.position.count, cc = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; })); })();
    const im = new THREE.InstancedMesh(sg, TREEMAT, 22); im.castShadow = true; im.frustumCulled = false; root.add(im);
    for (let k = 0; k < 22; k++) { const a = rnd() * 6.28, d = rnd() * 30; sheep.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, yaw: rnd() * 6.28, tx: 0, tz: 0, wait: rnd() * 4, s: 0.85 + rnd() * 0.3 }); }
    const dog = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 }), 1); root.add(dog); dog.frustumCulled = false;
    const m4 = new THREE.Matrix4(); const dogS = { x: p.x, z: p.z, a: 0 };
    anims.push((dt, t, near, pp) => {
      if (Math.hypot(pp.x - p.x, pp.z - p.z) > 260) return;
      for (const s of sheep) {
        const dpx = s.x - pp.x, dpz = s.z - pp.z, dp = Math.hypot(dpx, dpz);
        let sp = 0;
        if (dp < 6) { s.tx = s.x + dpx / dp * 10; s.tz = s.z + dpz / dp * 10; s.wait = 0; sp = 2.6; }
        else if (s.wait > 0) s.wait -= dt;
        else { if (!s.tx || Math.hypot(s.tx - s.x, s.tz - s.z) < 0.5) { const a = Math.random() * 6.28, d = Math.random() * 34; s.tx = p.x + Math.cos(a) * d; s.tz = p.z + Math.sin(a) * d; s.wait = 2 + Math.random() * 6; } sp = 0.6; }
        if (sp && s.tx) { const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); if (d > 0.3) { const want = Math.atan2(dx, dz); let dy = want - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * Math.min(1, dt * 4); s.x += Math.sin(s.yaw) * sp * dt; s.z += Math.cos(s.yaw) * sp * dt; } }
        const bob = sp > 1 ? Math.abs(Math.sin(t * 12 + s.s * 9)) * 0.08 : 0;
        E.set(0, s.yaw, 0); Q.setFromEuler(E); m4.compose(P3.set(s.x, ty(s.x, s.z) + bob, s.z), Q, S3.set(s.s, s.s, s.s)); im.setMatrixAt(sheep.indexOf(s), m4);
      }
      im.instanceMatrix.needsUpdate = true;
      dogS.a += dt * 0.7; const dx = p.x + Math.cos(dogS.a) * 38, dz = p.z + Math.sin(dogS.a) * 38;
      E.set(0, dogS.a + Math.PI, 0); Q.setFromEuler(E); m4.compose(P3.set(dx, ty(dx, dz) + Math.abs(Math.sin(t * 14)) * 0.08, dz), Q, S3.set(0.55, 0.6, 0.75)); dog.setMatrixAt(0, m4); dog.instanceMatrix.needsUpdate = true;
    });
    const WISE = ['"Acele işe şeytan karışır evlat. Koyun bile bilir bunu."', '"Şehirde herkes koşuyor; burada sadece rüzgâr koşar."', '"Kalede bir şey parlıyor geceleri. Ben karışmam."', '"Havaalanındaki pilotlar koyunlarımı korkutuyor, sen söyle onlara."', '"Kurt mu? Kurtköy\'ün adı boşuna değil…"'];
    let n = 0;
    place({ x: p.x + 6, z: p.z + 5, r: 3.2, name: 'ÇOBAN · KOYUN SÜRÜSÜ', icon: 'sheep', col: '#e8e2d4', zone: 'AYDOS DERESİ · OTLAK', zr: 70,
      prompt: () => '<b>E</b> Çobanla sohbet et', act() { G.hud.toast('ÇOBAN HASAN', WISE[n++ % WISE.length], ''); say('Gel otur şöyle, ayran var.', coban.root.position); } });
  }

  /* ================= HAVAALANLARI ================= */
  function windsock(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
    const t = texCanvas(128, 32, (c, w, h) => { for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#f2f2f2' : '#ff5a10'; c.fillRect(k * w / 5, 0, w / 5 + 1, h); } });
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 2.8, 12, 1, true), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.8 }));
    sock.geometry.rotateZ(Math.PI / 2); sock.geometry.translate(1.45, 0, 0); g.add(sock);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 14), new THREE.MeshStandardMaterial({ color: 0x777777 })); ring.rotation.y = Math.PI / 2; g.add(ring);
    anims.push((dt, t2) => { g.rotation.y = WIND_YAW - Math.PI / 2 + Math.sin(t2 * 0.7 + x) * 0.12; sock.rotation.z = -0.12 - Math.sin(t2 * 1.3 + z) * 0.08; sock.rotation.x = Math.sin(t2 * 5 + x) * 0.05; });
  }
  // rüzgâr: güneyden (denizden) kuzeye esiyor — yamaç paraşütü için ideal
  const WIND = new V3(0.25, 0, -0.97).normalize(), WIND_YAW = Math.atan2(WIND.x, WIND.z);
  function propPlane(color, stripe, x, y, z, ry, bi = false) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
    const B = batch(), m = (c) => c;
    const fus = new THREE.LatheGeometry([[0, -3.6], [0.32, -3.4], [0.5, -2.2], [0.62, -0.6], [0.66, 0.6], [0.6, 1.4], [0.45, 1.9], [0.0, 2.0]].map(([r, h]) => new THREE.Vector2(r, h)), 12);
    fus.rotateX(Math.PI / 2);
    B.geo(fus, m(color), 0, 1.35, 0, 0, 0, 0, 1, 1, 1);
    B.box(0, 1.35, 0.3, 1.3, 0.12, 0.12, stripe); B.box(0, 1.6, 0.6, 0.95, 0.55, 1.4, 0x2a3a4a);             // şerit, kabin camı
    if (bi) { B.box(0, 2.45, 0.6, 9, 0.12, 1.4, color); B.box(0, 1.0, 0.7, 8.4, 0.12, 1.3, color); for (const s of [-3.2, 3.2]) B.box(s, 1.72, 0.65, 0.07, 1.4, 0.07, 0x3a3a3a); }
    else { B.box(0, 2.1, 0.5, 10.4, 0.12, 1.5, color); for (const s of [-1, 1]) B.box(s * 1.8, 1.65, 0.5, 0.06, 1.0, 0.06, 0x9a9a9a, 0, 0, s * 0.9); B.box(s3(4.9), 2.1, 0.5, 0.4, 0.13, 1.5, stripe); B.box(-4.9, 2.1, 0.5, 0.4, 0.13, 1.5, stripe); }
    B.box(0, 1.5, -3.25, 3.4, 0.08, 0.9, color); B.box(0, 2.15, -3.3, 0.08, 1.4, 1.1, color); B.box(0, 2.4, -3.45, 0.1, 0.5, 0.6, stripe);
    for (const s of [-1, 1]) { B.cyl(s * 1.0, 0.32, 0.9, 0.32, 0.18, 0x1a1a1a, 0, 0, Math.PI / 2); B.box(s * 0.75, 0.75, 0.9, 0.06, 0.8, 0.08, 0x9a9a9a, 0, 0, -s * 0.5); }
    B.cyl(0, 0.2, -3.3, 0.15, 0.1, 0x1a1a1a, 0, 0, Math.PI / 2);
    const [mesh] = B.done('plane'); mesh.removeFromParent(); g.add(mesh);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); prop.position.set(0, 1.35, 2.08); g.add(prop);
    return { g, prop };
  }
  function s3(v) { return v; }
  const planes = [];
  {
    // --- TEPE HAVAALANI (asfalt, 760 m, 09/27) ---
    const L = RWY.x1 - RWY.x0, y = RWY.h;
    const t = texCanvas(2048, 96, (x, w, h) => {
      x.fillStyle = '#3d3f43'; x.fillRect(0, 0, w, h);
      for (let k = 0; k < 6000; k++) { const v = 45 + Math.random() * 40 | 0; x.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2); }
      for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(20,20,22,0.35)'; x.fillRect(60 + Math.random() * 260, 30 + Math.random() * 36, 30 + Math.random() * 80, 3); x.fillRect(w - 320 + Math.random() * 260, 30 + Math.random() * 36, 30 + Math.random() * 80, 3); }   // teker izleri
      x.fillStyle = '#e6e6e0'; x.fillRect(0, 4, w, 2); x.fillRect(0, h - 6, w, 2);
      for (let k = 150; k < w - 150; k += 46) x.fillRect(k, h / 2 - 1.5, 24, 3);
      for (const [x0, sg] of [[10, 1], [w - 10, -1]]) { for (let k = 0; k < 6; k++) x.fillRect(sg > 0 ? x0 : x0 - 34, 10 + k * 13 + (k >= 3 ? 8 : 0), 34, 7); }
      for (const [x0, sg] of [[200, 1], [w - 200, -1]]) { x.fillRect(sg > 0 ? x0 : x0 - 60, 20, 60, 10); x.fillRect(sg > 0 ? x0 : x0 - 60, h - 30, 60, 10); }
      x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.translate(90, h / 2); x.rotate(Math.PI / 2); x.fillText('09', 0, 0); x.restore();
      x.save(); x.translate(w - 90, h / 2); x.rotate(-Math.PI / 2); x.fillText('27', 0, 0); x.restore();
    });
    t.anisotropy = 8;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(L, RWY.w), new THREE.MeshStandardMaterial({ map: t, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    rw.rotation.x = -Math.PI / 2; rw.position.set((RWY.x0 + RWY.x1) / 2, y + 0.05, RWY.z); rw.receiveShadow = true; root.add(rw);
    const apr = new THREE.Mesh(new THREE.PlaneGeometry(230, 46), new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.9, map: concreteTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    apr.rotation.x = -Math.PI / 2; apr.position.set(540, y + 0.04, RWY.z + 40); apr.receiveShadow = true; root.add(apr);
    const twy = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), apr.material); twy.rotation.x = -Math.PI / 2; twy.position.set(520, y + 0.045, RWY.z + 22); root.add(twy);
    const B = batch();
    for (let xx = RWY.x0 + 5; xx <= RWY.x1 - 5; xx += 30) for (const zz of [RWY.z - RWY.w / 2 - 1, RWY.z + RWY.w / 2 + 1]) { B.cyl(xx, y + 0.18, zz, 0.08, 0.36, 0x2a2a2a, 0, 0, 0, 's'); B.lamp(xx, y + 0.4, zz, 0.14, [2.6, 2.3, 1.5]); }
    for (let k = -6; k <= 6; k++) { B.lamp(RWY.x0 - 1, y + 0.25, RWY.z + k * 2.2, 0.15, [0.2, 2.8, 0.6]); B.lamp(RWY.x1 + 1, y + 0.25, RWY.z + k * 2.2, 0.15, [2.8, 0.2, 0.15]); }
    for (let k = 1; k <= 6; k++) B.lamp(RWY.x0 - 6 - k * 14, ty(RWY.x0 - 6 - k * 14, RWY.z) + 1.0, RWY.z, 0.22, [2.8, 2.6, 2.0]);   // yaklaşma ışıkları
    for (let k = 1; k <= 6; k++) { const x = RWY.x0 - 6 - k * 14; B.cyl(x, ty(x, RWY.z) + 0.5, RWY.z, 0.06, 1.0, 0x5a5a5a); }
    for (let k = 0; k < 4; k++) B.lamp(RWY.x0 + 160, y + 0.35, RWY.z - RWY.w / 2 - 10 - k * 3, 0.16, k < 2 ? [2.8, 0.2, 0.15] : [2.6, 2.6, 2.4]);   // PAPI
    // kule
    const TX = 452, TZ = RWY.z + 54;
    B.box(TX, y + 6, TZ, 4.2, 12, 4.2, 0xdedbd2); B.box(TX, y + 13.4, TZ, 6, 2.8, 6, 0x2a3a4a); B.box(TX, y + 15, TZ, 6.6, 0.4, 6.6, 0x4a4a4a); B.cyl(TX, y + 16.2, TZ, 0.08, 2.2, 0x9a9a9a);
    B.box(TX + 12, y + 2, TZ + 2, 16, 4, 8, 0xe8e4da); B.box(TX + 12, y + 4.15, TZ + 2, 16.6, 0.3, 8.6, 0x5a5a5a); B.box(TX + 12, y + 2.1, TZ - 2.02, 12, 1.4, 0.06, 0x2a3a4a); B.lamp(TX + 12, y + 2.1, TZ - 2.06, 0.6, [1.6, 1.4, 1.0]);
    // hangar (yarım silindir), kapısı piste bakar
    const HX = 600, HZ = RWY.z + 50;
    B.geo(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true, -Math.PI / 2, Math.PI), 0x9aa0a6, HX, y, HZ, 0, Math.PI / 2, 0, 12, 26, 9);
    B.box(HX, y + 4.5, HZ + 13, 24, 9, 0.3, 0x8a9096); B.box(HX - 9, y + 3.5, HZ - 13, 6, 7, 0.3, 0x8a9096); B.box(HX + 9, y + 3.5, HZ - 13, 6, 7, 0.3, 0x8a9096);
    B.box(HX, y + 0.03, HZ, 23, 0.06, 25.5, 0x6a6a66);
    B.lamp(HX, y + 8.2, HZ - 12.5, 0.35, [2.6, 2.4, 2.0]);
    // yakıt tankeri
    B.box(500, y + 1.1, RWY.z + 58, 2.4, 1.6, 6, 0xe8e0c8); B.box(500, y + 1.2, RWY.z + 54, 2.3, 1.8, 2, 0xc8281e); for (const s of [-1, 1]) for (const zz of [53.6, 59.6]) B.cyl(500 + s * 1.15, y + 0.45, RWY.z + zz, 0.45, 0.3, 0x1a1a1a, 0, 0, Math.PI / 2);
    // helipad
    const HPX = 640, HPZ = RWY.z + 30; B.cyl(HPX, y + 0.06, HPZ, 9, 0.06, 0x6a6c70, 0, 0, 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; B.lamp(HPX + Math.cos(a) * 9, y + 0.15, HPZ + Math.sin(a) * 9, 0.12, [2.6, 2.4, 0.4]); }
    B.done('airport');
    const hT = texCanvas(256, 256, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = '#f0f0f0'; x.lineWidth = 14; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.stroke(); x.fillStyle = '#f0f0f0'; x.font = 'bold 150px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', 128, 136); });
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: hT, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); hm.rotation.x = -Math.PI / 2; hm.position.set(HPX, y + 0.13, HPZ); root.add(hm);
    solid(TX - 2.1, TX + 2.1, TZ - 2.1, TZ + 2.1, 15.2); solid(TX + 4, TX + 20, TZ - 2, TZ + 6, 4.3);
    solid(HX - 12, HX + 12, HZ + 12.8, HZ + 13.4, 9); solid(HX - 12.6, HX - 11.4, HZ - 13, HZ + 13, 7); solid(HX + 11.4, HX + 12.6, HZ - 13, HZ + 13, 7);
    solid(498.6, 501.4, RWY.z + 53, RWY.z + 61, 2.2);
    const bcn = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.2), toneMapped: false })); bcn.position.set(TX, y + 17.4, TZ); root.add(bcn);
    const bcn2 = bcn.clone(); bcn2.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 3, 0.8), toneMapped: false }); bcn.add(bcn2); bcn2.position.set(0, 0, 0); bcn2.rotation.y = Math.PI;
    anims.push((dt) => { bcn.rotation.y += dt * 3; });
    sign('TEPE HAVAALANI', 'Pist 09/27 · 760 m · Sivil havacılık', TX + 12, y + 5.1, TZ - 2.1, Math.PI, 9, 1.4, '#ffffff', '#123050', '#1d4f91');
    windsock(RWY.x0 + 40, y + 6, RWY.z - 30); windsock(RWY.x1 - 40, y + 6, RWY.z - 30);
    { const B2 = batch(); for (const xx of [RWY.x0 + 40, RWY.x1 - 40]) B2.cyl(xx, y + 3, RWY.z - 30, 0.06, 6, 0xd0d0d0); B2.done('wsPoles', false); }
    planes.push(propPlane(0xf3f3f1, 0x1d4f91, 520, y, RWY.z + 44, Math.PI));
    planes.push(propPlane(0xc8281e, 0xf2f2f2, HX - 3, y, HZ + 2, Math.PI + 0.1));
    RWY.apron = { x: 540, z: RWY.z + 40 }; RWY.heli = { x: HPX, z: HPZ }; RWY.tower = { x: TX, z: TZ };
    const g = grp({ x: TX + 6, z: TZ - 4 }); const kuleci = person(g, TX + 6, TZ - 4.5, Math.PI, { skin: pick(SKIN), shirt: 0x1d4f91, pants: 0x1a1a1a, shoes: 0x111111, hair: 0x2b1a10 });
    const mech = person(g, HX + 3, HZ - 5, Math.PI * 0.8, { skin: pick(SKIN), shirt: 0xe07a1a, pants: 0x2a3a5a, shoes: 0x111111, hair: 0x1a1a1a });
    g.vendor = mech; g.calls = ['Motoru bir daha dinle, tık tık yapıyor.', 'Yağ değişimi zamanı geldi.', 'Pervaneye dokunma!'];
    const TALK = ['Kule: "Tepe Kule, rüzgâr 180 derece 6 knot, pist 09 kullanımda."', 'Kule: "F-16 mi? Burası sivil meydan kardeşim, ama acil durumda kimseyi geri çevirmeyiz."', 'Kule: "Pisti tepeyi tıraşlayarak yaptılar. İnişte yokuş yok, merak etme."', 'Kule: "Helikopter pisti hangarın yanında. Ambulans helikopterleri de yakıt alır burada."'];
    let n = 0;
    place({ x: TX + 6, z: TZ - 3.5, r: 3.4, name: 'TEPE HAVAALANI', icon: 'plane', col: '#9fd0ff', zone: 'TEPE HAVAALANI · KULE', zr: 30,
      prompt: () => '<b>E</b> Kuleyle konuş', act() { G.hud.toast('📡 TEPE KULE', TALK[n++ % TALK.length], ''); } });
    place({ x: 520, z: RWY.z + 47, r: 4, name: 'PERVANELİ UÇAK', icon: 'plane', col: '#9fd0ff', zone: 'TEPE HAVAALANI · APRON', nomap: true,
      prompt: () => null, act() { planes[0].spin = 6; G.hud.toast('PİLOT EMRE', '"Sabah gel, Adalar üzerinde tur atarız. Şimdilik motoru ısıtıyorum." Pervane döndü!', ''); } });
  }
  {
    // --- ÇAYIR PİSTİ (çim, 340 m, 18/36) ---
    const y = GRS.h, B = batch();
    for (let xx = GRS.x0 + 5; xx <= GRS.x1 - 5; xx += 30) for (const s of [-1, 1]) { B.box(xx, y + 0.12, GRS.z + s * (GRS.w / 2), 0.9, 0.24, 0.9, 0xf2f2f2); }
    for (const xx of [GRS.x0 + 2, GRS.x1 - 2]) for (let k = -3; k <= 3; k++) B.box(xx, y + 0.1, GRS.z + k * 3, 0.6, 0.2, 1.8, 0xf2f2f2);
    const sh = PL.shed, sy = ty(sh.x, sh.z);
    B.box(sh.x, sy + 1.6, sh.z, 8, 3.2, 6, 0x8a6a48, sh.ry); B.geo(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0x4a4a4a, sh.x, sy + 3.2, sh.z, sh.ry, 0, 0, 6, 1.4, 4.6);
    for (let k = 0; k < 8; k++) { const x = sh.x - 6 + (k % 4) * 1.7, z = sh.z + 6 + Math.floor(k / 4) * 1.8; B.cyl(x, ty(x, z) + 0.6, z, 0.6, 1.2, 0xc8a85a, 0, 0, Math.PI / 2); }   // saman balyaları
    B.cyl(GRS.x0 + 40, y + 3, GRS.z - 24, 0.06, 6, 0xd0d0d0);
    B.done('grass'); solidR(sh.x, sh.z, 8, 6, sh.ry, 3.4);
    windsock(GRS.x0 + 40, y + 6, GRS.z - 24);
    sign('ÇAYIR PİSTİ', 'Ultralight & tarım uçakları kulübü · 09/27', sh.x, sy + 2.2, sh.z + 3.02, 0, 6, 1.4, '#f6f2e2', '#2a3a1a', '#5a7a32');
    planes.push(propPlane(0xf2c200, 0x2a2a2a, -610, y, GRS.z - 24, Math.PI / 2 + 0.3, true));
    const g = grp(sh); const baskan = person(g, sh.x + 4, sh.z + 2, sh.ry, OLD());
    const TALK = ['Kulüp başkanı: "Bu pisti biz elle düzledik, taşını tek tek topladık."', 'Kulüp başkanı: "Sarı çift kanatlı 1970 model, hâlâ ilaçlama yapar."', 'Kulüp başkanı: "Yamaç paraşütçüleri buraya iner bazen, çim yumuşak."'];
    let n = 0;
    place({ x: sh.x + 4.5, z: sh.z + 2, r: 3.2, name: 'ÇAYIR PİSTİ', icon: 'grass', col: '#a8d86a', zone: 'ÇAYIR PİSTİ · ULTRALIGHT KULÜBÜ', zr: 30,
      prompt: () => '<b>E</b> Kulüp başkanıyla konuş', act() { G.hud.toast('ÇAYIR PİSTİ', TALK[n++ % TALK.length], ''); planes[2].spin = 4; } });
  }

  /* ================= gökte süzülen yamaç paraşütçüleri (dekor) ================= */
  const npcGliders = [];
  function canopy(c1, c2) {
    const g = new THREE.Group(), B = batch();
    for (let k = 0; k < 11; k++) { const a = (k - 5) / 5 * 0.95, x = Math.sin(a) * 4.6, y = Math.cos(a) * 4.6; B.box(x, y, 0, 0.88, 0.16, 1.7 - Math.abs(k - 5) * 0.08, k % 2 ? c1 : c2, 0, 0, -a); }
    const [m] = B.done('canopy', true); m.removeFromParent(); g.add(m);
    const lp = []; for (let k = 0; k < 11; k += 2) { const a = (k - 5) / 5 * 0.95; lp.push(0, 0.3, 0, Math.sin(a) * 4.6, Math.cos(a) * 4.6 - 0.1, 0.3); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x333333 })));
    root.add(g); return g;
  }
  for (const [cx, cz, r, h, c1, c2] of [[-380, -760, 70, 95, 0xe8461a, 0xf2c200], [-200, -820, 90, 120, 0x1d6fd8, 0xf2f2f2]]) {
    const g = canopy(c1, c2); const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a2a3a })); pil.position.y = -0.3; g.add(pil);
    npcGliders.push({ g, cx, cz, r, h, a: rnd() * 6 });
  }
  const myCanopy = canopy(0x1aa0a0, 0xf2f2f2); myCanopy.visible = false;

  /* ================= süzülme (oyuncu) ================= */
  function startGlide(p, yaw, y) {
    const P = G.player;
    glide = { pos: new V3(p.x, y, p.z), yaw, sp: 9, vy: 0, bank: 0, t: 0, land: 0 };
    P.sitAt = { root: glide.pos.clone(), rot: yaw, hills: 'glide' };
    myCanopy.visible = true; G.hud.toast('YAMAÇ PARAŞÜTÜ', 'A/D dön · W hızlan (çok alçalırsın) · S fren · yamaçlarda rüzgâr seni yükseltir.', 'good');
  }
  function endGlide(msg, cls = '') {
    const P = G.player, gp = glide.pos, fl = G.floorAt ? G.floorAt(gp.x, gp.z, gp.y) : 0;
    P.sitAt = null; P.h.post = null; P.pos.set(gp.x, Math.max(fl, gp.z > SEA - 1 ? 0 : fl), gp.z); P.vy = 0; P.vel.set(0, 0, 0); P.yaw = glide.yaw; P.root.rotation.set(0, glide.yaw, 0); P.h.play('Idle', 0.2);
    if (gp.z > SEA - 1) { P.pos.z = SEA - 3; P.pos.y = 0; }
    myCanopy.visible = false; G.player.root.visible = true; glide = null; if (msg) G.hud.toast('YAMAÇ PARAŞÜTÜ', msg, cls);
  }
  const THERMALS = [[-420, -950, 60, 2.4], [60, -830, 45, 1.8], [-130, -600, 40, 1.4], [800, -1080, 60, 2.0], [-170, -605, 18, 1.6], [-60, -120, 50, 1.2]];   // [x,z,r,kaldırma] — mangal dumanı da hafif termik
  function glideUpdate(dt) {
    const g = glide, I = G.input, P = G.player;
    if (P.dead) { endGlide(); return; }
    g.t += dt;
    const turn = (I.k('KeyA') ? 1 : 0) - (I.k('KeyD') ? 1 : 0), fast = I.k('KeyW'), slow = I.k('KeyS');
    g.bank = lerp(g.bank, turn * 0.35, 1 - Math.exp(-3 * dt)); g.yaw += g.bank * 1.7 * dt;
    const tsp = fast ? 13.5 : slow ? 7.5 : 10.5, sink = fast ? 2.1 : slow ? 1.05 : 1.25;
    g.sp = lerp(g.sp, tsp, 1 - Math.exp(-1.2 * dt));
    const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
    // yamaç (rüzgâr yönünde yükselen arazi) ve termik kaldırması
    const hx = ty(g.pos.x, g.pos.z), agl = g.pos.y - hx;
    let lift = 0;
    if (agl < 90 && agl > 1) { const e = 8, gx = (ty(g.pos.x + e, g.pos.z) - ty(g.pos.x - e, g.pos.z)) / (2 * e), gz = (ty(g.pos.x, g.pos.z + e) - ty(g.pos.x, g.pos.z - e)) / (2 * e); lift += clamp((gx * WIND.x + gz * WIND.z) * 5, 0, 1.8) * (1 - agl / 90); }
    for (const [x, z, r, k] of THERMALS) { const d = Math.hypot(g.pos.x - x, g.pos.z - z); if (d < r) lift += k * (1 - d / r); }
    g.vy = lerp(g.vy, -sink + lift - Math.abs(g.bank) * 0.8, 1 - Math.exp(-1.5 * dt));
    g.pos.x += (fx * g.sp + WIND.x * 2.2) * dt; g.pos.z += (fz * g.sp + WIND.z * 2.2) * dt; g.pos.y += g.vy * dt;
    const fl = G.floorAt ? G.floorAt(g.pos.x, g.pos.z, g.pos.y) : 0;
    // çatı: üstünden sıyırarak geç (çatıdan yükselen sıcak hava); duvar: çarpma → yere düş
    const top = W.raycast(_o.set(g.pos.x, g.pos.y + 0.5, g.pos.z), _dn, 3.5);
    if (top < 3.5 && g.t > 1) { g.pos.y += (3.5 - top) * Math.min(1, dt * 6); g.vy = Math.max(g.vy, 0.2); }
    for (const b of bounds) b.broken = true;
    const hit = g.t > 1 && W.collideCircle(_o.set(g.pos.x, 0, g.pos.z), 0.5, g.pos.y - 0.6, 1.2);
    for (const b of bounds) b.broken = false;
    if (hit) { P.hurt && P.hurt(18); g.pos.x = _o.x + hit.nx * 0.6; g.pos.z = _o.z + hit.nz * 0.6; g.pos.y = G.floorAt ? G.floorAt(g.pos.x, g.pos.z, 0) : 0; endGlide('Paraşüt bir binaya çarptı! Yere düştün.', 'bad'); return; }
    if (g.pos.z > SEA - 1 && g.pos.y < 0.6) { endGlide('Denize indin! Islak ama sağ salim kıyıya çıktın.', 'bad'); return; }
    if (g.pos.y - fl < 0.15 && g.t > 0.8) { const hard = g.vy < -2.4 || g.sp > 12.5; if (hard) P.hurt && P.hurt(8); g.pos.y = fl; endGlide(hard ? 'Sert iniş! Dizlerin biraz acıdı.' : 'Mükemmel iniş! Yamaç paraşütü ustası.', hard ? 'bad' : 'good'); return; }
    // harita sınırı: otomatik olarak içeri dön
    if (Math.abs(g.pos.x) > 860 || g.pos.z < -1150 || (g.pos.z > -430 && Math.abs(g.pos.x) > 405)) { const want = Math.atan2(-g.pos.x, -300 - g.pos.z); let d = want - g.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += clamp(d, -1, 1) * dt * 1.2; }
    P.pos.copy(g.pos); P.sitAt.root.set(g.pos.x, g.pos.y - 0.55, g.pos.z); P.sitAt.rot = g.yaw; P.yaw = g.yaw;
    P.root.position.copy(P.sitAt.root); P.root.rotation.set(0, g.yaw, 0);
    myCanopy.position.set(g.pos.x, g.pos.y + 0.3, g.pos.z); myCanopy.rotation.set(0, g.yaw, -g.bank * 0.6, 'YXZ');
    g.hud = (`<b>YAMAÇ PARAŞÜTÜ</b> · İrtifa ${Math.round(agl > 0 ? agl : g.pos.y)} m · ${Math.round(g.sp * 3.6)} km/s · ${g.vy >= 0 ? '<span style="color:#5fd38a">▲ ' + g.vy.toFixed(1) + ' m/s</span>' : '▼ ' + (-g.vy).toFixed(1) + ' m/s'} · A/D dön · W/S hız`);
  }
  const _o = new V3(), _dn = new V3(0, -1, 0), bounds = W.colliders.filter((b) => b.tag === 'bound');

  /* ================= dürbün katmanı ================= */
  const lens = document.createElement('div');
  lens.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none;display:none';
  lens.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><mask id="hlens"><rect x="-50" y="-50" width="260" height="190" fill="white"/><circle cx="64" cy="45" r="30" fill="black"/><circle cx="96" cy="45" r="30" fill="black"/></mask><radialGradient id="hvig"><stop offset="0.8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient></defs><rect x="-50" y="-50" width="260" height="190" fill="#000" mask="url(#hlens)"/><line x1="80" y1="41" x2="80" y2="49" stroke="#9fd0ff" stroke-width="0.15" opacity="0.6"/><line x1="76" y1="45" x2="84" y2="45" stroke="#9fd0ff" stroke-width="0.15" opacity="0.6"/></svg><div style="position:absolute;left:50%;bottom:9vh;transform:translateX(-50%);font:700 14px Rajdhani,Arial;color:#cfe8ff;letter-spacing:.12em;text-shadow:0 0 6px #000">DÜRBÜN · fare: bak · tekerlek / W-S: yakınlaştır · E: bırak</div>';
  document.body.appendChild(lens);
  function endBinoc() { const P = G.player; binoc = null; P.sitAt = null; P.root.visible = true; lens.style.display = 'none'; G.camera.fov = 60; G.camera.updateProjectionMatrix(); }

  /* ================= konuşma balonu ================= */
  const bubble = document.createElement('div'); bubble.style.cssText = 'position:fixed;z-index:22;pointer-events:none;padding:4px 9px;border-radius:9px;background:rgba(10,14,22,.78);color:#e8f6ff;font:600 13px Rajdhani,Arial,sans-serif;transform:translate(-50%,-100%);display:none;white-space:nowrap;border:1px solid rgba(255,255,255,.15)';
  document.body.appendChild(bubble);
  let bubbleT = 0, bubbleAt = null; const _bp = new V3();

  /* ================= kancalar: etkileşim, güncelleme, kamera ================= */
  function interact(pos, pressE) {
    const P = G.player;
    if (glide) return glide.hud || null;
    if (binoc) { if (pressE) endBinoc(); return '<b>E</b> Dürbünü bırak'; }
    if (P.sitAt && P.sitAt.hills === 'tea') { if (pressE || G.t > P.sitAt.until || G.input.k('KeyW')) { const q = loc(PL.tea, 3, 2); P.sitAt = null; P.h.post = null; P.pos.set(q.x, ty(q.x, q.z), q.z); P.h.play('Idle', 0.2); } return '<b>E</b> Kalk · <span style="opacity:.7">Çayını yudumla, manzarayı izle</span>'; }
    if (!inHills(pos.x, pos.z) && pos.z > -440) return null;
    for (const p of PLACES) {
      if (Math.hypot(p.x - pos.x, p.z - pos.z) > p.r) continue;
      if (Math.abs(ty(p.x, p.z) - pos.y) > 4) continue;
      const pr = p.prompt(); if (pr == null) continue;   // istemi olmayan (ör. binilebilir uçak) aracı sisteme bırak
      if (pressE) { p.act(); return null; }
      return pr;
    }
    return null;
  }
  const _wasNear = new Set(); let tileT = 0;
  function update(dt) {
    const P = G.player, t = G.t, pp = P.craft ? P.craft.pos : P.vehicle ? P.vehicle.pos : P.pos;
    if (glide) glideUpdate(dt);
    if (binoc && P.dead) endBinoc();
    // insan grupları: yakındayken görünür/animasyonlu
    for (const g of groups) {
      const d = Math.hypot(g.c.x - pp.x, g.c.z - pp.z), vis = d < g.r && !G.inHospital;
      if (vis !== g.vis) { g.vis = vis; for (const h of g.hs) h.root.visible = vis; for (const o of g.props) o.visible = vis; }
      if (!vis) continue;
      for (const h of g.anim) h.update(dt);
      if (g.vendor && d < 20 && bubbleT <= 0) { g.callT = (g.callT ?? 2) - dt; if (g.callT <= 0) { g.callT = 10 + Math.random() * 10; say(pick(g.calls), g.vendor.root.position); } }
    }
    const nearAny = pp.z < -380;
    tileT -= dt; if (tileT <= 0) { tileT = 0.4; const cp = G.camera.position, far = (P.craft ? 1100 : 720); for (const t of treeTiles) t.m.visible = Math.hypot(t.c.x - cp.x, t.c.z - cp.z) - t.r < far; }
    for (const a of anims) a(dt, t, nearAny, pp);
    GLOWMAT.color.setScalar(0.3 + 0.7 * clamp((U.uNight.value - 0.1) / 0.6, 0, 1));
    for (let k = 0; k < mastLights.length; k++) mastLights[k].visible = Math.sin(t * 3.1 + k * 0.4) > 0.1;
    for (const pl of planes) if (pl.spin) { pl.prop.rotation.z += dt * pl.spin * 6; pl.spin = Math.max(0, pl.spin - dt * 0.15); }
    for (const n of npcGliders) { n.a += dt * 0.11; const x = n.cx + Math.cos(n.a) * n.r, z = n.cz + Math.sin(n.a) * n.r; n.g.position.set(x, ty(n.cx, n.cz) + n.h + Math.sin(n.a * 2.3) * 8, z); n.g.rotation.set(0, n.a + Math.PI, 0.25, 'YXZ'); }
    // duman: mangal, saç, semaver, köy bacaları
    if (G.fx && pp.z < -380) {
      for (const [s, kind] of smokeSrc) { if (s.distanceToSquared(pp) > 160 * 160) continue; if (Math.random() < dt * (kind === 'mangal' ? 14 : 6)) G.fx.emitN({ x: s.x + (Math.random() - 0.5) * 0.4, y: s.y, z: s.z + (Math.random() - 0.5) * 0.3, vx: WIND.x * 0.5 + (Math.random() - 0.5) * 0.2, vy: 0.7 + Math.random() * 0.4, vz: WIND.z * 0.5, max: kind === 'mangal' ? 3.2 : 2.2, size: 0.25, grow: 1.6, r: 0.62, g: 0.6, b: 0.58, a: 0.22, drag: 0.6 }); if (kind === 'mangal' && Math.random() < dt * 8) G.fx.emitA && G.fx.emitA({ x: s.x, y: s.y - 0.1, z: s.z, vx: (Math.random() - 0.5) * 0.6, vy: 1.2 + Math.random(), vz: (Math.random() - 0.5) * 0.6, max: 0.8, size: 0.04, r: 3, g: 1.2, b: 0.2, grav: -0.5 }); }
      for (const c of G._hillChimneys || []) if (c.distanceToSquared(pp) < 140 * 140 && Math.random() < dt * 2.5) G.fx.emitN({ x: c.x, y: c.y, z: c.z, vx: WIND.x * 0.6, vy: 0.6, vz: WIND.z * 0.6, max: 3.5, size: 0.35, grow: 1.8, r: 0.55, g: 0.55, b: 0.56, a: 0.16, drag: 0.4 });
    }
    // konuşma balonu
    if (bubbleT > 0 && bubbleAt) {
      bubbleT -= dt; _bp.copy(bubbleAt); _bp.y += 2.05; _bp.project(G.camera);
      if (_bp.z < 1 && Math.abs(_bp.x) < 1 && Math.abs(_bp.y) < 1 && !G.modal && !binoc) { bubble.style.display = 'block'; bubble.style.left = (_bp.x * 0.5 + 0.5) * innerWidth + 'px'; bubble.style.top = (-_bp.y * 0.5 + 0.5) * innerHeight + 'px'; } else bubble.style.display = 'none';
      if (bubbleT <= 0) bubble.style.display = 'none';
    }
    // craft.js bir oluşturma API'si sunarsa: tepe havaalanına uçak/helikopter
    if (!api.craftsSpawned && G.crafts && typeof G.crafts.make === 'function') {
      api.craftsSpawned = true;
      try { G.crafts.make('jet', RWY.x0 + 70, RWY.z, Math.PI / 2, { y: RWY.h, name: 'F-16 · TEPE HAVAALANI' }); G.crafts.make('heli', RWY.heli.x, RWY.heli.z, Math.PI, { y: RWY.h, name: 'SİVİL HELİKOPTER' });
        // pervaneli uçak: dekor değil, uçulabilir (hafif, yavaş; ~26 m/s'de kalkar)
        { const pp = planes[0]; const pc = G.crafts.make('jet', pp.g.position.x, pp.g.position.z, pp.g.rotation.y, { y: pp.g.position.y, name: 'PERVANELİ UÇAK', model: { root: pp.g }, def: { name: 'PERVANELİ UÇAK', crime: 1, enterR: 5, L: 8, B: 10, cam: [13, 4], phys: { m: 1100, S: 16, T: 3400 } } }); pc.propMesh = pp.prop; } } catch (e) { console.warn('hills: craft spawn', e); }
    }
  }
  const _cf = new V3(), _ct = new V3();
  function camera(dt, camPos, camTgt, camera, I) {
    if (api.debugCam) { const d = api.debugCam; camera.up.set(0, 1, 0); camera.position.set(...d.pos); camPos.copy(camera.position); camTgt.set(...d.tgt); camera.lookAt(camTgt); camera.fov = d.fov || 60; camera.near = 0.3; camera.updateProjectionMatrix(); return true; }
    if (binoc) {
      const b = binoc, k = b.fov / 60;
      b.yaw -= I.mdx * 0.0022 * k; b.pitch = clamp(b.pitch - I.mdy * 0.0022 * k, -0.9, 0.6);
      if (I.wheel) b.fov = clamp(b.fov * (1 + I.wheel * 0.12), 3, 50);
      if (I.k('KeyW')) b.fov = clamp(b.fov * (1 - dt * 1.2), 3, 50); if (I.k('KeyS')) b.fov = clamp(b.fov * (1 + dt * 1.2), 3, 50);
      const cp = Math.cos(b.pitch); camera.up.set(0, 1, 0); camera.position.copy(b.eye); camPos.copy(b.eye);
      _ct.set(b.eye.x + Math.sin(b.yaw) * cp * 50, b.eye.y + Math.sin(b.pitch) * 50, b.eye.z + Math.cos(b.yaw) * cp * 50); camTgt.copy(_ct); camera.lookAt(_ct);
      camera.fov = b.fov; camera.near = 0.5; camera.updateProjectionMatrix();
      if (G.scene.fog) G.scene.fog.density *= 0.22 + 0.5 * (b.fov / 50);
      return true;
    }
    if (glide) {
      const g = glide, fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
      _cf.set(g.pos.x - fx * 9.5, g.pos.y + 3.2, g.pos.z - fz * 9.5);
      const fl = ty(_cf.x, _cf.z) + 1; if (_cf.y < fl) _cf.y = fl;
      camPos.lerp(_cf, 1 - Math.exp(-4 * dt)); if (camPos.distanceTo(_cf) > 40) camPos.copy(_cf);
      _ct.set(g.pos.x + fx * 6, g.pos.y + 0.6, g.pos.z + fz * 6); camTgt.lerp(_ct, 1 - Math.exp(-6 * dt));
      camera.up.set(0, 1, 0); camera.position.copy(camPos); camera.lookAt(camTgt); camera.near = 0.1;
      camera.fov += (66 - camera.fov) * (1 - Math.exp(-3 * dt)); camera.updateProjectionMatrix();
      return true;
    }
    return false;
  }

  /* ================= harita katmanı ================= */
  function drawMapLayer(g, MS, MO) {
    const X = (x) => (x + MO) * MS;
    // gölgeli rölyef (her 2 ızgara noktası 1 piksel)
    const w = Math.ceil(NXV / 2), h = Math.ceil(NZV / 2), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), img = cx.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * 2) * NXV + i * 2, hh = H[k], hx = H[Math.min(k + 2, H.length - 1)] - hh, hz = H[Math.min(k + 2 * NXV, H.length - 1)] - hh;
      // sade rölyef: yumuşak gölge + yükseklikle açılan adaçayı yeşili, orman hafif koyu; şehir zeminine (#2c302b) uzun geçiş
      const shade = clamp(0.92 - (hx * 0.035 + hz * 0.03), 0.7, 1.08), z = GZ0 + j * 2 * C, f = forestD(GX0 + i * 2 * C, z), e = sst(-410, -520, z);
      const t = clamp(hh / 110, 0, 1), r0 = (46 + t * 30 - f * 8) * shade, g0 = (60 + t * 34 - f * 6) * shade, b0 = (44 + t * 18 - f * 6) * shade;
      const o = (j * w + i) * 4; img.data[o] = lerp(44, r0, e); img.data[o + 1] = lerp(48, g0, e); img.data[o + 2] = lerp(43, b0, e); img.data[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.save(); g.filter = 'blur(2px)'; g.drawImage(cv, X(GX0), X(GZ0), (GX1 - GX0) * MS, (GZ1 - GZ0) * MS); g.restore();
    // eş yükselti çizgileri (her 20 m), silik
    g.save(); g.fillStyle = 'rgba(210,225,190,0.10)';
    for (let j = 1; j < NZV - 1; j += 2) for (let i = 1; i < NXV - 1; i += 2) { const k = j * NXV + i, a = Math.floor(H[k] / 20), z = GZ0 + j * C; if (z > -440) continue;
      if (a !== Math.floor(H[k + 2] / 20) || a !== Math.floor(H[k + 2 * NXV] / 20)) g.fillRect(X(GX0 + i * C) - 0.6, X(z) - 0.6, 1.2, 1.2); }
    g.restore();
    // yollar
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const r of ROADS) {
      g.strokeStyle = r.kind ? '#8a7350' : '#6a6d72'; g.lineWidth = Math.max(2, r.w * MS);
      g.beginPath(); r.S.forEach((s, i) => (i ? g.lineTo(X(s.x), X(s.z)) : g.moveTo(X(s.x), X(s.z)))); g.stroke();
    }
    // pistler
    g.fillStyle = '#3c3f44'; g.fillRect(X(RWY.x0), X(RWY.z - RWY.w / 2), (RWY.x1 - RWY.x0) * MS, RWY.w * MS);
    g.fillStyle = '#56595e'; g.fillRect(X(430), X(RWY.z + 17), 220 * MS, 46 * MS);
    g.strokeStyle = '#d8d8d8'; g.lineWidth = 1; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(X(RWY.x0 + 15), X(RWY.z)); g.lineTo(X(RWY.x1 - 15), X(RWY.z)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#6f9a40'; g.fillRect(X(GRS.x0), X(GRS.z - GRS.w / 2), (GRS.x1 - GRS.x0) * MS, GRS.w * MS);
    g.strokeStyle = '#eef3e0'; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(X(GRS.x0 + 8), X(GRS.z)); g.lineTo(X(GRS.x1 - 8), X(GRS.z)); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.font = 'bold 13px Rajdhani, sans-serif'; g.fillStyle = '#9fd0ff';
    g.fillText('✈ TEPE HAVAALANI · 09/27', X((RWY.x0 + RWY.x1) / 2), X(RWY.z - 24));
    g.fillStyle = '#c8f08a'; g.fillText('🛩 ÇAYIR PİSTİ · 09/27', X((GRS.x0 + GRS.x1) / 2), X(GRS.z + 26));
    g.font = 'bold 16px Rajdhani, sans-serif'; g.fillStyle = 'rgba(220,240,210,0.42)';
    for (const [n, x, z] of [['AYDOS ORMANI', -480, -1030], ['KURTKÖY SIRTLARI', 600, -1000], ['AYDOS DERESİ', 40, -560], ['KURTKÖY KÖYÜ', 300, -470]]) g.fillText(n, X(x), X(z));
    g.font = '10px Rajdhani, sans-serif'; g.fillStyle = '#c9c2a8';
    for (const r of ROADS) { const s = r.S[Math.floor(r.S.length * 0.55)]; g.fillText(r.name, X(s.x), X(s.z) - 6); }
    g.textAlign = 'left';
  }
  if (G.mapLayer) G.mapLayer(drawMapLayer); else G._pendingMapLayer = drawMapLayer;

  /* ================= bağla ================= */
  if (G.tr && G.tr.interact) { const o = G.tr.interact.bind(G.tr); G.tr.interact = (pos, e) => interact(pos, e) || o(pos, e); }
  if (G.tr && G.tr.update) { const o = G.tr.update.bind(G.tr); G.tr.update = (dt) => { o(dt); update(dt); }; }
  if (G.crafts && G.crafts.camera) { const o = G.crafts.camera.bind(G.crafts); G.crafts.camera = (dt, a, b, c, I) => camera(dt, a, b, c, I) || o(dt, a, b, c, I); }
  const pois = PLACES.filter((p) => !p.nomap).map((p) => ({ x: p.x, z: p.z, name: p.name, icon: p.icon, col: p.col }));
  pois.push({ x: (RWY.x0 + RWY.x1) / 2, z: RWY.z - 2, name: 'TEPE HAVAALANI · PİST 09/27', icon: 'plane', col: '#9fd0ff' });
  pois.push({ x: (GRS.x0 + GRS.x1) / 2, z: GRS.z, name: 'ÇAYIR PİSTİ · 09/27', icon: 'grass', col: '#a8d86a' });
  const api = { root, pois, places: PLACES, PL, RWY, GRS, ROADS, interact, update, get gliding() { return !!glide; }, get binoc() { return !!binoc; }, startGlide: () => startGlide(loc(PL.para, 0, -9), PL.para.launchYaw, ty(PL.para.x, PL.para.z) + 2.5) };
  G.hills = api;
  return api;
}

function texCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function concreteTex() {
  const t = texCanvas(256, 256, (x, w) => { x.fillStyle = '#bdbab2'; x.fillRect(0, 0, w, w); for (let k = 0; k < 3000; k++) { const v = 150 + Math.random() * 70 | 0; x.fillStyle = `rgba(${v},${v},${v - 4},0.4)`; x.fillRect(Math.random() * w, Math.random() * w, 2, 2); } x.strokeStyle = 'rgba(60,60,60,0.5)'; x.lineWidth = 2; x.strokeRect(0, 0, w, w); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 4); return t;
}
